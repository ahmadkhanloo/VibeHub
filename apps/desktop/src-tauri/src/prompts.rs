use crate::{domain::Result, storage};
use serde::{Deserialize, Serialize};
use std::{collections::HashSet, path::PathBuf, sync::Mutex};
use tauri::Manager;

static LOCK: Mutex<()> = Mutex::new(());

#[derive(Deserialize, Serialize, PartialEq)]
pub struct Draft {
    id: String,
    title: String,
    description: String,
    body: String,
}

impl Draft {
    fn valid(&self) -> bool {
        !self.id.is_empty()
            && self.id.len() <= 64
            && self
                .id
                .bytes()
                .all(|c| c.is_ascii_alphanumeric() || c == b'-')
            && !self.title.trim().is_empty()
            && self.title.chars().count() <= 120
            && self.description.chars().count() <= 320
            && !self.body.trim().is_empty()
            && self.body.chars().count() <= 100_000
    }
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonalPrompt {
    #[serde(flatten)]
    draft: Draft,
    created_at: String,
    updated_at: String,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Notebook {
    schema_version: u32,
    prompts: Vec<PersonalPrompt>,
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum Change {
    Create { prompt: Draft },
    Update { prompt: Draft },
    Delete { id: String },
}

fn path(app: &tauri::AppHandle) -> Result<PathBuf> {
    app.path()
        .app_config_dir()
        .map(|dir| dir.join("prompts.json"))
        .map_err(|error| error.to_string())
}

fn read(path: &std::path::Path) -> Result<Notebook> {
    let value = storage::read(path, serde_json::json!({"schemaVersion": 1, "prompts": []}))?;
    let notebook: Notebook =
        serde_json::from_value(value).map_err(|_| "Invalid prompt notebook; file preserved")?;
    let mut ids = HashSet::new();
    if notebook.schema_version != 1
        || !notebook
            .prompts
            .iter()
            .all(|prompt| prompt.draft.valid() && ids.insert(&prompt.draft.id))
    {
        return Err("Unsupported or invalid prompt notebook; file preserved".into());
    }
    Ok(notebook)
}

pub fn list(app: &tauri::AppHandle) -> Result<Vec<PersonalPrompt>> {
    let _lock = LOCK.lock().map_err(|_| "Prompt notebook lock failed")?;
    Ok(read(&path(app)?)?.prompts)
}

pub fn change(app: &tauri::AppHandle, change: Change) -> Result<Vec<PersonalPrompt>> {
    let _lock = LOCK.lock().map_err(|_| "Prompt notebook lock failed")?;
    let path = path(app)?;
    let mut notebook = read(&path)?;
    match change {
        Change::Create { prompt } => {
            if !prompt.valid() {
                return Err("Invalid prompt".into());
            }
            if let Some(existing) = notebook
                .prompts
                .iter()
                .find(|item| item.draft.id == prompt.id)
            {
                return if existing.draft == prompt {
                    Ok(notebook.prompts)
                } else {
                    Err("Prompt already exists".into())
                };
            }
            let now = chrono::Utc::now().to_rfc3339();
            notebook.prompts.insert(
                0,
                PersonalPrompt {
                    draft: prompt,
                    created_at: now.clone(),
                    updated_at: now,
                },
            );
        }
        Change::Update { prompt } => {
            if !prompt.valid() {
                return Err("Invalid prompt".into());
            }
            let item = notebook
                .prompts
                .iter_mut()
                .find(|item| item.draft.id == prompt.id)
                .ok_or("Prompt was removed")?;
            item.draft = prompt;
            item.updated_at = chrono::Utc::now().to_rfc3339();
        }
        Change::Delete { id } => {
            notebook.prompts.retain(|item| item.draft.id != id);
        }
    }
    let value = serde_json::to_value(&notebook).map_err(|error| error.to_string())?;
    storage::write(&path, &value)?;
    Ok(notebook.prompts)
}
