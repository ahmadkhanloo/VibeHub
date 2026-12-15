//! Local Codex account broker. Tokens never cross the webview boundary.
//! Credential layout is pinned to codex-cli 0.148.0. Encrypted Codex auth files use
//! the official age format, with the encryption key held only in Windows Credential Manager.
use crate::{domain::Result, storage, system};
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use rand::TryRngCore;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    collections::VecDeque,
    fs,
    io::{BufRead, BufReader, Read, Write},
    path::{Path, PathBuf},
    process::{Child, ChildStdin, Command, Stdio},
    sync::{Mutex, mpsc},
    time::{Duration, Instant},
};
use tauri::{Emitter, Manager};
use tauri_plugin_notification::NotificationExt;

/// Account flows depend on the app-server protocol, not the marketing version:
/// any CLI at or above this floor is accepted, older builds are refused.
const SUPPORTED: &str = "0.148.0";
const ISOLATED_CLI_MIN: (u64, u64, u64) = (0, 160, 0);
const ISOLATED_AUTH_ARGS: [&str; 4] = [
    "-c",
    "cli_auth_credentials_store=\"keyring\"",
    "--enable",
    "secret_auth_storage",
];
const CLI_AUTH_OVERRIDES: [&str; 3] = ["OPENAI_API_KEY", "CODEX_API_KEY", "CODEX_ACCESS_TOKEN"];
const DEFAULT_THRESHOLD: f64 = 1.0;
static BROKER: Mutex<Option<Broker>> = Mutex::new(None);
// The accounts page polls `list` every 15s and each poll used to re-probe the
// Codex desktop package through a fresh PowerShell. A short TTL keeps that list
// cheap; switch() still probes freshly because it acts on the real state.
static DESKTOP_PROBE: Mutex<Option<(Instant, Value)>> = Mutex::new(None);
const DESKTOP_PROBE_TTL: Duration = Duration::from_secs(45);
fn desktop_probe(app: &tauri::AppHandle) -> Result<Value> {
    if let Ok(guard) = DESKTOP_PROBE.lock() {
        if let Some((at, value)) = guard.as_ref() {
            if at.elapsed() < DESKTOP_PROBE_TTL {
                return Ok(value.clone());
            }
        }
    }
    let value = system::powershell(app, json!({"operation":"codex-desktop"}))?;
    if let Ok(mut guard) = DESKTOP_PROBE.lock() {
        *guard = Some((Instant::now(), value.clone()));
    }
    Ok(value)
}
fn err(key: &str) -> String {
    format!("accounts:{key}")
}
fn error_code(reason: &str) -> String {
    match reason.strip_prefix("accounts:") {
        Some(code) if matches!(
            code,
            "loginRequired" | "network" | "timeout" | "requestFailed" | "protocol" |
            "externalChanged" | "unsupportedVersion" | "configuration" | "storage" |
            "vault" | "busy" | "desktopAmbiguous" | "rateLimited" | "accessDenied" |
            "quotaAuthRejected" | "cliInUse"
        ) => code.to_owned(),
        _ => "requestFailed".to_owned(),
    }
}
/// Maps an app-server error to the closest actionable account error code. The
/// message itself is never surfaced: only these fixed codes reach the UI, so
/// response text (which may quote credentials or URLs) stays out of the webview.
fn app_server_error_code(message: &str) -> &'static str {
    let lower = message.to_lowercase();
    if lower.contains("status 429") || lower.contains("429 too many requests") {
        "rateLimited"
    } else if lower.contains("status 403") || lower.contains("403 forbidden") {
        "accessDenied"
    } else if lower.contains("401 unauthorized")
        || lower.contains("status 401")
        || lower.contains("invalidated oauth token")
        || lower.contains("login required")
        || lower.contains("authentication required to read rate limits")
        || lower.contains("please log out and sign in again")
    {
        "loginRequired"
    } else if lower.contains("timed out") || lower.contains("timeout") {
        "timeout"
    } else if lower.contains("connection")
        || lower.contains("network")
        || lower.contains("dns")
        || lower.contains("unreachable")
        || lower.contains("stream disconnected")
        || lower.contains("error sending request")
    {
        "network"
    } else {
        "requestFailed"
    }
}
fn now() -> i64 {
    chrono::Utc::now().timestamp()
}
fn valid_subscription_date(value: &str) -> bool {
    value.len() == 10 && chrono::NaiveDate::parse_from_str(value, "%Y-%m-%d")
        .is_ok_and(|date| date.format("%Y-%m-%d").to_string() == value && !value.starts_with("0000"))
}
fn fingerprint(v: &Value) -> String {
    format!("{:x}", Sha256::digest(v.to_string().as_bytes()))
}

fn read_account_and_quota(
    mut call: impl FnMut(&str, Value) -> Result<Value>,
    renew: bool,
) -> Result<(Value, Result<Value>)> {
    let mut read_account = |refresh_token| {
        let account = call("account/read", json!({"refreshToken":refresh_token}))?;
        if account["account"]["type"] != "chatgpt" {
            return Err(err("loginRequired"));
        }
        Ok(account)
    };
    let (mut account, renewed) = match read_account(false) {
        Err(reason) if renew && reason == "accounts:loginRequired" => (read_account(true)?, true),
        result => (result?, false),
    };
    let mut quota = call("account/rateLimits/read", json!({}));
    let requires_login = |result: &Result<Value>| {
        result.as_ref().is_err_and(|reason| reason == "accounts:loginRequired")
    };
    if renew && !renewed && requires_login(&quota) {
        account = call("account/read", json!({"refreshToken":true}))?;
        if account["account"]["type"] != "chatgpt" {
            return Err(err("loginRequired"));
        }
        quota = call("account/rateLimits/read", json!({}));
    }
    if requires_login(&quota) {
        quota = Err(err("quotaAuthRejected"));
    }
    Ok((account, quota))
}

struct Rpc {
    child: Child,
    input: ChildStdin,
    output: mpsc::Receiver<Value>,
    next: u64,
    notifications: VecDeque<Value>,
}
impl Drop for Rpc {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}
impl Rpc {
    fn start(binary: &Path, home: &Path, isolated: bool, proxy: &Value) -> Result<Self> {
        fs::create_dir_all(home).map_err(|_| err("storage"))?;
        let mut command = Command::new(binary);
        command.args(["app-server", "--listen", "stdio://"]);
        if isolated {
            command.args(ISOLATED_AUTH_ARGS);
        }
        command
            .env("CODEX_HOME", home)
            .current_dir(home)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null());
        // A shell's API key or access-token override must never select a different account.
        for key in CLI_AUTH_OVERRIDES {
            command.env_remove(key);
        }
        if let Some(url) = proxy["proxyUrl"].as_str() {
            for key in ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY"] {
                command.env(key, url);
            }
            command.env("NO_PROXY", "localhost,127.0.0.1,::1");
        } else if proxy["direct"] == true {
            for key in ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "NO_PROXY"] {
                command.env_remove(key);
            }
        }
        system::hidden(&mut command);
        Self::from_command(command)
    }
    fn from_command(mut command: Command) -> Result<Self> {
        let mut child = command.spawn().map_err(|_| err("cliMissing"))?;
        let input = child.stdin.take().ok_or_else(|| err("protocol"))?;
        let stdout = child.stdout.take().ok_or_else(|| err("protocol"))?;
        let (tx, output) = mpsc::sync_channel(128);
        std::thread::spawn(move || {
            let mut reader = BufReader::new(stdout);
            loop {
                // Bound each message before allocation, including a malicious/broken executable.
                let mut bytes = Vec::new();
                let n = reader
                    .by_ref()
                    .take(1024 * 1024 + 1)
                    .read_until(b'\n', &mut bytes);
                if !matches!(n, Ok(1..)) || bytes.len() > 1024 * 1024 {
                    break;
                }
                let Ok(value) = serde_json::from_slice(&bytes) else {
                    break;
                };
                if tx.send(value).is_err() {
                    break;
                }
            }
        });
        let mut rpc = Self {
            child,
            input,
            output,
            next: 0,
            notifications: VecDeque::new(),
        };
        rpc.call(
            "initialize",
            json!({"clientInfo":{"name":"vibehub","version":env!("CARGO_PKG_VERSION")},"capabilities":{}}),
        )?;
        rpc.send(json!({"method":"initialized"}))?;
        Ok(rpc)
    }
    fn send(&mut self, value: Value) -> Result<()> {
        writeln!(self.input, "{value}")
            .and_then(|_| self.input.flush())
            .map_err(|_| err("protocol"))
    }
    fn call(&mut self, method: &str, params: Value) -> Result<Value> {
        self.call_timeout(method, params, Duration::from_secs(25))
    }
    fn call_timeout(&mut self, method: &str, params: Value, timeout: Duration) -> Result<Value> {
        self.next += 1;
        let id = self.next;
        self.send(json!({"id":id,"method":method,"params":params}))?;
        let deadline = Instant::now() + timeout;
        loop {
            let value = self
                .output
                .recv_timeout(deadline.saturating_duration_since(Instant::now()))
                .map_err(|_| err("timeout"))?;
            if value["id"] == id {
                if let Some(message) = value["error"]["message"].as_str() {
                    return Err(err(app_server_error_code(message)));
                }
                return Ok(value["result"].clone());
            }
            if value.get("id").is_some() {
                self.send(json!({"id":value["id"],"error":{"code":-32601,"message":"Unsupported request"}}))?;
            } else if self.notifications.len() < 64 {
                self.notifications.push_back(value);
            }
        }
    }
    fn drain(&mut self) -> Vec<Value> {
        let mut values: Vec<Value> = self.notifications.drain(..).collect();
        values.extend(self.output.try_iter().take(64));
        values
    }
}

struct Cli {
    path: PathBuf,
    version: (u64, u64, u64),
}
fn parse_cli_version(output: &str) -> Option<(u64, u64, u64)> {
    let rest = output.trim().strip_prefix("codex-cli ")?.trim();
    let mut numbers = rest.split('.');
    let major = numbers.next()?.parse().ok()?;
    let minor = numbers.next()?.parse().ok()?;
    let patch = numbers.next()?.parse().ok()?;
    // Pre-release suffixes ("0.149.0-beta") fail the numeric patch parse on purpose.
    Some((major, minor, patch))
}
fn min_version() -> (u64, u64, u64) {
    parse_cli_version(&format!("codex-cli {SUPPORTED}")).unwrap_or((0, 0, 0))
}
fn cli_version_label(version: (u64, u64, u64)) -> String {
    format!("{}.{}.{}", version.0, version.1, version.2)
}
fn probe(binary: &Path) -> Option<(u64, u64, u64)> {
    let mut cmd = Command::new(binary);
    cmd.arg("--version")
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    system::hidden(&mut cmd);
    let Ok(mut child) = cmd.spawn() else {
        return None;
    };
    let start = Instant::now();
    while matches!(child.try_wait(), Ok(None)) {
        if start.elapsed() > Duration::from_secs(5) {
            let _ = child.kill();
            let _ = child.wait();
            return None;
        }
        std::thread::sleep(Duration::from_millis(20));
    }
    let mut out = String::new();
    if let Some(stdout) = child.stdout.take() {
        let _ = stdout.take(256).read_to_string(&mut out);
    }
    parse_cli_version(&out).filter(|version| *version >= min_version())
}
/// A CLI that exists but cannot report a supported version is a broken install, not
/// a missing one: the user needs a repair step, so the two cases stay distinguishable.
struct CliProbe {
    cli: Option<Cli>,
    broken: bool,
}
fn probe_cli() -> CliProbe {
    probe_candidates(cli_candidates())
}
fn probe_candidates(candidates: Vec<PathBuf>) -> CliProbe {
    let mut broken = false;
    for path in candidates {
        if !path.is_file() {
            continue;
        }
        if let Some(version) = probe(&path) {
            return CliProbe {
                cli: Some(Cli { path, version }),
                broken: false,
            };
        }
        broken = true;
    }
    CliProbe { cli: None, broken }
}
fn find_cli() -> Option<Cli> {
    probe_cli().cli
}
fn cli_candidates() -> Vec<PathBuf> {
    let mut paths = Vec::new();
    for directory in std::env::split_paths(&std::env::var_os("PATH").unwrap_or_default()) {
        paths.push(directory.join("codex.exe"));
        let package = directory.join("node_modules/@openai/codex");
        for arch in ["x86_64-pc-windows-msvc", "aarch64-pc-windows-msvc"] {
            let name = if arch.starts_with("x86") {
                "codex-win32-x64"
            } else {
                "codex-win32-arm64"
            };
            paths.push(package.join(format!(
                "node_modules/@openai/{name}/vendor/{arch}/bin/codex.exe"
            )));
            paths.push(package.join(format!("vendor/{arch}/codex/codex.exe")));
        }
    }
    paths
}
fn global_home() -> Result<PathBuf> {
    if let Some(home) = std::env::var_os("CODEX_HOME").filter(|s| !s.is_empty()) {
        return Ok(PathBuf::from(home));
    }
    std::env::var_os("USERPROFILE")
        .map(|p| PathBuf::from(p).join(".codex"))
        .ok_or_else(|| err("storage"))
}
fn profile_lease(home: &Path) -> Result<fs::File> {
    let file = fs::OpenOptions::new()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(home.join("profile.lock"))
        .map_err(|_| err("storage"))?;
    file.try_lock().map_err(|_| err("cliInUse"))?;
    Ok(file)
}

fn keyring_entry(home: &Path) -> Result<keyring::Entry> {
    let canonical = home.canonicalize().map_err(|_| err("storage"))?;
    let digest = format!(
        "{:x}",
        Sha256::digest(canonical.to_string_lossy().as_bytes())
    );
    keyring::Entry::new("Codex Auth", &format!("cli|{}", &digest[..16])).map_err(|_| err("vault"))
}
fn read_direct_vault(home: &Path) -> Result<Option<Value>> {
    match keyring_entry(home)?.get_password() {
        Ok(secret) => serde_json::from_str(&secret)
            .map(Some)
            .map_err(|_| err("credentialInvalid")),
        Err(keyring::Error::NoEntry) => Ok(None),
        _ => Err(err("vault")),
    }
}
fn write_direct_vault(home: &Path, value: &Value) -> Result<()> {
    keyring_entry(home)?
        .set_password(&value.to_string())
        .map_err(|_| err("vault"))
}
fn delete_direct_vault(home: &Path) -> Result<()> {
    match keyring_entry(home)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        _ => Err(err("vault")),
    }
}
fn encrypted_path(home: &Path) -> PathBuf {
    home.join("secrets/codex_auth.age")
}
fn encryption_entry(home: &Path) -> Result<keyring::Entry> {
    let canonical = home.canonicalize().map_err(|_| err("storage"))?;
    let digest = format!(
        "{:x}",
        Sha256::digest(canonical.to_string_lossy().as_bytes())
    );
    keyring::Entry::new("codex", &format!("secrets|{}", &digest[..16])).map_err(|_| err("vault"))
}
fn encryption_key(home: &Path, create: bool) -> Result<age::secrecy::SecretString> {
    let entry = encryption_entry(home)?;
    match entry.get_password() {
        Ok(value) => Ok(age::secrecy::SecretString::from(value)),
        Err(keyring::Error::NoEntry) if create && !encrypted_path(home).exists() => {
            let mut bytes = [0u8; 32];
            rand::rngs::OsRng
                .try_fill_bytes(&mut bytes)
                .map_err(|_| err("vault"))?;
            let password = URL_SAFE_NO_PAD.encode(bytes);
            entry.set_password(&password).map_err(|_| err("vault"))?;
            Ok(age::secrecy::SecretString::from(password))
        }
        _ => Err(err("vault")),
    }
}
fn read_encrypted_store(home: &Path) -> Result<Value> {
    let path = encrypted_path(home);
    if !path.exists() {
        return Ok(json!({"version":1,"secrets":{}}));
    }
    if fs::metadata(&path).map_err(|_| err("storage"))?.len() > 256 * 1024 {
        return Err(err("credentialInvalid"));
    }
    let ciphertext = fs::read(path).map_err(|_| err("storage"))?;
    let mut identity = age::scrypt::Identity::new(encryption_key(home, false)?);
    // The release Codex CLI can choose a higher work factor than our debug build.
    identity.set_max_work_factor(20);
    let plaintext = age::decrypt(&identity, &ciphertext).map_err(|_| err("vault"))?;
    let store: Value = serde_json::from_slice(&plaintext).map_err(|_| err("credentialInvalid"))?;
    if store["version"].as_u64().is_none_or(|v| v > 1) || !store["secrets"].is_object() {
        return Err(err("storageUnsupported"));
    }
    Ok(store)
}
fn read_vault(home: &Path) -> Result<Option<Value>> {
    let store = read_encrypted_store(home)?;
    store["secrets"]["global/CODEX_AUTH"]
        .as_str()
        .map(|s| serde_json::from_str(s).map_err(|_| err("credentialInvalid")))
        .transpose()
}
fn write_vault(home: &Path, value: &Value) -> Result<()> {
    let mut store = read_encrypted_store(home)?;
    store["secrets"]["global/CODEX_AUTH"] = json!(value.to_string());
    let key = encryption_key(home, true)?;
    let ciphertext = age::encrypt(
        &age::scrypt::Recipient::new(key),
        store.to_string().as_bytes(),
    )
    .map_err(|_| err("vault"))?;
    let path = encrypted_path(home);
    fs::create_dir_all(path.parent().unwrap()).map_err(|_| err("storage"))?;
    atomic_bytes(&path, &ciphertext)
}
fn delete_vault(home: &Path) -> Result<()> {
    let path = encrypted_path(home);
    if path.exists() {
        fs::remove_file(path).map_err(|_| err("storage"))?;
    }
    // This home belongs only to the selected VibeHub profile; other Codex homes are never cleared.
    match encryption_entry(home)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        _ => Err(err("vault")),
    }
}
fn config(home: &Path) -> Result<toml::Value> {
    match fs::read_to_string(home.join("config.toml")) {
        Ok(text) => toml::from_str(&text).map_err(|_| err("configuration")),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            Ok(toml::Value::Table(Default::default()))
        }
        _ => Err(err("configuration")),
    }
}
fn mode(home: &Path) -> Result<String> {
    let config = config(home)?;
    let mode = config
        .get("cli_auth_credentials_store")
        .and_then(toml::Value::as_str)
        .unwrap_or("file");
    if !["file", "keyring", "auto"].contains(&mode) {
        return Err(err("storageUnsupported"));
    }
    let encrypted = config
        .get("features")
        .and_then(|v| v.get("secret_auth_storage"))
        .and_then(toml::Value::as_bool)
        .unwrap_or(cfg!(windows));
    Ok(if mode == "file" {
        "file".into()
    } else {
        format!("{mode}-{}", if encrypted { "encrypted" } else { "direct" })
    })
}
fn read_global(home: &Path) -> Result<Value> {
    let mode = mode(home)?;
    if mode != "file" {
        let value = if mode.ends_with("encrypted") {
            read_vault(home)?
        } else {
            read_direct_vault(home)?
        };
        if let Some(value) = value {
            return Ok(value);
        }
        if mode.starts_with("keyring-") {
            return Ok(Value::Null);
        }
    }
    storage::read(&home.join("auth.json"), Value::Null).map_err(|_| err("credentialInvalid"))
}
fn identity(auth: &Value) -> Result<(String, String)> {
    let tokens = &auth["tokens"];
    let id = tokens["account_id"]
        .as_str()
        .ok_or_else(|| err("credentialInvalid"))?;
    let jwt = tokens["id_token"]
        .as_str()
        .ok_or_else(|| err("credentialInvalid"))?;
    for key in ["access_token", "refresh_token"] {
        if tokens[key].as_str().is_none_or(str::is_empty) {
            return Err(err("credentialInvalid"));
        }
    }
    let encoded = jwt
        .split('.')
        .nth(1)
        .ok_or_else(|| err("credentialInvalid"))?;
    let bytes = URL_SAFE_NO_PAD
        .decode(encoded.trim_end_matches('='))
        .map_err(|_| err("credentialInvalid"))?;
    let claims: Value = serde_json::from_slice(&bytes).map_err(|_| err("credentialInvalid"))?;
    let email = claims["email"].as_str().unwrap_or("Codex");
    let subject = claims["sub"]
        .as_str()
        .ok_or_else(|| err("credentialInvalid"))?;
    let key = format!("{:x}", Sha256::digest(format!("{subject}:{id}").as_bytes()));
    Ok((
        format!("account-{}", &key[..24]),
        email.chars().take(180).collect(),
    ))
}

fn parse_account_json(bytes: &[u8]) -> Result<Value> {
    if bytes.len() > 256 * 1024 {
        return Err(err("jsonInvalid"));
    }
    let auth: Value =
        serde_json::from_slice(bytes.strip_prefix(&[0xef, 0xbb, 0xbf]).unwrap_or(bytes))
            .map_err(|_| err("jsonInvalid"))?;
    identity(&auth).map_err(|_| err("jsonInvalid"))?;
    Ok(auth)
}

fn migrate_threshold(state: &mut Value) -> bool {
    if state["thresholdDefaultVersion"] == 1 {
        return false;
    }
    if state["settings"]["threshold"] == 10 {
        state["settings"]["threshold"] = json!(1);
    }
    state["thresholdDefaultVersion"] = json!(1);
    true
}

fn cleanup_login_home(root: &Path, home: &Path) -> Result<()> {
    let is_login_dir = home.parent() == Some(root)
        && home
            .file_name()
            .and_then(|name| name.to_str())
            .is_some_and(|name| name.starts_with("login-"));
    if !is_login_dir {
        return Ok(());
    }
    let vault = delete_vault(home);
    if home.exists() {
        let _ = fs::remove_dir_all(home);
    }
    vault
}

fn cleanup_orphaned_login_homes(root: &Path) {
    let Ok(entries) = fs::read_dir(root) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir()
            && entry
                .file_name()
                .to_str()
                .is_some_and(|name| name.starts_with("login-"))
        {
            let _ = cleanup_login_home(root, &path);
        }
    }
}

struct Login {
    name: String,
    target_id: Option<String>,
    home: PathBuf,
    rpc: Rpc,
    login_id: String,
    started: Instant,
}
struct Broker {
    path: PathBuf,
    root: PathBuf,
    global: PathBuf,
    cli: Option<Cli>,
    cli_broken: bool,
    state: Value,
    login: Option<Login>,
    proxy: Value,
    desktop: Value,
    cleaned_orphans: bool,
}
impl Broker {
    fn lease(&self) -> Result<fs::File> {
        let file = fs::OpenOptions::new()
            .create(true)
            .truncate(false)
            .read(true)
            .write(true)
            .open(self.root.join("broker.lock"))
            .map_err(|_| err("storage"))?;
        file.try_lock().map_err(|_| err("busy"))?;
        Ok(file)
    }
    fn reload(&mut self) -> Result<()> {
        let mut state = storage::read(&self.path, self.state.clone())?;
        if !state["accounts"].is_array() || !state["settings"]["enabled"].is_boolean() {
            return Err(err("storage"));
        }
        if migrate_threshold(&mut state) {
            storage::write(&self.path, &state).map_err(|_| err("storage"))?;
        }
        self.state = state;
        Ok(())
    }
    fn new(app: &tauri::AppHandle) -> Result<Self> {
        let root = app
            .path()
            .app_config_dir()
            .map_err(|_| err("storage"))?
            .join("codex-accounts");
        fs::create_dir_all(&root).map_err(|_| err("storage"))?;
        let path = root.join("accounts.json");
        let state = storage::read(
            &path,
            json!({"accounts":[],"activeId":null,"pendingId":null,"fingerprint":null,
            "settings":{"enabled":false,"threshold":1},"lastSwitch":0,"notice":null}),
        )?;
        if !state["accounts"].is_array() || !state["settings"]["enabled"].is_boolean() {
            return Err(err("storage"));
        }
        let found = probe_cli();
        Ok(Self {
            path,
            root,
            global: global_home()?,
            cli: found.cli,
            cli_broken: found.broken,
            state,
            login: None,
            proxy: json!({}),
            desktop: json!({}),
            cleaned_orphans: false,
        })
    }
    fn save(&self) -> Result<()> {
        storage::write(&self.path, &self.state).map_err(|_| err("storage"))
    }
    fn home(&self, id: &str) -> Result<PathBuf> {
        if !crate::domain::identifier(id) || !id.starts_with("account-") {
            return Err(err("unknownAccount"));
        }
        Ok(self.root.join(id))
    }
    fn index(&self, id: &str) -> Result<usize> {
        self.state["accounts"]
            .as_array()
            .unwrap()
            .iter()
            .position(|a| a["id"] == id)
            .ok_or_else(|| err("unknownAccount"))
    }
    fn rpc(&self, home: &Path, isolated: bool) -> Result<Rpc> {
        Rpc::start(
            self.cli
                .as_ref()
                .map(|cli| cli.path.as_path())
                .ok_or_else(|| err("cliMissing"))?,
            home,
            isolated,
            &self.proxy,
        )
    }
    fn isolated_cli(&self, id: &str, cwd: Option<&Path>, proxy: &Value) -> Result<(portable_pty::CommandBuilder, fs::File)> {
        self.index(id)?;
        let cli = self.cli.as_ref().ok_or_else(|| err("cliMissing"))?;
        if cli.version < ISOLATED_CLI_MIN {
            return Err(err("cliIsolationUnsupported"));
        }
        if self.login.is_some() {
            return Err(err("busy"));
        }
        let desktop = read_global(&self.global)?;
        if self.state["activeId"] == id || identity(&desktop).is_ok_and(|(active, _)| active == id) {
            return Err(err("cliDesktopAccount"));
        }
        let home = self.home(id)?;
        if !home.is_dir() {
            return Err(err("loginRequired"));
        }
        let canonical = home.canonicalize().map_err(|_| err("storage"))?;
        if canonical.parent() != Some(self.root.canonicalize().map_err(|_| err("storage"))?.as_path())
            || self.global.canonicalize().is_ok_and(|global| global == canonical)
        {
            return Err(err("configuration"));
        }
        let profile = profile_lease(&home)?;
        let auth = read_vault(&home)?.ok_or_else(|| err("loginRequired"))?;
        if identity(&auth)?.0 != id {
            return Err(err("externalChanged"));
        }
        let mut command = portable_pty::CommandBuilder::new(&cli.path);
        command.args(ISOLATED_AUTH_ARGS);
        // A shared daemon can have a different account cached even when CODEX_HOME is set.
        command.arg("--no-daemon");
        command.env("CODEX_HOME", &home);
        command.env("TERM", "xterm-256color");
        command.cwd(cwd.unwrap_or(&home));
        for key in CLI_AUTH_OVERRIDES {
            command.env_remove(key);
        }
        if let Some(url) = proxy["proxyUrl"].as_str() {
            for key in ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY"] {
                command.env(key, url);
            }
            command.env("NO_PROXY", "localhost,127.0.0.1,::1");
        } else if proxy["direct"] == true {
            for key in ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "NO_PROXY"] {
                command.env_remove(key);
            }
        }
        Ok((command, profile))
    }
    fn reconcile(&mut self) -> Result<bool> {
        if !self.global.is_dir() {
            return Ok(false);
        }
        let auth = read_global(&self.global)?;
        let fp = fingerprint(&auth);
        if self.state["fingerprint"].as_str() == Some(&fp) {
            return Ok(false);
        }
        let id = identity(&auth).ok().map(|x| x.0);
        // A token refresh rewrites auth.json without changing the account; only a
        // different identity is an external change the user must review.
        let _profile = match id.as_deref().filter(|id| self.index(id).is_ok()) {
            Some(id) => {
                let home = self.home(id)?;
                fs::create_dir_all(&home).map_err(|_| err("storage"))?;
                Some(profile_lease(&home)?)
            }
            None => None,
        };
        let same_account = id
            .as_deref()
            .is_some_and(|current| self.state["activeIdentity"].as_str() == Some(current));
        self.state["activeIdentity"] = id
            .as_deref()
            .map(|current| json!(current))
            .unwrap_or(Value::Null);
        self.state["activeId"] = id
            .as_deref()
            .filter(|id| self.index(id).is_ok())
            .map_or(Value::Null, |id| json!(id));
        if let Some(id) = self.state["activeId"].as_str() {
            let i = self.index(id)?;
            if self.state["accounts"][i]["recoveredLogin"] != true {
                let home = self.home(id)?;
                fs::create_dir_all(&home).map_err(|_| err("storage"))?;
                write_vault(&home, &auth)?;
            }
        }
        if !self.state["fingerprint"].is_null() && !same_account {
            self.state["notice"] = json!("externalChanged");
            self.state["noticeAt"] = json!(now());
        }
        self.state["fingerprint"] = json!(fp);
        self.state["pendingId"] = Value::Null;
        self.save()?;
        Ok(true)
    }
    fn add(&mut self, auth: Value, name: &str) -> Result<String> {
        self.save_login(auth, name, None)
    }
    fn save_login(&mut self, auth: Value, name: &str, target_id: Option<&str>) -> Result<String> {
        let (id, email) = identity(&auth)?;
        if let Some(target) = target_id {
            if id != target {
                return Err(err("reauthMismatch"));
            }
            self.index(target)?;
        }
        if self.index(&id).is_err() && self.state["accounts"].as_array().unwrap().len() >= 16 {
            return Err(err("tooMany"));
        }
        let home = self.home(&id)?;
        fs::create_dir_all(&home).map_err(|_| err("storage"))?;
        let _profile = profile_lease(&home)?;
        write_vault(&home, &auth)?;
        if self.index(&id).is_err() {
            let name: String = if name.trim().is_empty() {
                email.clone()
            } else {
                name.trim()
                    .chars()
                    .filter(|c| !c.is_control())
                    .take(120)
                    .collect()
            };
            self.state["accounts"]
                .as_array_mut()
                .unwrap()
                .push(json!({"id":id,"name":name,
                "email":email,"plan":null,"windows":[],"checkedAt":null,"accountCheckedAt":null,
                "error":null,"errorCode":null,"errorAt":null,"quotaErrorCode":null}));
        } else {
            let i = self.index(&id)?;
            if target_id.is_some() && self.state["activeId"] == id {
                // Keep the recovered credentials isolated until the user applies them.
                self.state["accounts"][i]["recoveredLogin"] = json!(true);
            }
            self.state["accounts"][i]["windows"] = json!([]);
            self.state["accounts"][i]["checkedAt"] = Value::Null;
            self.state["accounts"][i]["error"] = Value::Null;
            self.state["accounts"][i]["errorCode"] = Value::Null;
            self.state["accounts"][i]["errorAt"] = Value::Null;
            self.state["accounts"][i]["quotaErrorCode"] = Value::Null;
        }
        self.save()?;
        Ok(id)
    }
    fn read_initial_account(&mut self) -> Result<()> {
        if self.state["initialAccountRead"] == true {
            return Ok(());
        }
        let auth = if self.global.is_dir() {
            read_global(&self.global)?
        } else {
            Value::Null
        };
        if !auth.is_null() {
            let id = identity(&auth)?.0;
            // Never reset an existing profile's quota when detecting the current account.
            if self.index(&id).is_err() {
                self.add(auth, "")?;
            }
        }
        self.reconcile()?;
        self.state["initialAccountRead"] = json!(true);
        self.save()
    }
    fn poll_login(&mut self) -> Result<()> {
        let result = self.login.as_mut().and_then(|login| {
            let completion = login.rpc.drain().into_iter().find(|v| {
                v["method"] == "account/login/completed" && v["params"]["loginId"] == login.login_id
            });
            completion
                .map(|v| v["params"]["success"] == true)
                .or_else(|| {
                    if login.started.elapsed() > Duration::from_secs(600) {
                        Some(false)
                    } else {
                        None
                    }
                })
        });
        if let Some(success) = result {
            let login = self.login.take().unwrap();
            drop(login.rpc);
            let result = (|| {
                let auth = if success {
                    read_vault(&login.home)?
                } else {
                    None
                };
                if let Some(auth) = auth {
                    self.save_login(auth, &login.name, login.target_id.as_deref())
                        .map(|_| ())
                } else {
                    Err(err("loginFailed"))
                }
            })();
            // Preserve a completed login if reading it or saving the profile fails.
            if success && !result.as_ref().is_err_and(|e| e == "accounts:reauthMismatch") {
                result.as_ref().map_err(Clone::clone)?;
            }
            let cleanup = cleanup_login_home(&self.root, &login.home);
            result?;
            cleanup?;
        }
        Ok(())
    }
    fn refresh(&mut self, id: &str) -> Result<()> {
        self.refresh_quota(id).map(|_| ())
    }
    fn batch_ready(&self) -> bool {
        // The batch path needs a CLI that renews tokens proactively before expiry,
        // which is the capability SUPPORTED introduced; a newer CLI keeps it. Pinning
        // one patch release silently disabled batched quota refresh on every upgrade.
        self.cli
            .as_ref()
            .is_some_and(|cli| cli.version >= min_version())
    }
    fn refresh_quota(&mut self, id: &str) -> Result<Option<String>> {
        let i = self.index(id)?;
        let active =
            self.state["activeId"] == id && self.state["accounts"][i]["recoveredLogin"] != true;
        let home = if active {
            self.global.clone()
        } else {
            self.home(id)?
        };
        let profile_home = self.home(id)?;
        fs::create_dir_all(&profile_home).map_err(|_| err("storage"))?;
        let _profile = profile_lease(&profile_home)?;
        let mut quota_error: Option<String> = None;
        let result: Result<()> = (|| {
            let read_auth = || {
                let auth = if active {
                    read_global(&home)?
                } else {
                    read_vault(&home)?.ok_or_else(|| err("loginRequired"))?
                };
                if auth.is_null() {
                    return Err(err("loginRequired"));
                }
                if identity(&auth)?.0 != id {
                    return Err(err("externalChanged"));
                }
                Ok(auth)
            };
            read_auth()?;
            let mut rpc = self.rpc(&home, !active)?;
            let (account, quota) = read_account_and_quota(|method, params| rpc.call(method, params), true)?;
            let auth = read_auth()?;
            self.state["accounts"][i]["plan"] = account["account"]["planType"].clone();
            self.state["accounts"][i]["accountCheckedAt"] = json!(now());
            if active {
                let fp = fingerprint(&auth);
                if self.state["fingerprint"].as_str() != Some(&fp) {
                    write_vault(&self.home(id)?, &auth)?;
                    self.state["fingerprint"] = json!(fp);
                }
            }
            match quota {
                Ok(quotas) => {
                    self.state["accounts"][i]["windows"] = json!(quota_windows(&quotas));
                    self.state["accounts"][i]["checkedAt"] = json!(now());
                }
                Err(reason) => quota_error = Some(error_code(&reason)),
            }
            Ok(())
        })();
        match &result {
            Err(reason) => {
                let code = error_code(reason);
                self.state["accounts"][i]["error"] = json!(code);
                self.state["accounts"][i]["errorCode"] = json!(code);
                self.state["accounts"][i]["errorAt"] = json!(now());
                self.state["accounts"][i]["quotaErrorCode"] = Value::Null;
            }
            Ok(()) => {
                self.state["accounts"][i]["error"] = Value::Null;
                self.state["accounts"][i]["errorCode"] = Value::Null;
                self.state["accounts"][i]["errorAt"] = Value::Null;
                self.state["accounts"][i]["quotaErrorCode"] = match &quota_error {
                    Some(code) => json!(code),
                    None => Value::Null,
                };
            }
        }
        self.save()?;
        result.map(|_| quota_error)
    }
    fn switch(&mut self, app: &tauri::AppHandle, id: &str, confirmed: bool) -> Result<()> {
        let index = self.index(id)?;
        if self.cli.is_none() {
            return Err(err("cliMissing"));
        }
        let active = self.state["activeId"].clone();
        if self.reconcile()? && self.state["activeId"] != active {
            return Err(err("externalChanged"));
        }
        self.desktop = system::powershell(app, json!({"operation":"codex-desktop"}))?;
        if self.desktop["ambiguous"] == true {
            return Err(err("desktopAmbiguous"));
        }
        let home = self.home(id)?;
        let _profile = profile_lease(&home)?;
        let next = read_vault(&home)?.ok_or_else(|| err("loginRequired"))?;
        if identity(&next)?.0 != id {
            return Err(err("externalChanged"));
        }
        if self.desktop["running"] == true && !confirmed {
            self.state["pendingId"] = json!(id);
            self.state["notice"] = json!("restartRequired");
            return self.save();
        }
        let recovered = self.state["accounts"][index]["recoveredLogin"] == true;
        let before = read_global(&self.global)?;
        let cfg = config(&self.global)?;
        if cfg
            .get("forced_login_method")
            .and_then(toml::Value::as_str)
            .is_some_and(|v| v != "chatgpt")
        {
            return Err(err("configuration"));
        }
        if let Some(workspace) = cfg
            .get("forced_chatgpt_workspace_id")
            .and_then(toml::Value::as_str)
        {
            if next["tokens"]["account_id"] != workspace {
                return Err(err("configuration"));
            }
        }
        let restarted = self.desktop["running"] == true;
        if restarted {
            system::powershell(
                app,
                json!({"operation":"codex-desktop-close","path":self.desktop["launchPath"]}),
            )
            .map_err(|_| err("closeRequired"))?;
        }
        let mut committed = Value::Null;
        let result = (|| {
            let desktop = system::powershell(app, json!({"operation":"codex-desktop"}))?;
            if desktop["running"] == true || desktop["ambiguous"] == true {
                return Err(err("closeRequired"));
            }
            // Shutdown may persist a freshly rotated token.
            let outgoing = read_global(&self.global)?;
            let outgoing_id = identity(&outgoing).ok().map(|x| x.0);
            if outgoing != before
                && (outgoing_id.is_none() || outgoing_id != identity(&before).ok().map(|x| x.0))
            {
                self.reconcile()?;
                return Err(err("externalChanged"));
            }
            if let Some(outgoing_id) = outgoing_id.as_deref() {
                match self.index(outgoing_id) {
                    Ok(i) if self.state["accounts"][i]["recoveredLogin"] != true => {
                        write_vault(&self.home(outgoing_id)?, &outgoing)?;
                    }
                    Ok(_) => {}
                    Err(_) => {
                        self.add(outgoing.clone(), "")?;
                    }
                }
            }
            committed = self.state.clone();
            if let Some(outgoing_id) = outgoing_id.as_deref().filter(|outgoing_id| *outgoing_id != id) {
                committed["previousId"] = json!(outgoing_id);
            }
            committed["activeId"] = json!(id);
            // Keep the identity watcher in step with the switch so the next token
            // refresh of the selected account is not mistaken for an external change.
            committed["activeIdentity"] = json!(id);
            committed["pendingId"] = Value::Null;
            committed["lastSwitch"] = json!(now());
            committed["notice"] = json!("switched");
            committed["noticeAt"] = committed["lastSwitch"].clone();
            committed["accounts"][index]["recoveredLogin"] = Value::Null;
            let selected = if !recovered && outgoing_id.as_deref() == Some(id) {
                &outgoing
            } else {
                &next
            };
            replace_global(&self.global, selected, &outgoing, || {
                // Verify using Codex itself: its policy/config layers remain authoritative.
                let mut rpc = self.rpc(&self.global, false)?;
                let account = rpc.call("account/read", json!({"refreshToken":false}))?;
                let applied = read_global(&self.global)?;
                if account["account"]["type"] != "chatgpt" || identity(&applied)?.0 != id {
                    return Err(err("switchFailed"));
                }
                let applied_profile = &mut committed["accounts"][index];
                applied_profile["accountCheckedAt"] = json!(now());
                if applied_profile["errorCode"] == "loginRequired" || applied_profile["error"] == "loginRequired" {
                    applied_profile["error"] = Value::Null;
                    applied_profile["errorCode"] = Value::Null;
                    applied_profile["errorAt"] = Value::Null;
                    applied_profile["quotaErrorCode"] = json!("quotaReadFailed");
                }
                committed["fingerprint"] = json!(fingerprint(&applied));
                storage::write(&self.path, &committed).map_err(|_| err("storage"))
            })
        })();
        if let Err(error) = result {
            if restarted {
                let _ = system::powershell(
                    app,
                    json!({"operation":"codex-desktop-open","path":self.desktop["launchPath"]}),
                );
            }
            return Err(error);
        }
        self.state = committed;
        if restarted {
            system::powershell(
                app,
                json!({"operation":"codex-desktop-open","path":self.desktop["launchPath"]}),
            )
            .map_err(|_| err("restartFailed"))?;
        }
        Ok(())
    }
    fn validate_pending_automatic(&mut self, id: &str) -> Result<bool> {
        if self.state["pendingAutomatic"] != true {
            return Ok(true);
        }
        let active = self.state["activeId"].as_str().map(str::to_owned);
        if let Some(active) = active {
            let _ = self.refresh(&active);
        }
        let _ = self.refresh(id);
        let index = self.index(id)?;
        let valid = self.state["settings"]["enabled"] == true
            && depleted(&self.state, now())
            && headroom(&self.state["accounts"][index], now()).is_some_and(|n| {
                n > self.state["settings"]["threshold"]
                    .as_f64()
                    .unwrap_or(DEFAULT_THRESHOLD)
            });
        if !valid {
            self.state["pendingId"] = Value::Null;
            self.state["pendingAutomatic"] = json!(false);
            self.state["notice"] = json!("noCandidate");
            self.save()?;
        }
        Ok(valid)
    }
    fn process_pending(&mut self, app: &tauri::AppHandle) -> Result<()> {
        let Some(id) = self.state["pendingId"].as_str().map(str::to_owned) else {
            return Ok(());
        };
        let desktop = system::powershell(app, json!({"operation":"codex-desktop"}))?;
        if desktop["running"] == true {
            return Ok(());
        }
        if self.validate_pending_automatic(&id)? {
            self.switch(app, &id, false)?;
            notify(
                app,
                "switched",
                self.state["language"].as_str().unwrap_or("en"),
            );
        }
        Ok(())
    }
    fn automation(&mut self, app: &tauri::AppHandle) -> Result<()> {
        if self.state["settings"]["enabled"] != true || self.cli.is_none() {
            return Ok(());
        }
        if self.reconcile()? {
            return Ok(());
        }
        if !self.state["pendingId"].is_null() {
            return self.process_pending(app);
        }
        if now() - self.state["lastSwitch"].as_i64().unwrap_or(0) < 600 {
            return Ok(());
        }
        let ids: Vec<String> = self.state["accounts"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(|a| a["id"].as_str().map(str::to_owned))
            .collect();
        for id in ids {
            let _ = self.refresh(&id);
        }
        if let Some(id) = candidate(&self.state, now()) {
            self.state["pendingAutomatic"] = json!(true);
            self.switch(app, &id, false)?;
            notify(
                app,
                if self.state["pendingId"].is_null() {
                    "switched"
                } else {
                    "restartRequired"
                },
                self.state["language"].as_str().unwrap_or("en"),
            );
        } else if depleted(&self.state, now()) && self.state["notice"] != "noCandidate" {
            self.state["notice"] = json!("noCandidate");
            self.save()?;
            notify(
                app,
                "noCandidate",
                self.state["language"].as_str().unwrap_or("en"),
            );
        }
        Ok(())
    }
    fn snapshot(&self) -> Value {
        let accounts: Vec<Value> = self.state["accounts"]
            .as_array()
            .unwrap()
            .iter()
            .map(|a| {
                json!({
            "id":a["id"],"name":a["name"],"email":a["email"],"plan":a["plan"],
            "windows":a["windows"],"checkedAt":a["checkedAt"],"accountCheckedAt":a["accountCheckedAt"],
            "subscriptionDate":a["subscriptionDate"],
            "error":a["error"],"errorCode":a["errorCode"],"errorAt":a["errorAt"],"quotaErrorCode":a["quotaErrorCode"],
            "recoveredLogin":a["recoveredLogin"] == true})
            })
            .collect();
        let mut value = json!({"accounts":accounts,"activeId":self.state["activeId"],"pendingId":self.state["pendingId"],
            "previousId":self.state["previousId"],"settings":self.state["settings"],"lastSwitch":self.state["lastSwitch"],"notice":self.state["notice"],"noticeAt":self.state["noticeAt"]});
        value["errorCode"] = self.state["summaryErrorCode"].clone();
        value["cliReady"] = json!(self.cli.is_some());
        value["cliActiveIds"] = json!(super::embedded_terminal::active_codex_account_ids());
        value["cliBroken"] = json!(self.cli.is_none() && self.cli_broken);
        value["quotaBatchReady"] = json!(self.batch_ready());
        value["cliVersion"] = self
            .cli
            .as_ref()
            .map(|cli| json!(cli_version_label(cli.version)))
            .unwrap_or(Value::Null);
        value["supportedVersion"] = json!(SUPPORTED);
        value["desktopRunning"] = self.desktop["running"].clone();
        value["desktopVerified"] = json!(false); // Only a recorded live acceptance can change this claim.
        value["loginPending"] = json!(self.login.is_some());
        value
    }
}
fn replace_global(
    home: &Path,
    next: &Value,
    before: &Value,
    verify: impl FnOnce() -> Result<()>,
) -> Result<()> {
    if fingerprint(&read_global(home)?) != fingerprint(before) {
        return Err(err("externalChanged"));
    }
    let mode = mode(home)?;
    let file = home.join("auth.json");
    let old_file = match fs::read(&file) {
        Ok(bytes) => Some(bytes),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => None,
        _ => return Err(err("storage")),
    };
    let old_vault = if mode.ends_with("encrypted") {
        read_vault(home)?
    } else if mode.ends_with("direct") {
        read_direct_vault(home)?
    } else {
        None
    };
    let publish = if mode == "file" {
        atomic_bytes(&file, next.to_string().as_bytes())
    } else if mode.ends_with("encrypted") {
        write_vault(home, next)
    } else {
        write_direct_vault(home, next)
    };
    let result = publish.and_then(|_| verify());
    if let Err(error) = result {
        // Never roll back over a third party's newly selected account.
        let current = read_global(home)?;
        if !current.is_null()
            && fingerprint(&current) != fingerprint(before)
            && fingerprint(&current) != fingerprint(next)
        {
            return Err(err("externalChanged"));
        }
        let rollback: Result<()> = (|| {
            if mode == "file" {
                if let Some(bytes) = old_file {
                    atomic_bytes(&file, &bytes)?;
                } else if file.exists() {
                    fs::remove_file(&file).map_err(|_| err("storage"))?;
                }
            } else if mode.ends_with("encrypted") {
                if let Some(value) = old_vault {
                    write_vault(home, &value)?;
                } else if encrypted_path(home).exists() {
                    fs::remove_file(encrypted_path(home)).map_err(|_| err("storage"))?;
                }
            } else if let Some(value) = old_vault {
                write_direct_vault(home, &value)?;
            } else {
                delete_direct_vault(home)?;
            }
            Ok(())
        })();
        return if rollback.is_err() {
            Err(err("rollbackFailed"))
        } else {
            Err(error)
        };
    }
    Ok(())
}
fn atomic_bytes(path: &Path, bytes: &[u8]) -> Result<()> {
    let tmp = path.with_extension("vibehub.tmp");
    let result = (|| {
        let mut file = fs::File::create(&tmp).map_err(|_| err("storage"))?;
        file.write_all(bytes)
            .and_then(|_| file.sync_all())
            .map_err(|_| err("storage"))?;
        drop(file);
        fs::rename(&tmp, path).map_err(|_| err("storage"))
    })();
    if result.is_err() {
        let _ = fs::remove_file(&tmp);
    }
    result
}
fn notify(app: &tauri::AppHandle, reason: &str, language: &str) {
    let body = match (language, reason) {
        ("fa", "restartRequired") => {
            "تعویض حساب Codex آماده است؛ برای راه‌اندازی مجدد، وایب‌هاب را باز کنید."
        }
        ("fa", "switched") => "حساب فعال Codex تغییر کرد.",
        ("fa", _) => "حساب Codex دیگری با سهمیه کافی پیدا نشد.",
        ("zh", "restartRequired") => "Codex 账户切换正在等待您在 VibeHub 中确认重新启动。",
        ("zh", "switched") => "当前 Codex 账户已更改。",
        ("zh", _) => "没有找到其他具有足够可用额度的 Codex 账户。",
        (_, "restartRequired") => {
            "Codex account switch is waiting for your restart confirmation in VibeHub."
        }
        (_, "switched") => "The active Codex account changed.",
        (_, _) => "No other Codex account has sufficient available quota.",
    };
    let _ = app
        .notification()
        .builder()
        .title("VibeHub · Codex")
        .body(body)
        .show();
    let _ = app.emit("codex-accounts-changed", json!({"reason":reason}));
}
fn quota_windows(raw: &Value) -> Vec<Value> {
    let buckets: Vec<(String, &Value)> = if let Some(map) = raw["rateLimitsByLimitId"]
        .as_object()
        .filter(|m| !m.is_empty())
    {
        map.iter().map(|(k, v)| (k.clone(), v)).collect()
    } else {
        vec![("codex".into(), &raw["rateLimits"])]
    };
    let mut result = Vec::new();
    for (bucket, limits) in buckets {
        for name in ["primary", "secondary"] {
            let window = &limits[name];
            if window.is_null() {
                continue;
            }
            let used = window["usedPercent"]
                .as_f64()
                .filter(|v| v.is_finite() && (0.0..=100.0).contains(v));
            result.push(
                json!({"bucket":bucket,"name":name,"remaining":used.map(|v|100.0-v),
            "minutes":window["windowDurationMins"],"resetsAt":window["resetsAt"]}),
            );
        }
    }
    result
}
fn headroom(account: &Value, timestamp: i64) -> Option<f64> {
    let checked = account["checkedAt"].as_i64()?;
    if account["recoveredLogin"] == true
        || !account["error"].is_null()
        || timestamp < checked
        || timestamp - checked > 360
    {
        return None;
    }
    let windows = account["windows"].as_array()?;
    if windows.is_empty() {
        return None;
    }
    let mut min: f64 = 100.0;
    for window in windows {
        let remaining = window["remaining"].as_f64()?;
        if !(0.0..=100.0).contains(&remaining)
            || window["resetsAt"].as_i64().is_none_or(|t| t <= timestamp)
        {
            return None;
        }
        min = min.min(remaining);
    }
    Some(min)
}
fn depleted(state: &Value, timestamp: i64) -> bool {
    state["accounts"].as_array().is_some_and(|accounts| {
        accounts.iter().any(|a| {
            a["id"] == state["activeId"]
                && headroom(a, timestamp).is_some_and(|v| {
                    v <= state["settings"]["threshold"]
                        .as_f64()
                        .unwrap_or(DEFAULT_THRESHOLD)
                })
        })
    })
}
fn candidate(state: &Value, timestamp: i64) -> Option<String> {
    if state["settings"]["enabled"] != true
        || timestamp - state["lastSwitch"].as_i64().unwrap_or(0) < 600
        || !depleted(state, timestamp)
    {
        return None;
    }
    let threshold = state["settings"]["threshold"]
        .as_f64()
        .unwrap_or(DEFAULT_THRESHOLD);
    let mut best: Option<(&Value, f64)> = None;
    for account in state["accounts"].as_array()? {
        if account["id"] == state["activeId"] {
            continue;
        }
        if let Some(score) = headroom(account, timestamp).filter(|v| *v > threshold) {
            if best.is_none_or(|(_, old)| score > old) {
                best = Some((account, score));
            }
        }
    }
    best.and_then(|(a, _)| a["id"].as_str().map(str::to_owned))
}

pub fn isolated_cli_command(app: &tauri::AppHandle, id: &str, cwd: Option<&Path>) -> Result<(portable_pty::CommandBuilder, fs::File)> {
    let mut guard = BROKER.try_lock().map_err(|_| err("busy"))?;
    if guard.is_none() {
        *guard = Some(Broker::new(app)?);
    }
    let broker = guard.as_mut().unwrap();
    let _lease = broker.lease()?;
    broker.reload()?;
    let proxy = super::launch_request(app, "chatgpt", None).map_err(|_| err("configuration"))?;
    broker.isolated_cli(id, cwd, &proxy)
}

pub fn handle(app: &tauri::AppHandle, action: &str, payload: Value) -> Result<Value> {
    // ponytail: one broker serializes at most 16 local accounts; split locks if parallel refresh is needed.
    let mut guard = BROKER.try_lock().map_err(|_| err("busy"))?;
    if guard.is_none() {
        *guard = Some(Broker::new(app)?);
    }
    let broker = guard.as_mut().unwrap();
    let _lease = broker.lease()?;
    broker.reload()?;
    if !broker.cleaned_orphans && broker.login.is_none() {
        broker.cleaned_orphans = true;
        cleanup_orphaned_login_homes(&broker.root);
    }
    let initial = broker.state.clone();
    if let Some(language) = payload["language"]
        .as_str()
        .filter(|v| ["fa", "en", "zh"].contains(v))
    {
        if broker.state["language"] != language {
            broker.state["language"] = json!(language);
            broker.save()?;
        }
    }
    if matches!(
        action,
        "login" | "import" | "importJson" | "refresh" | "refreshQuota" | "switch"
    ) {
        // A broken proxy profile for this app is a configuration problem, not a
        // generic failure; give it a translated, specific error.
        broker.proxy = super::launch_request(app, "chatgpt", None)
            .map_err(|_| err("configuration"))?;
    }
    if let Err(error) = broker.poll_login() {
        broker.state["notice"] = json!(error.strip_prefix("accounts:").unwrap_or("loginFailed"));
    }
    match action {
        "list" => {
            if broker.cli.is_none() {
                let found = probe_cli();
                broker.cli = found.cli;
                broker.cli_broken = found.broken;
            }
            broker.desktop = desktop_probe(app)?;
            if let Err(error) = broker
                .read_initial_account()
                .and_then(|_| broker.reconcile())
            {
                broker.state["summaryErrorCode"] = json!(error_code(&error));
                broker.state["notice"] =
                    json!(error.strip_prefix("accounts:").unwrap_or("storage"));
            } else {
                broker.state["summaryErrorCode"] = Value::Null;
            }
        }
        "login" => {
            if broker.login.is_some() {
                return Err(err("busy"));
            }
            let target_id = if let Some(id) = payload["id"].as_str() {
                broker.index(id)?;
                let home = broker.home(id)?;
                fs::create_dir_all(&home).map_err(|_| err("storage"))?;
                let _profile = profile_lease(&home)?;
                Some(id.to_owned())
            } else if broker.state["accounts"].as_array().unwrap().len() >= 16 {
                return Err(err("tooMany"));
            } else {
                None
            };
            let mut nonce = [0; 12];
            rand::rngs::OsRng
                .try_fill_bytes(&mut nonce)
                .map_err(|_| err("storage"))?;
            let home = broker.root.join(format!("login-{}", URL_SAFE_NO_PAD.encode(nonce)));
            let mut rpc = broker.rpc(&home, true)?;
            let response = rpc.call("account/login/start", json!({"type":"chatgpt"}))?;
            let url = response["authUrl"]
                .as_str()
                .ok_or_else(|| err("protocol"))?
                .to_owned();
            let parsed = reqwest::Url::parse(&url).map_err(|_| err("protocol"))?;
            if parsed.scheme() != "https"
                || !matches!(parsed.host_str(), Some("auth.openai.com" | "chatgpt.com"))
            {
                return Err(err("protocol"));
            }
            use tauri_plugin_opener::OpenerExt;
            app.opener()
                .open_url(url, None::<&str>)
                .map_err(|_| err("browser"))?;
            if matches!(broker.state["notice"].as_str(), Some("reauthMismatch" | "loginFailed")) {
                broker.state["notice"] = Value::Null;
            }
            broker.login = Some(Login {
                name: payload["name"]
                    .as_str()
                    .unwrap_or("")
                    .chars()
                    .take(120)
                    .collect(),
                target_id,
                home,
                rpc,
                login_id: response["loginId"]
                    .as_str()
                    .ok_or_else(|| err("protocol"))?
                    .into(),
                started: Instant::now(),
            });
        }
        "cancel" => {
            if let Some(mut login) = broker.login.take() {
                let _ = login
                    .rpc
                    .call("account/login/cancel", json!({"loginId":login.login_id}));
                drop(login.rpc);
                cleanup_login_home(&broker.root, &login.home)?;
            }
        }
        "import" => {
            if broker.cli.is_none() {
                return Err(err("cliMissing"));
            }
            let auth = read_global(&broker.global)?;
            let id = broker.add(auth, payload["name"].as_str().unwrap_or(""))?;
            broker.state["fingerprint"] = Value::Null;
            broker.reconcile()?;
            let _ = broker.refresh(&id);
        }
        "importJson" => {
            // Only a native file picker chooses the file. Secrets never enter webview IPC.
            let selection = system::powershell(app, json!({"operation":"pick-account-json"}))?;
            if let Some(path) = selection["path"].as_str() {
                let mut bytes = Vec::new();
                fs::File::open(path)
                    .and_then(|file| file.take(256 * 1024 + 1).read_to_end(&mut bytes))
                    .map_err(|_| err("jsonInvalid"))?;
                let auth = parse_account_json(&bytes)?;
                broker.add(auth, payload["name"].as_str().unwrap_or(""))?;
                broker.reconcile()?;
            }
        }
        "refresh" => {
            broker.reconcile()?;
            let result = broker.refresh(
                payload["id"]
                    .as_str()
                    .ok_or_else(|| err("unknownAccount"))?,
            );
            if !result.as_ref().is_err_and(|e| e == "accounts:loginRequired") {
                result?;
            }
        }
        "refreshQuota" => {
            if !broker.batch_ready() || broker.login.is_some() {
                return Err(err("busy"));
            }
            broker.reconcile()?;
            let id = payload["id"].as_str().ok_or_else(|| err("unknownAccount"))?;
            let code = match broker.refresh_quota(id) {
                Ok(code) => code,
                Err(reason) => Some(error_code(&reason)),
            };
            let mut snapshot = broker.snapshot();
            snapshot["quotaBatchCode"] = json!(code);
            return Ok(snapshot);
        }
        "subscriptionDate" => {
            let id = payload["id"].as_str().ok_or_else(|| err("unknownAccount"))?;
            let i = broker.index(id)?;
            let date = payload.get("date").ok_or_else(|| err("subscriptionDateInvalid"))?;
            if !date.is_null() && !date.as_str().is_some_and(valid_subscription_date) {
                return Err(err("subscriptionDateInvalid"));
            }
            broker.state["accounts"][i]["subscriptionDate"] = date.clone();
        }
        "rename" => {
            let i = broker.index(payload["id"].as_str().unwrap_or(""))?;
            let name = payload["name"].as_str().unwrap_or("").trim();
            if name.is_empty() || name.chars().count() > 120 || name.chars().any(char::is_control) {
                return Err(err("invalidName"));
            }
            broker.state["accounts"][i]["name"] = json!(name);
            broker.save()?;
        }
        "delete" => {
            let id = payload["id"].as_str().unwrap_or("");
            let i = broker.index(id)?;
            let home = broker.home(id)?;
            let _profile = profile_lease(&home)?;
            delete_vault(&home)?;
            broker.state["accounts"].as_array_mut().unwrap().remove(i);
            if broker.state["activeId"] == id {
                broker.state["activeId"] = Value::Null;
            }
            if broker.state["pendingId"] == id {
                broker.state["pendingId"] = Value::Null;
            }
            broker.save()?;
        }
        "switch" => {
            let id = payload["id"].as_str().unwrap_or("");
            if broker.state["pendingId"] == id && broker.state["pendingAutomatic"] == true {
                if broker.validate_pending_automatic(id)? {
                    broker.switch(app, id, payload["confirmRestart"] == true)?;
                }
            } else {
                broker.state["pendingAutomatic"] = json!(false);
                broker.switch(app, id, payload["confirmRestart"] == true)?;
            }
        }
        "dismiss" => {
            broker.state["pendingId"] = Value::Null;
            broker.state["notice"] = Value::Null;
            broker.save()?;
        }
        "settings" => {
            let threshold = payload["threshold"]
                .as_u64()
                .filter(|v| *v <= 90)
                .ok_or_else(|| err("configuration"))?;
            let enabled = payload["enabled"]
                .as_bool()
                .ok_or_else(|| err("configuration"))?;
            broker.state["settings"] = json!({"enabled":enabled,"threshold":threshold});
            broker.save()?;
            if !enabled && broker.state["pendingAutomatic"] == true {
                broker.state["pendingId"] = Value::Null;
                broker.state["pendingAutomatic"] = json!(false);
                broker.state["notice"] = Value::Null;
                broker.save()?;
            }
        }
        _ => return Err(err("protocol")),
    }
    if broker.state != initial {
        broker.save()?;
    }
    Ok(broker.snapshot())
}
pub fn start_monitor(app: tauri::AppHandle) {
    std::thread::spawn(move || {
        let mut next = Instant::now() + Duration::from_secs(300);
        loop {
            std::thread::sleep(Duration::from_secs(10));
            let Ok(mut guard) = BROKER.try_lock() else {
                continue;
            };
            if guard.is_none() {
                *guard = Broker::new(&app).ok();
            }
            let Some(broker) = guard.as_mut() else {
                continue;
            };
            let Ok(_lease) = broker.lease() else {
                continue;
            };
            if broker.reload().is_err() {
                continue;
            }
            let initial = broker.state.clone();
            if let Err(error) = broker.poll_login() {
                broker.state["notice"] =
                    json!(error.strip_prefix("accounts:").unwrap_or("loginFailed"));
            }
            if !broker.state["pendingId"].is_null() {
                match super::launch_request(&app, "chatgpt", None) {
                    Ok(proxy) => {
                        broker.proxy = proxy;
                        let _ = broker.process_pending(&app);
                    }
                    Err(_) => broker.state["notice"] = json!("configuration"),
                }
            }
            if Instant::now() >= next {
                if let Ok(proxy) = super::launch_request(&app, "chatgpt", None) {
                    broker.proxy = proxy;
                    if let Err(error) = broker.automation(&app) {
                        broker.state["notice"] =
                            json!(error.strip_prefix("accounts:").unwrap_or("requestFailed"));
                    }
                }
                next = Instant::now() + Duration::from_secs(300);
            }
            if broker.state != initial {
                let _ = broker.save();
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    struct Sandbox(PathBuf);
    impl Sandbox {
        fn new() -> Self {
            static NEXT_SANDBOX: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
            let path = std::env::temp_dir().join(format!(
                "vibehub-accounts-{}-{}-{}",
                std::process::id(),
                chrono::Utc::now().timestamp_nanos_opt().unwrap(),
                NEXT_SANDBOX.fetch_add(1, std::sync::atomic::Ordering::Relaxed)
            ));
            fs::create_dir_all(&path).unwrap();
            Self(path)
        }
    }
    impl Drop for Sandbox {
        fn drop(&mut self) {
            let _ = delete_vault(&self.0);
            let _ = delete_direct_vault(&self.0);
            let _ = fs::remove_dir_all(&self.0);
        }
    }
    fn synthetic_auth(workspace: &str) -> Value {
        let claims = URL_SAFE_NO_PAD.encode(json!({"sub":"fixture","email":"fixture@example.invalid","https://api.openai.com/auth":{"chatgpt_account_id":workspace,"chatgpt_plan_type":"plus"}}).to_string());
        json!({"tokens":{"account_id":workspace,"id_token":format!("e30.{claims}.e30"),"access_token":"synthetic-access","refresh_token":"synthetic-refresh"},"last_refresh":"2026-10-27T00:00:00Z"})
    }
    #[test]
    fn isolated_launch_uses_only_the_chosen_account_home_and_protects_it() {
        let global = Sandbox::new();
        let profiles = Sandbox::new();
        let project = Sandbox::new();
        let desktop = synthetic_auth("desktop");
        let selected = synthetic_auth("selected");
        let desktop_id = identity(&desktop).unwrap().0;
        let selected_id = identity(&selected).unwrap().0;
        storage::write(&global.0.join("auth.json"), &desktop).unwrap();
        let broker = Broker {
            path: profiles.0.join("accounts.json"),
            root: profiles.0.clone(),
            global: global.0.clone(),
            cli: Some(Cli { path: PathBuf::from("codex.exe"), version: ISOLATED_CLI_MIN }),
            cli_broken: false,
            state: json!({"accounts":[{"id":desktop_id},{"id":selected_id}],"activeId":desktop_id}),
            login: None,
            proxy: json!({}),
            desktop: json!({}),
            cleaned_orphans: true,
        };
        let profile = Sandbox(broker.home(&selected_id).unwrap());
        fs::create_dir_all(&profile.0).unwrap();
        write_vault(&profile.0, &selected).unwrap();
        let state_before = broker.state.clone();
        let desktop_before = fs::read(global.0.join("auth.json")).unwrap();
        let (command, lease) = broker.isolated_cli(&selected_id, Some(&project.0), &json!({})).unwrap();
        assert_eq!(command.get_env("CODEX_HOME"), Some(profile.0.as_os_str()));
        assert_eq!(command.get_cwd().map(|dir| dir.as_os_str()), Some(project.0.as_os_str()));
        assert_eq!(command.get_argv()[0], "codex.exe");
        assert!(command.get_argv().iter().any(|arg| arg == "--no-daemon"));
        assert!(command.get_argv().iter().any(|arg| arg == "secret_auth_storage"));
        assert!(command.get_argv().iter().any(|arg| arg == "cli_auth_credentials_store=\"keyring\""));
        for key in CLI_AUTH_OVERRIDES {
            assert!(command.get_env(key).is_none());
        }
        assert_eq!(broker.isolated_cli(&selected_id, None, &json!({})).err(), Some(err("cliInUse")));
        assert_eq!(broker.isolated_cli(&desktop_id, None, &json!({})).err(), Some(err("cliDesktopAccount")));
        assert_eq!(broker.isolated_cli("account-not-saved", None, &json!({})).err(), Some(err("unknownAccount")));
        assert_eq!(broker.state, state_before);
        assert_eq!(fs::read(global.0.join("auth.json")).unwrap(), desktop_before);
        assert_eq!(read_vault(&profile.0).unwrap(), Some(selected));
        assert!(!profile.0.join("auth.json").exists());
        drop(lease);
        assert!(broker.isolated_cli(&selected_id, None, &json!({})).is_ok());
        write_vault(&profile.0, &desktop).unwrap();
        assert_eq!(broker.isolated_cli(&selected_id, None, &json!({})).err(), Some(err("externalChanged")));
    }

    #[test]
    fn json_import_validates_schema_size_and_never_echoes_secrets() {
        let auth = synthetic_auth("json");
        assert_eq!(
            parse_account_json(auth.to_string().as_bytes()).unwrap(),
            auth
        );
        let mut bom = vec![0xef, 0xbb, 0xbf];
        bom.extend(auth.to_string().as_bytes());
        assert_eq!(parse_account_json(&bom).unwrap(), auth);
        for bytes in [
            b"synthetic-secret".to_vec(),
            b"{}".to_vec(),
            vec![b' '; 256 * 1024 + 1],
            b"[]".to_vec(),
        ] {
            assert_eq!(parse_account_json(&bytes).unwrap_err(), err("jsonInvalid"));
        }
    }
    #[test]
    fn default_threshold_migration_runs_once_and_preserves_custom_values() {
        let mut state = json!({"settings":{"enabled":false,"threshold":10}});
        assert!(migrate_threshold(&mut state));
        assert_eq!(state["settings"]["threshold"], 1);
        assert_eq!(state["settings"]["enabled"], false);
        state["settings"]["threshold"] = json!(10);
        assert!(!migrate_threshold(&mut state));
        assert_eq!(state["settings"]["threshold"], 10);
        let mut custom = json!({"settings":{"threshold":5}});
        migrate_threshold(&mut custom);
        assert_eq!(custom["settings"]["threshold"], 5);
    }
    #[test]
    fn one_percent_threshold_does_not_switch_early_or_choose_an_exhausted_account() {
        let mut state = json!({"accounts":[account("a",1.1),account("b",1.0),account("c",60.0)],"activeId":"a","settings":{"enabled":true},"lastSwitch":0});
        assert_eq!(candidate(&state, 1000), None);
        state["accounts"][0]["windows"][0]["remaining"] = json!(1.0);
        assert_eq!(candidate(&state, 1000), Some("c".into()));
        state["accounts"][2]["windows"][0]["remaining"] = json!(0.0);
        assert_eq!(candidate(&state, 1000), None);
    }
    #[test]
    fn initial_local_account_is_saved_without_replacing_current_credentials() {
        let global = Sandbox::new();
        let profiles = Sandbox::new();
        let auth = synthetic_auth("current");
        storage::write(&global.0.join("auth.json"), &auth).unwrap();
        let mut broker = Broker {
            path: profiles.0.join("accounts.json"),
            root: profiles.0.clone(),
            global: global.0.clone(),
            cli: None,
            cli_broken: false,
            state: json!({"accounts":[],"settings":{"enabled":false,"threshold":1}}),
            login: None,
            proxy: json!({}),
            desktop: json!({}),
            cleaned_orphans: true,
        };
        broker.read_initial_account().unwrap();
        let id = identity(&auth).unwrap().0;
        assert_eq!(broker.state["activeId"], id);
        assert_eq!(broker.state["accounts"].as_array().unwrap().len(), 1);
        assert_eq!(read_global(&global.0).unwrap(), auth);
        broker.read_initial_account().unwrap();
        assert_eq!(broker.state["accounts"].as_array().unwrap().len(), 1);
        let imported = synthetic_auth("imported");
        let imported_id = broker
            .add(parse_account_json(imported.to_string().as_bytes()).unwrap(), "")
            .unwrap();
        broker.reconcile().unwrap();
        assert_eq!(broker.state["activeId"], id);
        assert_eq!(read_global(&global.0).unwrap(), auth);
        assert_eq!(read_vault(&broker.home(&imported_id).unwrap()).unwrap(), Some(imported));
        assert!(parse_account_json(b"invalid-credential").is_err());
        assert_eq!(read_global(&global.0).unwrap(), auth);
        delete_vault(&broker.home(&imported_id).unwrap()).unwrap();
        delete_vault(&broker.home(&id).unwrap()).unwrap();
    }
    #[test]
    fn file_transaction_rolls_back_and_refuses_external_edits() {
        let root = Sandbox::new();
        let path = root.0.join("auth.json");
        let before = synthetic_auth("before");
        let next = synthetic_auth("next");
        storage::write(&path, &before).unwrap();
        assert!(replace_global(&root.0, &next, &before, || Err(err("switchFailed"))).is_err());
        assert_eq!(read_global(&root.0).unwrap(), before);
        let blocked = root.0.join("blocked-index");
        fs::write(&blocked, b"not a directory").unwrap();
        assert!(
            replace_global(&root.0, &next, &before, || {
                storage::write(&blocked.join("accounts.json"), &json!({"activeId":"next"}))
            })
            .is_err()
        );
        assert_eq!(read_global(&root.0).unwrap(), before);
        let external = synthetic_auth("external");
        storage::write(&path, &external).unwrap();
        assert_eq!(
            replace_global(&root.0, &next, &before, || Ok(())).unwrap_err(),
            err("externalChanged")
        );
        assert_eq!(read_global(&root.0).unwrap(), external);
        assert_eq!(
            replace_global(&root.0, &next, &external, || {
                storage::write(&path, &before)?;
                Err(err("switchFailed"))
            })
            .unwrap_err(),
            err("externalChanged")
        );
        assert_eq!(read_global(&root.0).unwrap(), before);
    }
    #[test]
    fn encrypted_profiles_keep_tokens_off_disk_and_restore_failed_switch() {
        let root = Sandbox::new();
        fs::write(
            root.0.join("config.toml"),
            "cli_auth_credentials_store = 'keyring'\n[features]\nsecret_auth_storage = true\n",
        )
        .unwrap();
        let before = synthetic_auth("before");
        let next = synthetic_auth("next");
        write_vault(&root.0, &before).unwrap();
        assert_eq!(read_global(&root.0).unwrap(), before);
        assert!(!root.0.join("auth.json").exists());
        let ciphertext = fs::read(encrypted_path(&root.0)).unwrap();
        assert!(!String::from_utf8_lossy(&ciphertext).contains("synthetic-access"));
        assert!(replace_global(&root.0, &next, &before, || Err(err("switchFailed"))).is_err());
        assert_eq!(read_global(&root.0).unwrap(), before);
        replace_global(&root.0, &next, &before, || Ok(())).unwrap();
        assert_eq!(read_global(&root.0).unwrap(), next);
    }
    #[test]
    fn rpc_preserves_login_notifications_and_redacts_protocol_errors() {
        let script = r#"while($line=[Console]::ReadLine()) {
            $r=$line|ConvertFrom-Json
            if($r.method -eq 'initialized'){continue}
            if($r.method -eq 'account/login/start'){
                [Console]::WriteLine('{"method":"account/login/completed","params":{"loginId":"fixture","success":false}}')
                $result=@{loginId='fixture'}
            } elseif($r.method -eq 'fail') {
                [Console]::WriteLine((@{id=$r.id;error=@{message='synthetic-secret'}}|ConvertTo-Json -Compress));continue
            } else {$result=@{}}
            [Console]::WriteLine((@{id=$r.id;result=$result}|ConvertTo-Json -Compress))
        }"#;
        let mut command = Command::new("powershell.exe");
        command
            .args([
                "-NoLogo",
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                script,
            ])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null());
        system::hidden(&mut command);
        let mut rpc = Rpc::from_command(command).unwrap();
        assert_eq!(
            rpc.call("account/login/start", json!({})).unwrap()["loginId"],
            "fixture"
        );
        assert!(
            rpc.drain().iter().any(
                |n| n["method"] == "account/login/completed" && n["params"]["success"] == false
            )
        );
        let error = rpc
            .call("fail", json!({"secret":"synthetic-secret"}))
            .unwrap_err();
        assert_eq!(error, err("requestFailed"));
        assert!(!error.contains("synthetic-secret"));
    }
    #[test]
    fn app_server_errors_map_to_actionable_codes_without_echoing_text() {
        for login in [
            "unexpected status 401 Unauthorized: Encountered invalidated oauth token for user, failing request",
            "stream error: login required",
        ] {
            assert_eq!(app_server_error_code(login), "loginRequired");
        }
        for network in [
            "error sending request for url (https://chatgpt.com/backend-api/)",
            "OAuth token refresh failed: error sending request",
            "stream disconnected before completion: connection reset",
            "dns lookup failed for chatgpt.com",
        ] {
            assert_eq!(app_server_error_code(network), "network");
        }
        assert_eq!(app_server_error_code("request timed out after 25s"), "timeout");
        assert_eq!(app_server_error_code("synthetic-secret"), "requestFailed");
    }
    #[test]
    fn manual_subscription_dates_require_an_exact_calendar_day() {
        assert!(valid_subscription_date("2028-02-29"));
        for invalid in ["2027-02-29", "2028-2-29", "0000-01-01", "2028-02-29T00:00:00Z"] {
            assert!(!valid_subscription_date(invalid));
        }
    }
    #[test]
    fn quota_refresh_uses_current_login_and_only_renews_on_auth_failure() {
        let account = json!({"account":{"type":"chatgpt","planType":"plus"}});
        let quota = json!({"rateLimits":{"primary":{"usedPercent":20}}});
        for (first_quota, retry_quota, expected) in [
            (Ok(quota.clone()), None, Ok(Ok(quota.clone()))),
            (Err(err("network")), None, Ok(Err(err("network")))),
            (
                Err(err("loginRequired")),
                Some(Ok(quota.clone())),
                Ok(Ok(quota.clone())),
            ),
            (
                Err(err("loginRequired")),
                Some(Err(err("loginRequired"))),
                Ok(Err(err("quotaAuthRejected"))),
            ),
        ] {
            let mut steps = VecDeque::from([
                ("account/read", json!({"refreshToken":false}), Ok(account.clone())),
                ("account/rateLimits/read", json!({}), first_quota),
            ]);
            if let Some(retry) = retry_quota {
                steps.extend([
                    ("account/read", json!({"refreshToken":true}), Ok(account.clone())),
                    ("account/rateLimits/read", json!({}), retry),
                ]);
            }
            let result = read_account_and_quota(|method, params| {
                let (expected_method, expected_params, response) = steps.pop_front().unwrap();
                assert_eq!((method, params), (expected_method, expected_params));
                response
            }, true);
            assert_eq!(result, expected.map(|quota| (account.clone(), quota)));
            assert!(steps.is_empty());
        }
        let mut methods = vec![];
        let result = read_account_and_quota(|method, params| {
            methods.push(method.to_owned());
            assert_ne!(params["refreshToken"], true);
            if method == "account/read" { Ok(account.clone()) } else { Err(err("loginRequired")) }
        }, false);
        assert_eq!(result, Ok((account, Err(err("quotaAuthRejected")))));
        assert_eq!(methods, ["account/read", "account/rateLimits/read"]);
    }
    #[test]
    fn quota_refresh_can_recover_when_the_initial_account_read_requires_login() {
        let account = json!({"account":{"type":"chatgpt","planType":"plus"}});
        let quota = json!({"rateLimits":{"primary":{"usedPercent":20}}});
        for initial in [Err(err("loginRequired")), Ok(json!({"account":null}))] {
            let mut steps = VecDeque::from([
                ("account/read", json!({"refreshToken":false}), initial),
                ("account/read", json!({"refreshToken":true}), Ok(account.clone())),
                ("account/rateLimits/read", json!({}), Ok(quota.clone())),
            ]);
            let result = read_account_and_quota(|method, params| {
                let (expected_method, expected_params, response) = steps.pop_front().unwrap();
                assert_eq!((method, params), (expected_method, expected_params));
                response
            }, true);
            assert_eq!(result, Ok((account.clone(), Ok(quota.clone()))));
            assert!(steps.is_empty());
        }
    }
    #[test]
    #[ignore = "Opt-in compatibility check with the installed CLI, synthetic credentials and loopback only"]
    fn installed_cli_quota_read_without_renewal_does_not_contact_oauth() {
        use std::net::TcpListener;
        let cli = find_cli().expect("Codex CLI must be installed");
        assert!(cli.version >= min_version());
        let home = Sandbox::new();
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        listener.set_nonblocking(true).unwrap();
        let base = format!("http://{}", listener.local_addr().unwrap());
        fs::write(home.0.join("config.toml"), format!(
            "chatgpt_base_url = '{base}/backend-api'\nopenai_base_url = '{base}/v1'\ncheck_for_update_on_startup = false\n"
        )).unwrap();
        let mut auth = synthetic_auth("fixture");
        let claims = URL_SAFE_NO_PAD.encode(json!({"exp":now() + 3600}).to_string());
        auth["tokens"]["access_token"] = json!(format!("e30.{claims}.e30"));
        write_vault(&home.0, &auth).unwrap();
        let (sent, received) = mpsc::channel::<()>();
        let worker = std::thread::spawn(move || {
            let mut requests = Vec::new();
            while received.recv_timeout(Duration::from_millis(10)) == Err(mpsc::RecvTimeoutError::Timeout) {
                if let Ok((mut socket, _)) = listener.accept() {
                    socket.set_nonblocking(false).unwrap();
                    socket.set_read_timeout(Some(Duration::from_secs(1))).unwrap();
                    let mut line = String::new();
                    BufReader::new(&mut socket).read_line(&mut line).unwrap();
                    socket.write_all(b"HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\nContent-Length: 0\r\n\r\n").unwrap();
                    requests.push(line);
                }
            }
            requests
        });
        let mut command = Command::new(cli.path);
        command.args(["app-server", "--listen", "stdio://", "-c", "cli_auth_credentials_store=\"keyring\"", "--enable", "secret_auth_storage"])
            .env("CODEX_HOME", &home.0)
            .env("CODEX_REFRESH_TOKEN_URL_OVERRIDE", format!("{base}/oauth/token"))
            .envs(["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY"].map(|key| (key, "http://127.0.0.1:9")))
            .env("NO_PROXY", "localhost,127.0.0.1,::1")
            .env_remove("OPENAI_API_KEY").env_remove("CODEX_API_KEY").env_remove("CODEX_ACCESS_TOKEN")
            .current_dir(&home.0).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
        let mut rpc = Rpc::from_command(command).unwrap();
        let result = read_account_and_quota(|method, params| rpc.call(method, params), false);
        drop(rpc);
        drop(sent);
        let requests = worker.join().unwrap();
        assert_eq!(result.unwrap().1, Err(err("rateLimited")));
        assert!(requests.iter().any(|line| line.contains("/wham/usage")));
        assert!(requests.iter().all(|line| !line.contains("/oauth/token")));
        assert_eq!(read_vault(&home.0).unwrap(), Some(auth));
    }
    #[test]
    #[ignore = "Opt-in installed Codex CLI compatibility check, using isolated synthetic credentials and loopback-only endpoints"]
    fn installed_cli_reads_official_encrypted_profile() {
        let cli = find_cli().expect("Codex CLI must be installed");
        let root = Sandbox::new();
        fs::write(root.0.join("config.toml"),"chatgpt_base_url = 'http://127.0.0.1:9'\nopenai_base_url = 'http://127.0.0.1:9/v1'\ncheck_for_update_on_startup = false\n").unwrap();
        write_vault(&root.0, &synthetic_auth("fixture")).unwrap();
        let mut rpc = Rpc::start(&cli.path, &root.0, true, &json!({"direct":true})).unwrap();
        let result = rpc
            .call("account/read", json!({"refreshToken":false}))
            .unwrap();
        assert_eq!(result["account"]["type"], "chatgpt");
        assert_eq!(result["account"]["email"], "fixture@example.invalid");
    }
    #[test]
    #[ignore = "Opt-in installed Codex CLI compatibility check with a synthetic key"]
    fn reads_encrypted_profile_written_by_installed_cli() {
        let cli = find_cli().expect("Codex CLI must be installed");
        let root = Sandbox::new();
        let mut child = Command::new(cli.path)
            .args([
                "-c", "cli_auth_credentials_store=\"keyring\"",
                "--enable", "secret_auth_storage",
                "login", "--with-api-key",
            ])
            .env("CODEX_HOME", &root.0)
            .current_dir(&root.0)
            .stdin(Stdio::piped())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .unwrap();
        child.stdin.take().unwrap().write_all(b"synthetic-key-not-a-credential\n").unwrap();
        assert!(child.wait().unwrap().success());
        assert_eq!(read_vault(&root.0).unwrap().unwrap()["OPENAI_API_KEY"], "synthetic-key-not-a-credential");
    }
    fn account(id: &str, remaining: f64) -> Value {
        json!({"id":id,"error":null,"checkedAt":1000,"windows":[{"remaining":remaining,"resetsAt":2000}]})
    }
    #[test]
    fn automation_uses_fresh_known_windows_and_cooldown() {
        let mut state = json!({"accounts":[account("a",9.0),account("b",60.0),account("c",80.0)],"activeId":"a","settings":{"enabled":true,"threshold":10},"lastSwitch":0});
        assert_eq!(candidate(&state, 1001).as_deref(), Some("c"));
        state["accounts"][2]["error"] = json!("loginRequired");
        assert_eq!(candidate(&state, 1001).as_deref(), Some("b"));
        state["lastSwitch"] = json!(900);
        assert_eq!(candidate(&state, 1001), None);
        state["lastSwitch"] = json!(0);
        assert_eq!(candidate(&state, 1400), None);
        state["settings"]["enabled"] = json!(false);
        assert_eq!(candidate(&state, 1001), None);
    }
    #[test]
    fn missing_invalid_or_reset_quota_is_never_eligible() {
        let mut a = account("a", 20.0);
        a["windows"][0]["remaining"] = Value::Null;
        assert_eq!(headroom(&a, 1001), None);
        a["windows"][0]["remaining"] = json!(101);
        assert_eq!(headroom(&a, 1001), None);
        a["windows"][0]["remaining"] = json!(80);
        a["windows"][0]["resetsAt"] = json!(1000);
        assert_eq!(headroom(&a, 1001), None);
        assert!(quota_windows(&json!({"rateLimits":null})).is_empty());
        let windows = quota_windows(&json!({"rateLimits":{"primary":{"usedPercent":110}}}));
        assert!(windows[0]["remaining"].is_null());
    }
    #[test]
    fn identity_requires_oauth_and_separates_workspaces() {
        assert!(identity(&json!({"OPENAI_API_KEY":"synthetic"})).is_err());
        let claims = URL_SAFE_NO_PAD.encode(br#"{"sub":"test","email":"test@example.invalid"}"#);
        let mut auth = json!({"tokens":{"account_id":"one","id_token":format!("x.{claims}.x"),"access_token":"synthetic","refresh_token":"synthetic"}});
        let first = identity(&auth).unwrap();
        auth["tokens"]["account_id"] = json!("two");
        assert_ne!(first.0, identity(&auth).unwrap().0);
    }
    #[test]
    fn token_refresh_of_same_account_is_quiet_and_a_new_identity_notifies() {
        let global = Sandbox::new();
        let profiles = Sandbox::new();
        let auth = synthetic_auth("current");
        let id = identity(&auth).unwrap().0;
        storage::write(&global.0.join("auth.json"), &auth).unwrap();
        let mut broker = Broker {
            path: profiles.0.join("accounts.json"),
            root: profiles.0.clone(),
            global: global.0.clone(),
            cli: None,
            cli_broken: false,
            state: json!({"accounts":[],"settings":{"enabled":false,"threshold":1}}),
            login: None,
            proxy: json!({}),
            desktop: json!({}),
            cleaned_orphans: true,
        };
        broker.add(auth.clone(), "").unwrap();
        broker.reconcile().unwrap();
        assert!(broker.state["notice"].is_null());
        assert_eq!(broker.state["activeId"], json!(id));
        let mut refreshed = auth.clone();
        refreshed["tokens"]["access_token"] = json!("rotated-access");
        storage::write(&global.0.join("auth.json"), &refreshed).unwrap();
        broker.reconcile().unwrap();
        assert!(broker.state["notice"].is_null());
        assert_eq!(broker.state["activeId"], json!(id));
        assert_eq!(read_vault(&broker.home(&id).unwrap()).unwrap(), Some(refreshed));
        let other = synthetic_auth("other");
        storage::write(&global.0.join("auth.json"), &other).unwrap();
        broker.reconcile().unwrap();
        assert_eq!(broker.state["notice"], json!("externalChanged"));
        assert_eq!(broker.state["activeId"], Value::Null);
    }
    #[test]
    fn targeted_login_recovers_only_the_selected_profile() {
        let global = Sandbox::new();
        let profiles = Sandbox::new();
        let expired = synthetic_auth("current");
        storage::write(&global.0.join("auth.json"), &expired).unwrap();
        let mut broker = Broker {
            path: profiles.0.join("accounts.json"),
            root: profiles.0.clone(),
            global: global.0.clone(),
            cli: None,
            cli_broken: false,
            state: json!({"accounts":[]}),
            login: None,
            proxy: json!({}),
            desktop: json!({}),
            cleaned_orphans: true,
        };
        let id = broker.add(expired.clone(), "Primary").unwrap();
        broker.reconcile().unwrap();
        let home = broker.home(&id).unwrap();
        broker.state["accounts"][0]["errorCode"] = json!("loginRequired");

        let wrong = synthetic_auth("other");
        assert_eq!(
            broker.save_login(wrong, "", Some(&id)),
            Err(err("reauthMismatch"))
        );
        assert_eq!(broker.state["accounts"].as_array().unwrap().len(), 1);
        assert_eq!(read_vault(&home).unwrap().as_ref(), Some(&expired));

        let mut recovered = expired.clone();
        recovered["tokens"]["access_token"] = json!("new-access");
        broker.save_login(recovered.clone(), "", Some(&id)).unwrap();
        assert_eq!(broker.state["accounts"][0]["name"], "Primary");
        assert!(broker.state["accounts"][0]["errorCode"].is_null());
        assert_eq!(broker.snapshot()["accounts"][0]["recoveredLogin"], true);
        assert_eq!(read_vault(&home).unwrap(), Some(recovered));
        assert_eq!(read_global(&global.0).unwrap(), expired);
        delete_vault(&home).unwrap();
    }
    #[test]
    fn version_floor_accepts_newer_cli_and_rejects_older() {
        assert_eq!(parse_cli_version("codex-cli 0.147.9"), Some((0, 147, 9)));
        assert!(parse_cli_version("codex-cli 0.147.9").unwrap() < min_version());
        for output in ["codex-cli 0.148.0", "codex-cli 0.149.1", "codex-cli 1.0.0"] {
            assert!(parse_cli_version(output).unwrap() >= min_version());
        }
        for output in ["codex 0.148.0", "codex-cli 0.148", "codex-cli abc", ""] {
            assert_eq!(parse_cli_version(output), None);
        }
    }
    #[test]
    fn webview_projection_excludes_credentials_and_auth_fingerprint() {
        let root = Sandbox::new();
        let broker = Broker {
            path: root.0.join("accounts.json"),
            root: root.0.clone(),
            global: root.0.clone(),
            cli: None,
            cli_broken: false,
            state: json!({"accounts":[{"id":"account-test","name":"Test","email":"test@example.invalid","tokens":{"access_token":"synthetic-secret"},"windows":[]}],"settings":{"enabled":false,"threshold":10},"fingerprint":"synthetic-fingerprint","tokens":"synthetic-secret"}),
            login: None,
            proxy: json!({}),
            desktop: json!({"running":false}),
            cleaned_orphans: true,
        };
        let projection = broker.snapshot().to_string();
        assert!(!projection.contains("synthetic-secret"));
        assert!(!projection.contains("synthetic-fingerprint"));
        assert!(!projection.contains("tokens"));
    }
    #[test]
    fn batch_quota_accepts_a_newer_cli_and_rejects_an_older_one() {
        let profiles = Sandbox::new();
        let mut broker = Broker {
            path: profiles.0.join("accounts.json"),
            root: profiles.0.clone(),
            global: profiles.0.clone(),
            cli: None,
            cli_broken: false,
            state: json!({"accounts":[]}),
            login: None,
            proxy: json!({}),
            desktop: json!({}),
            cleaned_orphans: true,
        };
        assert!(!broker.batch_ready());
        broker.cli_broken = true;
        assert!(!broker.snapshot()["cliReady"].as_bool().unwrap());
        assert!(broker.snapshot()["cliBroken"].as_bool().unwrap());
        for (version, expected) in [
            ((0, 148, 0), true),
            ((0, 173, 0), true),
            ((0, 147, 9), false),
        ] {
            broker.cli = Some(Cli {
                path: PathBuf::from("codex.exe"),
                version,
            });
            broker.cli_broken = false;
            assert_eq!(broker.batch_ready(), expected, "{version:?}");
            assert!(!broker.snapshot()["cliBroken"].as_bool().unwrap());
        }
    }
    #[test]
    fn a_present_but_unrunnable_cli_is_reported_as_broken_not_missing() {
        let root = Sandbox::new();
        let missing = probe_candidates(vec![root.0.join("absent.exe")]);
        assert!(missing.cli.is_none());
        assert!(!missing.broken, "an absent binary is missing, not broken");
        let binary = root.0.join("codex.exe");
        fs::write(&binary, b"MZ").unwrap();
        let broken = probe_candidates(vec![binary]);
        assert!(broken.cli.is_none(), "a stub image must never count as a CLI");
        assert!(
            broken.broken,
            "a present but unrunnable CLI must be reported as broken"
        );
    }
    #[test]
    fn failed_refresh_records_error_at_and_recovery_clears_it() {
        let global = Sandbox::new();
        let profiles = Sandbox::new();
        let auth = synthetic_auth("stale");
        let mut broker = Broker {
            path: profiles.0.join("accounts.json"),
            root: profiles.0.clone(),
            global: global.0.clone(),
            cli: None,
            cli_broken: false,
            state: json!({"accounts":[]}),
            login: None,
            proxy: json!({}),
            desktop: json!({}),
            cleaned_orphans: true,
        };
        let id = broker.add(auth.clone(), "Stale").unwrap();
        let home = broker.home(&id).unwrap();
        delete_vault(&home).unwrap();
        assert_eq!(broker.refresh(&id), Err(err("loginRequired")));
        assert_eq!(broker.state["accounts"][0]["errorCode"], "loginRequired");
        assert!(broker.state["accounts"][0]["errorAt"].as_i64().is_some());
        assert!(broker.snapshot()["accounts"][0]["errorAt"].as_i64().is_some());

        broker.save_login(auth, "", Some(&id)).unwrap();
        assert!(broker.state["accounts"][0]["errorCode"].is_null());
        assert!(broker.state["accounts"][0]["errorAt"].is_null());
        delete_vault(&home).unwrap();
    }
    #[test]
    fn login_cleanup_removes_nested_login_dirs_and_preserves_profiles() {
        let root = Sandbox::new();
        let profile = root.0.join("account-1234567890abcdef12345678");
        let login_one = root.0.join("login-one");
        let login_two = root.0.join("login-two");
        fs::create_dir_all(profile.join("secrets")).unwrap();
        fs::write(profile.join("marker.txt"), b"keep").unwrap();
        fs::create_dir_all(login_one.join(".tmp/plugins")).unwrap();
        fs::write(login_one.join("logs_2.sqlite"), b"temp").unwrap();
        fs::create_dir_all(login_two.join("skills")).unwrap();

        cleanup_login_home(&root.0, &profile).unwrap();
        assert!(profile.join("marker.txt").is_file());

        cleanup_login_home(&root.0, &login_one).unwrap();
        assert!(!login_one.exists());

        cleanup_orphaned_login_homes(&root.0);
        assert!(!login_two.exists());
        assert!(profile.join("marker.txt").is_file());
    }
}
