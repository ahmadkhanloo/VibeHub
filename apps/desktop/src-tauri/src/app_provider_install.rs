//! Installing provider connections into an app's own config file.
//!
//! OpenCode and Codex read providers from a plain config file on every start, so a
//! connection written there keeps working with VibeHub closed. The user asks for
//! this explicitly from a connection card; the API key travels from the vault to
//! the app's config without crossing the webview.
//!
//! Only the reserved `vibehub-<connectionId>` entry is ever created or removed.
//! Edits are made on the parsed document (comments and formatting included) and
//! every write is preceded by a timestamped copy of the file, kept at most five.

use crate::domain::{self, Result};
use crate::storage;
use jsonc_parser::ParseOptions;
use jsonc_parser::cst::{CstInputValue, CstObject, CstRootNode};
use serde_json::{Map, Value, json};
use sha2::{Digest, Sha256};
use std::fs;
use std::path::{Path, PathBuf};
use toml_edit::{DocumentMut, InlineTable, Item, Table, Value as TomlValue, value};

const MAX_BACKUPS: usize = 5;

fn err(key: &str) -> String {
    format!("providerInstall:{key}")
}

type MergeFn = fn(&str, &str, &str, &str, &str, &str) -> Result<String>;
type RemoveFn = fn(&str, &str, Option<&str>) -> Result<String>;
type VerifyFn = fn(&str, &str, &str, &str) -> Result<()>;

struct Installer {
    app_id: &'static str,
    app_name: &'static str,
    config_path: fn() -> Result<PathBuf>,
    installed: fn(&str, &str) -> Result<bool>,
    merge: MergeFn,
    remove: RemoveFn,
    verify: VerifyFn,
}

const INSTALLERS: &[Installer] = &[
    Installer {
        app_id: "opencode",
        app_name: "OpenCode",
        config_path: opencode_config_path,
        installed: opencode_installed,
        merge: opencode_merge,
        remove: opencode_remove,
        verify: opencode_verify,
    },
    Installer {
        app_id: "chatgpt",
        app_name: "Codex",
        config_path: codex_config_path,
        installed: codex_installed,
        merge: codex_merge,
        remove: codex_remove,
        verify: codex_verify,
    },
];

fn installer(app_id: &str) -> Result<&'static Installer> {
    INSTALLERS
        .iter()
        .find(|entry| entry.app_id == app_id)
        .ok_or_else(|| err("unsupportedApp"))
}

fn provider_entry_id(connection_id: &str) -> String {
    format!("vibehub-{connection_id}")
}

fn fields(connection: &Value) -> Result<(String, String, String, String)> {
    domain::validate_provider_connection(connection).map_err(|_| err("connectionInvalid"))?;
    let id = domain::field(connection, "id")
        .map_err(|_| err("connectionInvalid"))?
        .to_string();
    let name = domain::field(connection, "name")
        .map_err(|_| err("connectionInvalid"))?
        .trim()
        .to_string();
    let base_url = domain::field(connection, "baseUrl")
        .map_err(|_| err("connectionInvalid"))?
        .to_string();
    let model = domain::field(connection, "modelId")
        .map_err(|_| err("connectionInvalid"))?
        .trim()
        .to_string();
    if model.is_empty() {
        return Err(err("modelRequired"));
    }
    domain::validate_connection_model(&model).map_err(|_| err("modelInvalid"))?;
    domain::safe_url(&base_url).map_err(|_| err("connectionInvalid"))?;
    Ok((id, name, base_url, model))
}

// ---------------------------------------------------------------- paths

fn opencode_config_dir() -> Result<PathBuf> {
    let base = std::env::var_os("XDG_CONFIG_HOME")
        .map(PathBuf::from)
        .or_else(|| {
            std::env::var_os("USERPROFILE").map(|home| PathBuf::from(home).join(".config"))
        })
        .ok_or_else(|| err("storage"))?;
    Ok(base.join("opencode"))
}

fn opencode_config_path() -> Result<PathBuf> {
    let dir = opencode_config_dir()?;
    let jsonc = dir.join("opencode.jsonc");
    if jsonc.exists() {
        return Ok(jsonc);
    }
    let json = dir.join("opencode.json");
    if json.exists() {
        return Ok(json);
    }
    Ok(jsonc)
}

fn codex_config_path() -> Result<PathBuf> {
    let home = std::env::var_os("CODEX_HOME")
        .map(PathBuf::from)
        .or_else(|| {
            std::env::var_os("USERPROFILE").map(|home| PathBuf::from(home).join(".codex"))
        })
        .ok_or_else(|| err("storage"))?;
    Ok(home.join("config.toml"))
}

// ---------------------------------------------------------------- file IO

fn read_text(path: &Path) -> Result<Option<String>> {
    match fs::read_to_string(path) {
        Ok(text) => Ok(Some(text)),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(_) => Err(err("storage")),
    }
}

/// Copies the config next to itself before every write and keeps the newest copies.
fn backup(path: &Path) -> Result<()> {
    if !path.exists() {
        return Ok(());
    }
    let name = path
        .file_name()
        .and_then(|name| name.to_str())
        .ok_or_else(|| err("storage"))?;
    let stamp = chrono::Utc::now().format("%Y%m%d-%H%M%S-%3f");
    let copy = path.with_file_name(format!("{name}.vibehub.bak-{stamp}"));
    fs::copy(path, &copy).map_err(|_| err("storage"))?;
    prune_backups(path)?;
    Ok(())
}

fn prune_backups(path: &Path) -> Result<()> {
    let name = path
        .file_name()
        .and_then(|name| name.to_str())
        .ok_or_else(|| err("storage"))?;
    let prefix = format!("{name}.vibehub.bak-");
    let dir = path.parent().ok_or_else(|| err("storage"))?;
    let mut copies: Vec<PathBuf> = fs::read_dir(dir)
        .map_err(|_| err("storage"))?
        .filter_map(|entry| entry.ok().map(|entry| entry.path()))
        .filter(|file| {
            file.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| name.starts_with(&prefix))
        })
        .collect();
    copies.sort();
    for stale in copies
        .iter()
        .take(copies.len().saturating_sub(MAX_BACKUPS))
    {
        let _ = fs::remove_file(stale);
    }
    Ok(())
}

fn write_config(path: &Path, text: &str) -> Result<()> {
    backup(path)?;
    let dir = path.parent().ok_or_else(|| err("storage"))?;
    fs::create_dir_all(dir).map_err(|_| err("storage"))?;
    let name = path
        .file_name()
        .and_then(|name| name.to_str())
        .ok_or_else(|| err("storage"))?;
    crate::app_accounts::write_file_atomic(dir, name, text.as_bytes()).map_err(|_| err("storage"))
}

// ---------------------------------------------------------------- OpenCode

/// Writes the provider entry for the current (`providers`) or legacy (`provider`)
/// OpenCode format, touching nothing but that one property.
fn opencode_merge(
    text: &str,
    provider_id: &str,
    name: &str,
    base_url: &str,
    key: &str,
    model: &str,
) -> Result<String> {
    if text.trim().is_empty() {
        return opencode_fresh(provider_id, name, base_url, key, model);
    }
    let root =
        CstRootNode::parse(text, &ParseOptions::default()).map_err(|_| err("configInvalid"))?;
    let root_obj = root
        .object_value_or_create()
        .ok_or_else(|| err("configInvalid"))?;
    let map_name = if root_obj.get("providers").is_some() || root_obj.get("provider").is_none() {
        "providers"
    } else {
        "provider"
    };
    let map = root_obj
        .object_value_or_create(map_name)
        .ok_or_else(|| err("configInvalid"))?;
    let entry = opencode_entry(name, base_url, key, model, map_name == "provider");
    match map.get(provider_id) {
        Some(existing) => existing.set_value(entry),
        None => {
            map.append(provider_id, entry);
        }
    }
    Ok(root.to_string())
}

fn opencode_entry(
    name: &str,
    base_url: &str,
    key: &str,
    model: &str,
    legacy: bool,
) -> CstInputValue {
    let settings = CstInputValue::Object(vec![
        (
            "baseURL".to_string(),
            CstInputValue::String(base_url.to_string()),
        ),
        ("apiKey".to_string(), CstInputValue::String(key.to_string())),
    ]);
    let model_entry = if legacy {
        CstInputValue::Object(vec![(
            "name".to_string(),
            CstInputValue::String(model.to_string()),
        )])
    } else {
        CstInputValue::Object(vec![])
    };
    let models = CstInputValue::Object(vec![(model.to_string(), model_entry)]);
    if legacy {
        CstInputValue::Object(vec![
            (
                "npm".to_string(),
                CstInputValue::String("@ai-sdk/openai-compatible".to_string()),
            ),
            ("options".to_string(), settings),
            ("models".to_string(), models),
        ])
    } else {
        CstInputValue::Object(vec![
            ("name".to_string(), CstInputValue::String(name.to_string())),
            (
                "package".to_string(),
                CstInputValue::String("@opencode/ai/providers/openai-compatible".to_string()),
            ),
            ("settings".to_string(), settings),
            ("models".to_string(), models),
        ])
    }
}

/// Extend our provider's model map without removing existing model metadata or
/// unrelated settings. New providers use the same schema as single-model installs.
fn opencode_merge_models(text: &str, provider_id: &str, name: &str, base_url: &str, key: &str, models: &[String]) -> Result<String> {
    let first = models.first().ok_or_else(|| err("modelRequired"))?;
    let source = if text.trim().is_empty() { opencode_fresh(provider_id, name, base_url, key, first)? } else { text.to_owned() };
    let root = CstRootNode::parse(&source, &ParseOptions::default()).map_err(|_| err("configInvalid"))?;
    let obj = root.object_value().ok_or_else(|| err("configInvalid"))?;
    let map_name = if obj.get("providers").is_some() || obj.get("provider").is_none() { "providers" } else { "provider" };
    let map = obj.object_value_or_create(map_name).ok_or_else(|| err("configInvalid"))?;
    let legacy = map_name == "provider";
    if map.get(provider_id).is_none() {
        map.append(provider_id, opencode_entry(name, base_url, key, first, legacy));
    }
    let provider = map.object_value(provider_id).ok_or_else(|| err("configInvalid"))?;
    let set = |object: &CstObject, field: &str, value: &str| {
        if let Some(property) = object.get(field) { property.set_value(value.into()); }
        else { object.append(field, CstInputValue::String(value.to_owned())); }
    };
    set(&provider, "name", name);
    set(&provider, if legacy { "npm" } else { "package" }, if legacy { "@ai-sdk/openai-compatible" } else { "@opencode/ai/providers/openai-compatible" });
    let settings = provider.object_value_or_create(if legacy { "options" } else { "settings" }).ok_or_else(|| err("configInvalid"))?;
    set(&settings, "baseURL", base_url);
    set(&settings, "apiKey", key);
    let map = provider.object_value_or_create("models").ok_or_else(|| err("configInvalid"))?;
    for model in models {
        if map.get(model).is_none() {
            let value = if legacy { CstInputValue::Object(vec![("name".to_owned(), CstInputValue::String(model.clone()))]) } else { CstInputValue::Object(vec![]) };
            map.append(model, value);
        }
    }
    Ok(root.to_string())
}

fn opencode_fresh(
    provider_id: &str,
    name: &str,
    base_url: &str,
    key: &str,
    model: &str,
) -> Result<String> {
    let mut models = Map::new();
    models.insert(model.to_string(), json!({}));
    let mut providers = Map::new();
    providers.insert(
        provider_id.to_string(),
        json!({
            "name": name,
            "package": "@opencode/ai/providers/openai-compatible",
            "settings": { "baseURL": base_url, "apiKey": key },
            "models": models,
        }),
    );
    let mut root = Map::new();
    root.insert("providers".to_string(), Value::Object(providers));
    let mut text =
        serde_json::to_string_pretty(&Value::Object(root)).map_err(|_| err("configInvalid"))?;
    text.push('\n');
    Ok(text)
}

fn opencode_remove(text: &str, provider_id: &str, _model: Option<&str>) -> Result<String> {
    let root =
        CstRootNode::parse(text, &ParseOptions::default()).map_err(|_| err("configInvalid"))?;
    let root_obj = opencode_root(&root)?;
    let mut removed = false;
    for map_name in ["providers", "provider"] {
        if let Some(map) = opencode_map(&root_obj, map_name)? {
            if let Some(prop) = map.get(provider_id) {
                prop.remove();
                removed = true;
            }
        }
    }
    if !removed {
        return Err(err("notInstalled"));
    }
    Ok(root.to_string())
}

fn opencode_installed(text: &str, provider_id: &str) -> Result<bool> {
    let root =
        CstRootNode::parse(text, &ParseOptions::default()).map_err(|_| err("configInvalid"))?;
    let root_obj = opencode_root(&root)?;
    for map_name in ["providers", "provider"] {
        if let Some(map) = opencode_map(&root_obj, map_name)? {
            if map.get(provider_id).is_some() {
                return Ok(true);
            }
        }
    }
    Ok(false)
}

fn opencode_model_ids(text: &str, provider_id: &str) -> Result<Vec<String>> {
    let root = CstRootNode::parse(text, &ParseOptions::default()).map_err(|_| err("configInvalid"))?;
    let root_obj = opencode_root(&root)?;
    let mut ids = Vec::new();
    for map_name in ["providers", "provider"] {
        if let Some(map) = opencode_map(&root_obj, map_name)? {
            if let Some(entry) = map.object_value(provider_id) {
                if let Some(models) = entry.get("models") {
                    let value = models.to_serde_value().ok_or_else(|| err("configInvalid"))?;
                    let models = value.as_object().ok_or_else(|| err("configInvalid"))?;
                    ids.extend(models.keys().cloned());
                }
            } else if map.get(provider_id).is_some() {
                return Err(err("configInvalid"));
            }
        }
    }
    ids.sort();
    ids.dedup();
    Ok(ids)
}

fn opencode_remove_model(text: &str, provider_id: &str, model: &str) -> Result<String> {
    let root = CstRootNode::parse(text, &ParseOptions::default()).map_err(|_| err("configInvalid"))?;
    let root_obj = opencode_root(&root)?;
    let mut removed = false;
    for map_name in ["providers", "provider"] {
        if let Some(map) = opencode_map(&root_obj, map_name)? {
            if let Some(entry) = map.object_value(provider_id) {
                if let Some(models) = entry.object_value("models") {
                    if let Some(property) = models.get(model) { property.remove(); removed = true; }
                } else if entry.get("models").is_some() { return Err(err("configInvalid")); }
            } else if map.get(provider_id).is_some() { return Err(err("configInvalid")); }
        }
    }
    if !removed { return Err(err("notInstalled")); }
    Ok(root.to_string())
}

/// The named map, or `configInvalid` when the key exists but holds a non-object.
fn opencode_map(root_obj: &CstObject, map_name: &str) -> Result<Option<CstObject>> {
    match root_obj.object_value(map_name) {
        Some(map) => Ok(Some(map)),
        None if root_obj.get(map_name).is_some() => Err(err("configInvalid")),
        None => Ok(None),
    }
}

fn opencode_root(root: &CstRootNode) -> Result<CstObject> {
    match (root.value(), root.object_value()) {
        (None, _) => Err(err("configInvalid")),
        (Some(_), Some(object)) => Ok(object),
        (Some(_), None) => Err(err("configInvalid")),
    }
}

fn opencode_verify(text: &str, provider_id: &str, base_url: &str, key: &str) -> Result<()> {
    let entry = opencode_entry_value(text, provider_id)?;
    let settings = entry
        .get("settings")
        .or_else(|| entry.get("options"))
        .and_then(Value::as_object)
        .ok_or_else(|| err("verifyFailed"))?;
    if settings.get("baseURL").and_then(Value::as_str) != Some(base_url)
        || settings.get("apiKey").and_then(Value::as_str) != Some(key)
    {
        return Err(err("verifyFailed"));
    }
    Ok(())
}

fn opencode_entry_value(text: &str, provider_id: &str) -> Result<Value> {
    let root =
        CstRootNode::parse(text, &ParseOptions::default()).map_err(|_| err("verifyFailed"))?;
    let root_obj = opencode_root(&root).map_err(|_| err("verifyFailed"))?;
    ["providers", "provider"]
        .into_iter()
        .find_map(|map_name| {
            root_obj
                .object_value(map_name)
                .and_then(|map| map.get(provider_id))
                .and_then(|prop| prop.to_serde_value())
        })
        .ok_or_else(|| err("verifyFailed"))
}

// ---------------------------------------------------------------- Codex

/// Writes `[model_providers."vibehub-…"]` with a literal bearer token, and points
/// `model`/`model_provider` at it only while no other provider is configured.
fn codex_merge(
    text: &str,
    provider_id: &str,
    name: &str,
    base_url: &str,
    key: &str,
    model: &str,
) -> Result<String> {
    let mut doc: DocumentMut = text.parse().map_err(|_| err("configInvalid"))?;
    match doc.get_mut("model_providers") {
        None => {
            let mut providers = Table::new();
            providers[provider_id] = Item::Table(codex_entry_table(name, base_url, key));
            doc["model_providers"] = Item::Table(providers);
        }
        Some(Item::Table(providers)) => {
            providers[provider_id] = Item::Table(codex_entry_table(name, base_url, key));
        }
        Some(Item::Value(TomlValue::InlineTable(providers))) => {
            let mut entry = InlineTable::new();
            entry.insert("name", name.into());
            entry.insert("base_url", base_url.into());
            entry.insert("experimental_bearer_token", key.into());
            providers.insert(provider_id, TomlValue::InlineTable(entry));
        }
        Some(_) => return Err(err("configInvalid")),
    }
    let ours = doc
        .get("model_provider")
        .is_none_or(|item| item.as_str() == Some(provider_id));
    if ours {
        doc["model_provider"] = value(provider_id);
        doc["model"] = value(model);
    }
    Ok(doc.to_string())
}

fn codex_entry_table(name: &str, base_url: &str, key: &str) -> Table {
    let mut entry = Table::new();
    entry["name"] = value(name);
    entry["base_url"] = value(base_url);
    entry["experimental_bearer_token"] = value(key);
    entry
}

fn codex_profile_id(provider_id: &str, model: &str) -> String {
    let hash = format!("{:x}", Sha256::digest(model.as_bytes()));
    format!("{provider_id}-{}", &hash[..16])
}

fn codex_models(text: &str, provider_id: &str) -> Result<Vec<String>> {
    let doc: DocumentMut = text.parse().map_err(|_| err("configInvalid"))?;
    let mut models = Vec::new();
    if let Some(profiles) = doc.get("profiles").and_then(Item::as_table_like) {
        for (name, entry) in profiles.iter() {
            if name.starts_with(&format!("{provider_id}-")) {
                if let Some(profile) = entry.as_table_like() {
                    if profile.get("model_provider").and_then(Item::as_str) == Some(provider_id) {
                        if let Some(model) = profile.get("model").and_then(Item::as_str) { if name == codex_profile_id(provider_id, model) { models.push(model.to_owned()); } }
                    }
                }
            }
        }
    }
    models.sort(); models.dedup(); Ok(models)
}

fn codex_add_profiles(text: &str, provider_id: &str, models: &[String]) -> Result<String> {
    let mut doc: DocumentMut = text.parse().map_err(|_| err("configInvalid"))?;
    if doc.get("profiles").is_none() { doc["profiles"] = Item::Table(Table::new()); }
    let profiles = doc.get_mut("profiles").and_then(Item::as_table_mut).ok_or_else(|| err("configInvalid"))?;
    for model in models {
        let id = codex_profile_id(provider_id, model);
        if let Some(existing) = profiles.get(&id) {
            let profile = existing.as_table_like().ok_or_else(|| err("configInvalid"))?;
            if profile.get("model").and_then(Item::as_str) != Some(model) || profile.get("model_provider").and_then(Item::as_str) != Some(provider_id) { return Err(err("configInvalid")); }
        } else {
            let mut profile = Table::new();
            profile["model_provider"] = value(provider_id);
            profile["model"] = value(model);
            profiles[&id] = Item::Table(profile);
        }
    }
    Ok(doc.to_string())
}

fn codex_remove_profile(text: &str, provider_id: &str, model: &str) -> Result<String> {
    let mut doc: DocumentMut = text.parse().map_err(|_| err("configInvalid"))?;
    let id = codex_profile_id(provider_id, model);
    let profiles = doc.get_mut("profiles").and_then(Item::as_table_mut).ok_or_else(|| err("notInstalled"))?;
    let profile = profiles.get(&id).and_then(Item::as_table_like).ok_or_else(|| err("notInstalled"))?;
    if profile.get("model").and_then(Item::as_str) != Some(model) || profile.get("model_provider").and_then(Item::as_str) != Some(provider_id) { return Err(err("configInvalid")); }
    profiles.remove(&id);
    if doc.get("model_provider").and_then(Item::as_str) == Some(provider_id) && doc.get("model").and_then(Item::as_str) == Some(model) { codex_clear_key(&mut doc, "model"); }
    Ok(doc.to_string())
}

fn codex_remove(text: &str, provider_id: &str, model: Option<&str>) -> Result<String> {
    let managed_models = codex_models(text, provider_id)?;
    let mut doc: DocumentMut = text.parse().map_err(|_| err("configInvalid"))?;
    if !codex_has(&doc, provider_id) {
        return Err(err("notInstalled"));
    }
    if let Some(profiles) = doc.get_mut("profiles").and_then(Item::as_table_mut) {
        let ids: Vec<String> = profiles.iter().filter_map(|(id, item)| {
            let p = item.as_table_like()?;
            let model = p.get("model").and_then(Item::as_str)?;
            (id == codex_profile_id(provider_id, model) && p.get("model_provider").and_then(Item::as_str) == Some(provider_id)).then(|| id.to_owned())
        }).collect();
        for id in ids { profiles.remove(&id); }
    }
    let emptied = match doc.get_mut("model_providers") {
        Some(Item::Table(providers)) => {
            providers.remove(provider_id);
            providers.is_empty()
        }
        Some(Item::Value(TomlValue::InlineTable(providers))) => {
            providers.remove(provider_id);
            providers.is_empty()
        }
        _ => return Err(err("configInvalid")),
    };
    // An empty map is a leftover of our install; drop it so removal restores the file.
    if emptied {
        doc.remove("model_providers");
    }
    // The selection is ours to clear only while it points at our entry.
    if doc
        .get("model_provider")
        .and_then(Item::as_str)
        == Some(provider_id)
    {
        codex_clear_key(&mut doc, "model_provider");
        let current_model = doc.get("model").and_then(Item::as_str);
        if current_model.is_some_and(|current| model == Some(current) || managed_models.iter().any(|id| id == current)) {
            codex_clear_key(&mut doc, "model");
        }
    }
    Ok(doc.to_string())
}

/// Removes a top-level key, keeping the comment lines that led it as free lines at the end.
fn codex_clear_key(doc: &mut DocumentMut, name: &str) {
    let comments: String = doc
        .as_table()
        .key(name)
        .and_then(|key| key.leaf_decor().prefix())
        .and_then(|prefix| prefix.as_str())
        .map(str::to_string)
        .unwrap_or_default()
        .lines()
        .filter(|line| line.trim_start().starts_with('#'))
        .map(|line| format!("{line}\n"))
        .collect();
    doc.remove(name);
    if !comments.is_empty() {
        let trailing = format!("{}{}", doc.trailing().as_str().unwrap_or(""), comments);
        doc.set_trailing(trailing);
    }
}

fn codex_installed(text: &str, provider_id: &str) -> Result<bool> {
    let doc: DocumentMut = text.parse().map_err(|_| err("configInvalid"))?;
    Ok(codex_has(&doc, provider_id))
}

fn codex_has(doc: &DocumentMut, provider_id: &str) -> bool {
    match doc.get("model_providers") {
        Some(Item::Table(providers)) => providers.get(provider_id).is_some(),
        Some(Item::Value(TomlValue::InlineTable(providers))) => {
            providers.get(provider_id).is_some()
        }
        _ => false,
    }
}

fn codex_verify(text: &str, provider_id: &str, base_url: &str, key: &str) -> Result<()> {
    let doc: DocumentMut = text.parse().map_err(|_| err("verifyFailed"))?;
    let (written_base, written_key) =
        codex_entry_fields(&doc, provider_id).ok_or_else(|| err("verifyFailed"))?;
    if written_base != base_url || written_key != key {
        return Err(err("verifyFailed"));
    }
    Ok(())
}

fn codex_entry_fields(doc: &DocumentMut, provider_id: &str) -> Option<(String, String)> {
    let entry = match doc.get("model_providers")? {
        Item::Table(providers) => match providers.get(provider_id)? {
            Item::Table(entry) => {
                return Some((
                    entry.get("base_url")?.as_str()?.to_string(),
                    entry.get("experimental_bearer_token")?.as_str()?.to_string(),
                ));
            }
            Item::Value(TomlValue::InlineTable(entry)) => entry,
            _ => return None,
        },
        Item::Value(TomlValue::InlineTable(providers)) => {
            providers.get(provider_id)?.as_inline_table()?
        }
        _ => return None,
    };
    Some((
        entry.get("base_url")?.as_str()?.to_string(),
        entry.get("experimental_bearer_token")?.as_str()?.to_string(),
    ))
}

// ---------------------------------------------------------------- commands

pub fn installs_for(connection: &Value, app_id: Option<&str>) -> Result<Value> {
    domain::validate_provider_connection(connection).map_err(|_| err("connectionInvalid"))?;
    let id = domain::field(connection, "id").map_err(|_| err("connectionInvalid"))?;
    if let Some(app_id) = app_id { installer(app_id)?; }
    let provider_id = provider_entry_id(&id);
    let mut targets = Vec::new();
    for installer in INSTALLERS.iter().filter(|entry| app_id.is_none_or(|id| id == entry.app_id)) {
        let path = (installer.config_path)()?;
        let text = read_text(&path)?;
        let installed = match text.as_deref() {
            Some(text) => (installer.installed)(text, &provider_id)?,
            None => false,
        };
        let models = if installer.app_id == "opencode" && installed {
            opencode_model_ids(text.as_deref().unwrap_or_default(), &provider_id)?
        } else if installer.app_id == "chatgpt" && installed {
            codex_models(text.as_deref().unwrap_or_default(), &provider_id)?
        } else { Vec::new() };
        targets.push(json!({
            "appId": installer.app_id,
            "appName": installer.app_name,
            "installed": installed,
            "configPath": path.to_string_lossy(),
            "providerId": provider_id,
            "models": models,
        }));
    }
    Ok(json!({ "targets": targets }))
}

pub fn remove_model(app_id: &str, connection_id: &str, model: &str) -> Result<()> {
    if !domain::identifier(connection_id) { return Err(err("connectionInvalid")); }
    domain::validate_connection_model(model).map_err(|_| err("modelInvalid"))?;
    let provider_id = provider_entry_id(connection_id);
    let path = (installer(app_id)?.config_path)()?;
    let previous = read_text(&path)?.ok_or_else(|| err("notInstalled"))?;
    let updated = match app_id { "opencode" => opencode_remove_model(&previous, &provider_id, model)?, "chatgpt" => codex_remove_profile(&previous, &provider_id, model)?, _ => return Err(err("unsupportedApp")) };
    write_config(&path, &updated)?;
    let written = read_text(&path)?.ok_or_else(|| err("verifyFailed"))?;
    let remaining = if app_id == "opencode" { opencode_model_ids(&written, &provider_id)? } else { codex_models(&written, &provider_id)? };
    if remaining.iter().any(|id| id == model) { return Err(err("verifyFailed")); }
    Ok(())
}

pub fn select_codex_model(connection_id: &str, model: &str) -> Result<()> {
    if !domain::identifier(connection_id) { return Err(err("connectionInvalid")); }
    domain::validate_connection_model(model).map_err(|_| err("modelInvalid"))?;
    let provider_id = provider_entry_id(connection_id);
    let path = codex_config_path()?;
    let previous = read_text(&path)?.ok_or_else(|| err("notInstalled"))?;
    if !codex_models(&previous, &provider_id)?.iter().any(|id| id == model) { return Err(err("notInstalled")); }
    let mut doc: DocumentMut = previous.parse().map_err(|_| err("configInvalid"))?;
    if !codex_has(&doc, &provider_id) { return Err(err("notInstalled")); }
    doc["model_provider"] = value(&provider_id);
    doc["model"] = value(model);
    write_config(&path, &doc.to_string())?;
    let written: DocumentMut = read_text(&path)?.ok_or_else(|| err("verifyFailed"))?.parse().map_err(|_| err("verifyFailed"))?;
    if written.get("model_provider").and_then(Item::as_str) != Some(provider_id.as_str()) || written.get("model").and_then(Item::as_str) != Some(model) { return Err(err("verifyFailed")); }
    Ok(())
}

pub fn install(app_id: &str, connection: &Value, key: &str, models: Option<&[String]>) -> Result<Value> {
    let mut connection = connection.clone();
    if let Some(models) = models {
        if !matches!(app_id, "opencode" | "chatgpt") || models.is_empty() || models.len() > 3000 { return Err(err("modelInvalid")); }
        for model in models { domain::validate_connection_model(model).map_err(|_| err("modelInvalid"))?; }
        if connection["modelId"].as_str().unwrap_or_default().trim().is_empty() { connection["modelId"] = json!(models[0]); }
    }
    let (id, name, base_url, model) = fields(&connection)?;
    if key.is_empty() {
        return Err(err("missingKey"));
    }
    storage::validate_vault_secret(key).map_err(|_| err("keyInvalid"))?;
    let installer = installer(app_id)?;
    let provider_id = provider_entry_id(&id);
    let path = (installer.config_path)()?;
    let previous = read_text(&path)?.unwrap_or_default();
    let updated = match models {
        Some(models) if app_id == "opencode" => opencode_merge_models(&previous, &provider_id, &name, &base_url, key, models)?,
        Some(models) => codex_add_profiles(&codex_merge(&previous, &provider_id, &name, &base_url, key, &model)?, &provider_id, models)?,
        None if app_id == "opencode" => opencode_merge_models(&previous, &provider_id, &name, &base_url, key, std::slice::from_ref(&model))?,
        None => (installer.merge)(&previous, &provider_id, &name, &base_url, key, &model)?,
    };
    write_config(&path, &updated)?;
    // Verify from disk: a partial write must never be reported as an install.
    let written = read_text(&path)?.ok_or_else(|| err("verifyFailed"))?;
    (installer.verify)(&written, &provider_id, &base_url, key)?;
    if let Some(models) = models.filter(|_| app_id == "opencode") {
        let entry = opencode_entry_value(&written, &provider_id)?;
        let written_models = entry.get("models").and_then(Value::as_object).ok_or_else(|| err("verifyFailed"))?;
        if models.iter().any(|id| !written_models.contains_key(id)) { return Err(err("verifyFailed")); }
    }
    if let Some(models) = models.filter(|_| app_id == "chatgpt") {
        let found = codex_models(&written, &provider_id)?;
        if models.iter().any(|id| !found.contains(id)) { return Err(err("verifyFailed")); }
    }
    installs_for(&connection, Some(app_id))
}

pub fn uninstall(app_id: &str, connection_id: &str, model: Option<&str>) -> Result<()> {
    if !domain::identifier(connection_id) {
        return Err(err("connectionInvalid"));
    }
    let installer = installer(app_id)?;
    let provider_id = provider_entry_id(connection_id);
    let path = (installer.config_path)()?;
    let previous = read_text(&path)?.ok_or_else(|| err("notInstalled"))?;
    let updated = (installer.remove)(&previous, &provider_id, model)?;
    write_config(&path, &updated)?;
    let written = read_text(&path)?.ok_or_else(|| err("verifyFailed"))?;
    if (installer.installed)(&written, &provider_id)? {
        return Err(err("verifyFailed"));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const COMMENTED: &str = "{\n  // keep me\n  \"$schema\": \"https://opencode.ai/config.json\",\n  \"theme\": \"dark\"\n}\n";

    #[test]
    fn codex_multiple_models_preserve_unrelated_profiles_and_remove_individually() {
        let source = "# keep\n[profiles.work]\nmodel = \"unrelated\"\n";
        let ids = vec!["one".to_string(), "vendor/two".to_string()];
        let merged = codex_merge(source, "vibehub-test", "Provider", "https://example.invalid/v1", "fixture-key", "one").unwrap();
        let added = codex_add_profiles(&merged, "vibehub-test", &ids).unwrap();
        assert_eq!(codex_models(&added, "vibehub-test").unwrap(), ids);
        let removed = codex_remove_profile(&added, "vibehub-test", "one").unwrap();
        assert_eq!(codex_models(&removed, "vibehub-test").unwrap(), vec!["vendor/two"]);
        assert!(removed.contains("# keep") && removed.contains("unrelated"));
        let cleared = codex_remove(&removed, "vibehub-test", None).unwrap();
        assert_eq!(codex_models(&cleared, "vibehub-test").unwrap(), Vec::<String>::new());
        assert!(cleared.contains("unrelated"));
    }

    #[test]
    fn isolated_files_add_and_remove_models_without_touching_codex() {
        const CHILD: &str = "VIBEHUB_ISOLATED_PROVIDER_TEST_CHILD";
        if std::env::var_os(CHILD).is_none() {
            let temp = std::env::temp_dir().join(format!("vibehub-provider-test-{}-{}", std::process::id(), chrono::Utc::now().timestamp_nanos_opt().unwrap()));
            fs::create_dir(&temp).unwrap();
            let status = std::process::Command::new(std::env::current_exe().unwrap())
                .args(["--exact", "app_provider_install::tests::isolated_files_add_and_remove_models_without_touching_codex", "--nocapture"])
                .env(CHILD, "1")
                .env("XDG_CONFIG_HOME", temp.join("xdg"))
                .env("CODEX_HOME", temp.join("codex"))
                .status().unwrap();
            fs::remove_dir_all(&temp).unwrap();
            assert!(status.success(), "isolated provider child test failed");
            return;
        }
        let open_path = opencode_config_path().unwrap();
        let codex_path = codex_config_path().unwrap();
        fs::create_dir_all(open_path.parent().unwrap()).unwrap();
        fs::create_dir_all(codex_path.parent().unwrap()).unwrap();
        let initial = "{\n // preserve this\n \"providers\": { \"other\": { \"models\": { \"existing\": {} } } }\n}\n";
        fs::write(&open_path, initial).unwrap();
        fs::write(&codex_path, "this is invalid TOML [").unwrap();
        let connection = json!({"id":"isolated", "name":"Example", "providerId":"custom", "baseUrl":"https://example.invalid/v1", "modelId":"", "hasKey":true});
        assert_eq!(installs_for(&connection, Some("opencode")).unwrap()["targets"][0]["installed"], false);
        let models = vec!["sample-a".to_string(), "sample-b".to_string()];
        let result = install("opencode", &connection, "fixture-key", Some(&models)).unwrap();
        assert_eq!(result["targets"][0]["models"], json!(["sample-a", "sample-b"]));
        assert_eq!(fs::read_to_string(&codex_path).unwrap(), "this is invalid TOML [");
        remove_model("opencode", "isolated", "sample-a").unwrap();
        let result = installs_for(&connection, Some("opencode")).unwrap();
        assert_eq!(result["targets"][0]["models"], json!(["sample-b"]));
        let text = fs::read_to_string(&open_path).unwrap();
        assert!(text.contains("// preserve this"));
        assert_eq!(opencode_model_ids(&text, "other").unwrap(), vec!["existing"]);
        uninstall("opencode", "isolated", None).unwrap();
        assert_eq!(installs_for(&connection, Some("opencode")).unwrap()["targets"][0]["installed"], false);
        assert_eq!(fs::read_to_string(&codex_path).unwrap(), "this is invalid TOML [");
        assert!(fs::read_dir(open_path.parent().unwrap()).unwrap().any(|entry| entry.unwrap().file_name().to_string_lossy().contains("vibehub.bak-")));
        fs::write(&codex_path, "# keep codex\n[profiles.work]\nmodel = \"unrelated\"\n").unwrap();
        let result = install("chatgpt", &connection, "fixture-key", Some(&models)).unwrap();
        assert_eq!(result["targets"][0]["models"], json!(["sample-a", "sample-b"]));
        select_codex_model("isolated", "sample-b").unwrap();
        let doc: DocumentMut = fs::read_to_string(&codex_path).unwrap().parse().unwrap();
        assert_eq!(doc["model"].as_str(), Some("sample-b"));
        remove_model("chatgpt", "isolated", "sample-a").unwrap();
        assert_eq!(installs_for(&connection, Some("chatgpt")).unwrap()["targets"][0]["models"], json!(["sample-b"]));
        uninstall("chatgpt", "isolated", None).unwrap();
        let final_text = fs::read_to_string(&codex_path).unwrap();
        assert!(final_text.contains("# keep codex") && final_text.contains("unrelated"));
    }

    #[test]
    fn removing_one_model_preserves_provider_other_models_and_comments() {
        let text = r#"{
          // keep this comment
          "providers": {
            "vibehub-a": { "settings": { "apiKey": "secret", "timeout": 9 }, "models": { "vendor/one": { "name": "One" }, "vendor/two": { "limit": 123 } } },
            "other": { "models": { "vendor/one": {} } }
          }
        }"#;
        assert_eq!(opencode_model_ids(text, "vibehub-a").unwrap(), vec!["vendor/one", "vendor/two"]);
        let updated = opencode_remove_model(text, "vibehub-a", "vendor/one").unwrap();
        assert!(updated.contains("// keep this comment"));
        assert_eq!(opencode_model_ids(&updated, "vibehub-a").unwrap(), vec!["vendor/two"]);
        let entry = opencode_entry_value(&updated, "vibehub-a").unwrap();
        assert_eq!(entry["settings"]["timeout"], 9);
        assert_eq!(entry["models"]["vendor/two"]["limit"], 123);
        assert_eq!(opencode_model_ids(&updated, "other").unwrap(), vec!["vendor/one"]);
        assert!(opencode_remove_model(&updated, "vibehub-a", "vendor/one").is_err());
    }

    #[test]
    fn opencode_multiple_models_preserve_existing_models_and_other_providers() {
        let original = r#"{
          // keep this comment
          "providers": {
            "other": { "name": "Other" },
            "vibehub-abc": { "name": "Old", "settings": { "baseURL": "https://old.example/v1", "apiKey": "old", "timeout": 300 }, "models": { "old/model": { "limit": { "context": 1234 } } } }
          }
        }"#;
        let ids = vec!["new/a".to_owned(), "new/b".to_owned(), "old/model".to_owned()];
        let output = opencode_merge_models(original, "vibehub-abc", "My provider", "https://api.example.com/v1", "key", &ids).unwrap();
        assert!(output.contains("// keep this comment"));
        let entry = opencode_entry_value(&output, "vibehub-abc").unwrap();
        assert_eq!(entry["name"], "My provider");
        assert_eq!(entry["settings"]["timeout"], 300);
        assert_eq!(entry["models"]["old/model"]["limit"]["context"], 1234);
        assert!(ids.iter().all(|id| entry["models"].get(id).is_some()));
        assert!(output.contains("\"other\""));
    }

    #[test]
    fn opencode_multiple_models_support_fresh_and_legacy_configs() {
        let ids = vec!["first".to_owned(), "vendor/second".to_owned()];
        for source in ["", "{\"provider\":{}}"] {
            let output = opencode_merge_models(source, "vibehub-abc", "Provider", "https://api.example.com/v1", "key", &ids).unwrap();
            let entry = opencode_entry_value(&output, "vibehub-abc").unwrap();
            assert!(ids.iter().all(|id| entry["models"].get(id).is_some()));
            opencode_verify(&output, "vibehub-abc", "https://api.example.com/v1", "key").unwrap();
        }
    }

    #[test]
    fn merge_adds_the_entry_and_keeps_everything_else() {
        let out = opencode_merge(
            COMMENTED,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        assert!(out.contains("// keep me"));
        assert!(out.contains("\"$schema\""));
        assert!(out.contains("\"theme\": \"dark\""));
        assert!(out.contains("\"vibehub-abc\""));
        assert!(out.contains("\"package\": \"@opencode/ai/providers/openai-compatible\""));
        assert!(out.contains("\"apiKey\": \"sk-123\""));
        assert!(out.contains("\"some/model\""));
    }

    #[test]
    fn merge_replaces_only_our_entry() {
        let first = opencode_merge(
            COMMENTED,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        let mut with_other = first.replace(
            "\"$schema\"",
            "\"other-provider\": { \"name\": \"foreign\" },\n  \"$schema\"",
        );
        with_other = opencode_merge(
            &with_other,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-456",
            "some/model",
        )
        .unwrap();
        assert!(with_other.contains("\"other-provider\": { \"name\": \"foreign\" }"));
        assert!(with_other.contains("\"apiKey\": \"sk-456\""));
        assert!(!with_other.contains("sk-123"));
    }

    #[test]
    fn remove_leaves_the_rest_of_the_file_alone() {
        let out = opencode_merge(
            COMMENTED,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        let removed = opencode_remove(&out, "vibehub-abc", None).unwrap();
        assert!(!removed.contains("vibehub-abc"));
        assert!(removed.contains("// keep me"));
        assert!(removed.contains("\"$schema\""));
        assert!(removed.contains("\"theme\": \"dark\""));
    }

    #[test]
    fn legacy_map_uses_the_legacy_entry_shape() {
        let legacy = "{\n  // old\n  \"provider\": {\n    \"existing\": { \"npm\": \"x\" }\n  }\n}\n";
        let out = opencode_merge(
            legacy,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        assert!(out.contains("\"npm\": \"@ai-sdk/openai-compatible\""));
        assert!(out.contains("\"options\""));
        assert!(out.contains("\"existing\": { \"npm\": \"x\" }"));
        assert!(out.contains("// old"));
    }

    #[test]
    fn fresh_file_gets_a_readable_config() {
        let out = opencode_merge(
            "",
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        assert!(opencode_installed(&out, "vibehub-abc").unwrap());
        assert!(out.contains("\"providers\""));
    }

    #[test]
    fn malformed_or_non_object_configs_are_rejected_untouched() {
        for bad in ["{ nope", "[1, 2]", "\"text\"", "{ \"providers\": 5 }"] {
            assert_eq!(
                opencode_merge(bad, "vibehub-abc", "n", "https://a.example/v1", "k", "m").unwrap_err(),
                err("configInvalid"),
                "{bad}"
            );
            assert_eq!(
                opencode_remove(bad, "vibehub-abc", None).unwrap_err(),
                err("configInvalid"),
                "{bad}"
            );
        }
    }

    #[test]
    fn missing_entry_reports_not_installed() {
        assert_eq!(
            opencode_remove(COMMENTED, "vibehub-abc", None).unwrap_err(),
            err("notInstalled")
        );
        assert!(!opencode_installed(COMMENTED, "vibehub-abc").unwrap());
    }

    #[test]
    fn verify_reads_back_the_written_values() {
        let out = opencode_merge(
            COMMENTED,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        opencode_verify(&out, "vibehub-abc", "https://api.example.com/v1", "sk-123").unwrap();
        assert!(opencode_verify(&out, "vibehub-abc", "https://other.example/v1", "sk-123").is_err());
        assert!(opencode_verify(&out, "vibehub-abc", "https://api.example.com/v1", "sk-999").is_err());
    }

    const TOML: &str = "# keep me too\nmodel = \"gpt-6.2-sol\"\n\n[profiles.quick]\nmodel = \"gpt-6.2-sol\"\n";

    #[test]
    fn codex_merge_writes_a_literal_token_and_keeps_comments() {
        let out = codex_merge(
            TOML,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        assert!(out.contains("# keep me too"));
        assert!(out.contains("[model_providers.vibehub-abc]"));
        assert!(out.contains("base_url = \"https://api.example.com/v1\""));
        assert!(out.contains("experimental_bearer_token = \"sk-123\""));
        assert!(out.contains("model_provider = \"vibehub-abc\""));
        assert!(out.contains("model = \"some/model\""));
        assert!(out.contains("[profiles.quick]"));
    }

    #[test]
    fn codex_merge_keeps_another_selected_provider() {
        let text = "model_provider = \"openai\"\nmodel = \"gpt-6.2-sol\"\n";
        let out = codex_merge(
            text,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        assert!(out.contains("model_provider = \"openai\""));
        assert!(out.contains("model = \"gpt-6.2-sol\""));
    }

    #[test]
    fn codex_remove_clears_the_selection_only_when_it_is_ours() {
        let ours = codex_merge(
            TOML,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        let removed = codex_remove(&ours, "vibehub-abc", Some("some/model")).unwrap();
        assert!(!removed.contains("vibehub-abc"));
        assert!(!removed.contains("model_provider"));
        assert!(removed.contains("# keep me too"));
        assert!(removed.contains("[profiles.quick]"));

        let theirs = codex_merge(
            "model_provider = \"openai\"\n",
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        let removed = codex_remove(&theirs, "vibehub-abc", None).unwrap();
        assert!(removed.contains("model_provider = \"openai\""));
        assert!(!removed.contains("vibehub-abc"));
    }

    #[test]
    fn codex_rejects_malformed_toml_and_reports_missing_entries() {
        assert_eq!(
            codex_merge("not toml [", "vibehub-abc", "n", "https://a.example/v1", "k", "m")
                .unwrap_err(),
            err("configInvalid")
        );
        assert_eq!(
            codex_remove(TOML, "vibehub-abc", None).unwrap_err(),
            err("notInstalled")
        );
    }

    #[test]
    fn codex_verify_reads_back_the_written_values() {
        let out = codex_merge(
            TOML,
            "vibehub-abc",
            "My key",
            "https://api.example.com/v1",
            "sk-123",
            "some/model",
        )
        .unwrap();
        codex_verify(&out, "vibehub-abc", "https://api.example.com/v1", "sk-123").unwrap();
        assert!(codex_verify(&out, "vibehub-abc", "https://api.example.com/v1", "sk-999").is_err());
    }
}
