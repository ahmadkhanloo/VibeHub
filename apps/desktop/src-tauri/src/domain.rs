use serde_json::Value;

pub type Result<T> = std::result::Result<T, String>;
pub const APP_IDS: [&str; 18] = [
    "zcode",
    "qoder",
    "deepseek-harness",
    "opencode",
    "mimocode",
    "freebuff",
    "freebuff-desktop",
    "copilot-cli",
    "antigravity-ide",
    "chatgpt",
    "claude-code",
    "claude-desktop",
    "minimax-code",
    "pi",
    "kirocrew",
    "kilo-desktop",
    "kiro-ide",
    "cursor",
];
pub const EDITOR_IDS: [&str; 8] = [
    "vscode",
    "vscode-insiders",
    "cursor",
    "windsurf",
    "zed",
    "trae",
    "kiro",
    "vscodium",
];

pub fn identifier(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 128
        && value
            .bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

pub fn field<'a>(v: &'a Value, key: &str) -> Result<&'a str> {
    v.get(key)
        .and_then(Value::as_str)
        .ok_or_else(|| format!("Missing string: {key}"))
}

pub fn validate_profile(v: &Value) -> Result<()> {
    if !identifier(field(v, "id")?) || field(v, "name")?.trim().is_empty() {
        return Err("Invalid profile identity".into());
    }
    for key in v.as_object().ok_or("Expected profile object")?.keys() {
        if ![
            "id",
            "name",
            "mode",
            "host",
            "port",
            "username",
            "hasPassword",
        ]
        .contains(&key.as_str())
        {
            return Err("Unknown profile field".into());
        }
    }
    if let Some(username) = v.get("username") {
        let username = username.as_str().ok_or("Proxy username must be text")?;
        if username.len() > 255 || username.chars().any(char::is_control) {
            return Err("Invalid proxy username".into());
        }
    }
    if v.get("hasPassword")
        .is_some_and(|value| !value.is_boolean())
    {
        return Err("hasPassword must be boolean".into());
    }
    match field(v, "mode")? {
        "direct" | "system" => (),
        "http" | "socks5" | "mixed" => {
            let host = field(v, "host")?;
            if host.is_empty()
                || host
                    .chars()
                    .any(|c| c.is_whitespace() || "/\\@?#".contains(c))
                || host.contains("://")
            {
                return Err("Invalid proxy host".into());
            }
            let port = v["port"].as_u64().ok_or("Invalid proxy port")?;
            if !(1..=65535).contains(&port) {
                return Err("Invalid proxy port".into());
            }
            let scheme = if v["mode"] == "socks5" {
                "socks5h"
            } else {
                "http"
            };
            reqwest::Url::parse(&format!("{scheme}://{host}:{port}"))
                .map_err(|_| "Invalid proxy address")?;
            if matches!(v["mode"].as_str(), Some("socks5" | "mixed"))
                && v["hasPassword"] == true
                && v["username"].as_str().unwrap_or("").is_empty()
            {
                return Err("SOCKS5 username is required when a password is stored".into());
            }
        }
        _ => return Err("Unknown proxy mode".into()),
    }
    Ok(())
}

pub fn validate_config(cfg: &Value, profiles: &[Value]) -> Result<()> {
    let required = cfg["requireProxy"]
        .as_bool()
        .ok_or("requireProxy must be boolean")?;
    let global = field(cfg, "globalProfileId")?;
    let per_app = cfg["perApp"]
        .as_object()
        .ok_or("perApp must be an object")?;
    for id in
        std::iter::once(global).chain(per_app.values().map(|v| v.as_str().unwrap_or("!invalid")))
    {
        if id == "inherit" {
            continue;
        }
        if id.is_empty() && !required {
            continue;
        }
        let profile = profiles
            .iter()
            .find(|p| p["id"] == id)
            .ok_or("Proxy profile does not exist")?;
        if required && !matches!(profile["mode"].as_str(), Some("http" | "socks5" | "mixed")) {
            return Err("Required proxy must use an explicit HTTP or SOCKS5 profile".into());
        }
    }
    if per_app.keys().any(|id| {
        id != "*" && !APP_IDS.contains(&id.as_str()) && !EDITOR_IDS.contains(&id.as_str())
    }) {
        return Err("Unknown app in proxy configuration".into());
    }
    Ok(())
}

pub fn safe_url(value: &str) -> Result<reqwest::Url> {
    let url = reqwest::Url::parse(value).map_err(|_| "Invalid URL")?;
    let local = matches!(url.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
    if !(url.scheme() == "https" || (local && url.scheme() == "http"))
        || !url.username().is_empty()
        || url.password().is_some()
        || url.fragment().is_some()
        || url.query().is_some()
    {
        return Err("Use HTTPS, or loopback HTTP, without credentials, query or fragment".into());
    }
    Ok(url)
}

pub fn validate_connection_model(model: &str) -> Result<()> {
    if model.trim().is_empty() {
        return Err("Choose a model for this connection first".into());
    }
    if model.len() > 256 || model.chars().any(char::is_control) {
        return Err("Invalid model identifier".into());
    }
    Ok(())
}

pub fn validate_provider_connection(connection: &Value) -> Result<()> {
    let allowed = ["id", "name", "providerId", "baseUrl", "modelId", "hasKey"];
    let object = connection.as_object().ok_or("Expected connection object")?;
    if object.keys().any(|key| !allowed.contains(&key.as_str())) {
        return Err("Unknown provider connection field".into());
    }
    let id = field(connection, "id")?;
    let name = field(connection, "name")?.trim();
    let provider = field(connection, "providerId")?;
    let model = field(connection, "modelId")?;
    if model.chars().any(char::is_control) { return Err("Invalid model identifier".into()); }
    let model = model.trim();
    if !identifier(id) || !identifier(provider) || name.is_empty() || name.len() > 120 {
        return Err("Invalid provider connection identity".into());
    }
    if !model.is_empty() {
        validate_connection_model(model)?;
    }
    safe_url(field(connection, "baseUrl")?)?;
    if connection
        .get("hasKey")
        .is_some_and(|value| !value.is_boolean())
    {
        return Err("hasKey must be boolean".into());
    }
    Ok(())
}

pub fn validate_index(index: &Value) -> Result<()> {
    if index["schemaVersion"] != 1 {
        return Err("Unsupported content schema".into());
    }
    let date = field(index, "generatedAt")?;
    if chrono::DateTime::parse_from_rfc3339(date).is_err()
        && chrono::NaiveDate::parse_from_str(date, "%Y-%m-%d").is_err()
    {
        return Err("Invalid content date".into());
    }
    if let Some(min) = index.get("minClientVersion") {
        let min = semver::Version::parse(min.as_str().ok_or("Invalid client version")?)
            .map_err(|_| "Invalid client version")?;
        let current = semver::Version::parse(env!("CARGO_PKG_VERSION"))
            .map_err(|_| "Invalid build version")?;
        if min > current {
            return Err("Content requires a newer client".into());
        }
    }
    for key in ["apps", "providers", "offers"] {
        let entries = index[key].as_array().ok_or("Missing content array")?;
        if entries.len() > 100 {
            return Err("Content index too large".into());
        }
        let mut seen = std::collections::HashSet::new();
        for id in entries {
            let id = id.as_str().ok_or("Invalid content identifier")?;
            if !identifier(id) || !seen.insert(id) {
                return Err("Unsafe or duplicate content identifier".into());
            }
        }
    }
    Ok(())
}

// Package names never come from remote content or arbitrary UI strings.
// Apps without an audited package mapping retain their official guide path.
pub fn install_spec(app: &str, method: &str, package: Option<&str>) -> Result<&'static str> {
    match (app, method, package) {
        ("terminal", "winget", None) => Ok("JanDeDobbeleer.OhMyPosh"),
        _ => Err(
            "No audited package mapping for this app. Use its official installation guide.".into(),
        ),
    }
}

pub fn claude_connection_endpoint<'a>(provider: &str, base: &'a str, auth: &'a str) -> Result<(&'a str, &'a str)> {
    let base = base.trim_end_matches('/');
    let url = safe_url(base)?;
    if matches!(url.host_str(), Some("api.openai.com" | "integrate.api.nvidia.com")) {
        return Err("This endpoint does not support Anthropic Messages for Claude Code".into());
    }
    match (provider, base) {
        ("openrouter", "https://openrouter.ai/api" | "https://openrouter.ai/api/v1") => Ok(("https://openrouter.ai/api", "ANTHROPIC_AUTH_TOKEN")),
        ("radeon-cloud", "https://developer.amd.com.cn/radeon/api" | "https://developer.amd.com.cn/radeon/api/v1") => Ok(("https://developer.amd.com.cn/radeon/api", "ANTHROPIC_API_KEY")),
        _ => Ok((base, auth)),
    }
}

#[cfg(test)]
mod claude_endpoint_tests {
    use super::claude_connection_endpoint;
    #[test]
    fn official_endpoints_use_their_messages_protocol_without_rewriting_custom_hosts() {
        assert_eq!(claude_connection_endpoint("openrouter", "https://openrouter.ai/api/v1", "ANTHROPIC_API_KEY").unwrap(), ("https://openrouter.ai/api", "ANTHROPIC_AUTH_TOKEN"));
        assert_eq!(claude_connection_endpoint("radeon-cloud", "https://developer.amd.com.cn/radeon/api/v1", "ANTHROPIC_AUTH_TOKEN").unwrap(), ("https://developer.amd.com.cn/radeon/api", "ANTHROPIC_API_KEY"));
        assert_eq!(claude_connection_endpoint("openrouter", "https://example.org/v1", "ANTHROPIC_API_KEY").unwrap(), ("https://example.org/v1", "ANTHROPIC_API_KEY"));
        assert!(claude_connection_endpoint("nvidia", "https://integrate.api.nvidia.com/v1", "ANTHROPIC_API_KEY").is_err());
        assert!(claude_connection_endpoint("custom", "https://integrate.api.nvidia.com/v1", "ANTHROPIC_API_KEY").is_err());
        assert!(claude_connection_endpoint("custom", "https://api.openai.com/v1", "ANTHROPIC_API_KEY").is_err());
    }
}
