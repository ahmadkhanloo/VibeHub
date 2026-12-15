use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::Path;
use std::sync::{LazyLock, Mutex};
use base64::{Engine, prelude::BASE64_STANDARD};
use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use tauri::{ipc::Channel, Emitter, State};

struct Session {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    killer: Box<dyn portable_pty::ChildKiller + Send + Sync>,
}

impl Drop for Session {
    fn drop(&mut self) {
        let _ = self.killer.kill();
    }
}

#[derive(Default)]
pub struct TerminalState(Mutex<HashMap<u32, Session>>);

static CODEX_SESSIONS: LazyLock<Mutex<HashMap<u32, String>>> =
    LazyLock::new(|| Mutex::new(HashMap::new()));

fn codex_account_ids(sessions: &HashMap<u32, String>) -> Vec<String> {
    let mut ids: Vec<_> = sessions.values().cloned().collect();
    ids.sort_unstable();
    ids.dedup();
    ids
}

pub(crate) fn active_codex_account_ids() -> Vec<String> {
    codex_account_ids(&CODEX_SESSIONS.lock().unwrap_or_else(|error| error.into_inner()))
}

fn update_codex_session(app: &tauri::AppHandle, session_id: u32, account_id: Option<String>) {
    let mut sessions = CODEX_SESSIONS.lock().unwrap_or_else(|error| error.into_inner());
    if let Some(id) = account_id {
        sessions.insert(session_id, id);
    } else {
        sessions.remove(&session_id);
    }
    let _ = app.emit("codex-cli-sessions-changed", codex_account_ids(&sessions));
}

fn shell_command(command_text: Option<&str>, themed: bool, cwd: Option<&Path>) -> CommandBuilder {
    let mut command = CommandBuilder::new("powershell.exe");
    command.env("TERM", "xterm-256color");
    command.arg("-NoLogo");
    command.arg("-NoProfile");
    command.arg("-NoExit");
    command.arg("-EncodedCommand");
    if let Some(cwd) = cwd {
        command.cwd(cwd);
    }
    let mut script = "$OutputEncoding = [Console]::OutputEncoding = [Console]::InputEncoding = [System.Text.UTF8Encoding]::new()".to_owned();
    if themed {
        script.push_str("; if (Get-Command oh-my-posh -CommandType Application -ErrorAction SilentlyContinue) { oh-my-posh init pwsh | Invoke-Expression } else { Write-Warning 'Oh My Posh is not installed' }");
    }
    if let Some(text) = command_text.filter(|value| !value.trim().is_empty()) {
        script.push('\n');
        script.push_str(text);
    }
    command.arg(BASE64_STANDARD.encode(script.encode_utf16().flat_map(u16::to_le_bytes).collect::<Vec<_>>()));
    command
}

#[tauri::command]
pub async fn embedded_terminal_start(
    app: tauri::AppHandle, state: State<'_, TerminalState>, session_id: u32, output: Channel<Vec<u8>>,
    cols: u16, rows: u16, command_text: Option<String>, themed: bool, cwd: Option<String>, codex_account_id: Option<String>,
) -> Result<(), String> {
    let cwd = cwd.as_deref().map(Path::new);
    if cwd.is_some_and(|path| !path.is_absolute() || !path.is_dir()) {
        return Err("Project directory is unavailable".into());
    }
    let (command, profile) = match codex_account_id.clone() {
        Some(id) if command_text.is_none() => {
            let cwd = cwd.map(Path::to_path_buf);
            let handle = app.clone();
            let (command, profile) = super::system::blocking(move || {
                super::accounts::isolated_cli_command(&handle, &id, cwd.as_deref())
            }).await?;
            (command, Some(profile))
        }
        Some(_) => return Err("accounts:configuration".into()),
        None => (shell_command(command_text.as_deref(), themed, cwd), None),
    };
    let mut sessions = state.0.lock().map_err(|e| e.to_string())?;
    if sessions.contains_key(&session_id) { return Err("Terminal is already open".into()); }
    let pair = native_pty_system().openpty(PtySize { rows: rows.max(2), cols: cols.max(2), pixel_width: 0, pixel_height: 0 }).map_err(|e| e.to_string())?;
    let mut reader = pair.master.try_clone_reader().map_err(|e| e.to_string())?;
    let isolated = profile.is_some();
    let mut child = pair.slave.spawn_command(command).map_err(|error| {
        if isolated { "accounts:cliLaunchFailed".into() } else { error.to_string() }
    })?;
    drop(pair.slave);
    let writer = pair.master.take_writer().map_err(|e| {
        let _ = child.kill();
        e.to_string()
    })?;
    let exit_output = output.clone();
    std::thread::spawn(move || {
        let mut bytes = [0u8; 8192];
        while let Ok(n) = reader.read(&mut bytes) {
            if n == 0 || output.send(bytes[..n].to_vec()).is_err() { break; }
        }
    });
    let killer = child.clone_killer();
    if let Some(account_id) = codex_account_id {
        update_codex_session(&app, session_id, Some(account_id));
    }
    std::thread::spawn(move || {
        let _ = child.wait();
        drop(profile);
        if isolated {
            update_codex_session(&app, session_id, None);
        }
        // An empty message signals exit after the account lease is available again.
        let _ = exit_output.send(Vec::new());
    });
    sessions.insert(session_id, Session { master: pair.master, writer, killer });
    Ok(())
}

#[tauri::command]
pub async fn embedded_terminal_write(state: State<'_, TerminalState>, session_id: u32, data: String) -> Result<(), String> {
    let mut sessions = state.0.lock().map_err(|e| e.to_string())?;
    let session = sessions.get_mut(&session_id).ok_or("Terminal is not open")?;
    write_terminal_input(&mut session.writer, &data).map_err(|e| e.to_string())
}

fn write_terminal_input(writer: &mut impl Write, data: &str) -> std::io::Result<()> {
    let mut encoded = Vec::new();
    let mut start = 0;
    if cfg!(windows) {
        for (index, character) in data.char_indices() {
            if matches!(character, '\u{0660}'..='\u{0669}' | '\u{06f0}'..='\u{06f9}') {
                encoded.extend_from_slice(&data.as_bytes()[start..index]);
                // ConPTY can translate these UTF-8 digits into Alt key events, which
                // PSReadLine drops. Send a Win32 Unicode key record with no virtual key.
                write!(encoded, "\x1b[0;0;{};1;0;1_", character as u32)?;
                start = index + character.len_utf8();
            }
        }
    }
    if start == 0 {
        return writer.write_all(data.as_bytes());
    }
    encoded.extend_from_slice(&data.as_bytes()[start..]);
    writer.write_all(&encoded)
}

#[tauri::command]
pub async fn embedded_terminal_resize(state: State<'_, TerminalState>, session_id: u32, cols: u16, rows: u16) -> Result<(), String> {
    let sessions = state.0.lock().map_err(|e| e.to_string())?;
    let session = sessions.get(&session_id).ok_or("Terminal is not open")?;
    session.master.resize(PtySize { rows: rows.max(2), cols: cols.max(2), pixel_width: 0, pixel_height: 0 }).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn embedded_terminal_stop(state: State<'_, TerminalState>, session_id: u32) -> Result<(), String> {
    let session = state.0.lock().map_err(|e| e.to_string())?.remove(&session_id);
    drop(session);
    Ok(())
}

#[cfg(all(test, windows))]
mod tests {
    use super::*;
    #[test]
    fn powershell_accepts_and_edits_persian_input() {
        let pair = native_pty_system().openpty(PtySize { rows: 24, cols: 120, pixel_width: 0, pixel_height: 0 }).unwrap();
        let mut child = pair.slave.spawn_command(shell_command(None, false, None)).unwrap();
        drop(pair.slave);
        let mut reader = pair.master.try_clone_reader().unwrap();
        let mut writer = pair.master.take_writer().unwrap();
        let (tx, rx) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            let mut all = Vec::new();
            let mut buffer = [0; 4096];
            while let Ok(n) = reader.read(&mut buffer) {
                if n == 0 { break; }
                all.extend_from_slice(&buffer[..n]);
                if String::from_utf8_lossy(&all).contains("VH_EDIT_True") { let _ = tx.send(()); break; }
            }
        });
        std::thread::sleep(std::time::Duration::from_secs(2));
        writer.write_all(b"\x1b[1;1R").unwrap();
        std::thread::sleep(std::time::Duration::from_millis(500));
        writer.write_all("Write-Output ('VH_' + 'EDIT_' + ('سلام دنیر".as_bytes()).unwrap();
        // Move into the word, replace a character, return to its end, then
        // replace the last character.  The shell must receive logical text.
        writer.write_all(b"\x1b[D\x7f").unwrap();
        writer.write_all("ی".as_bytes()).unwrap();
        writer.write_all(b"\x1b[C\x7f").unwrap();
        writer.write_all("ا' -ceq 'سلام دنیا'))\r".as_bytes()).unwrap();
        let received = rx.recv_timeout(std::time::Duration::from_secs(20));
        let _ = child.kill();
        assert!(received.is_ok(), "PowerShell did not confirm the edited Persian input");
    }

    #[test]
    fn powershell_accepts_input_and_streams_output() {
        let pair = native_pty_system().openpty(PtySize { rows: 24, cols: 80, pixel_width: 0, pixel_height: 0 }).unwrap();
        let cmd = shell_command(None, false, None);
        let mut child = pair.slave.spawn_command(cmd).unwrap();
        drop(pair.slave);
        let mut reader = pair.master.try_clone_reader().unwrap();
        let mut writer = pair.master.take_writer().unwrap();
        let (tx, rx) = std::sync::mpsc::channel();
        let captured = std::sync::Arc::new(Mutex::new(Vec::new()));
        let captured_thread = captured.clone();
        std::thread::spawn(move || {
            let mut all = Vec::new();
            let mut buffer = [0; 4096];
            while let Ok(n) = reader.read(&mut buffer) {
                if n == 0 { break; }
                all.extend_from_slice(&buffer[..n]);
                *captured_thread.lock().unwrap() = all.clone();
                if String::from_utf8_lossy(&all).contains("VH_PTY_RESULT_True") { let _ = tx.send(()); break; }
            }
        });
        std::thread::sleep(std::time::Duration::from_secs(2));
        // PowerShell asks the terminal for its cursor position at startup.
        writer.write_all(b"\x1b[1;1R").unwrap();
        std::thread::sleep(std::time::Duration::from_millis(500));
        write_terminal_input(
            &mut writer,
            "Write-Output ('VH_PTY_' + 'RESULT_' + ('سلام ۱۲۳ ٤٥٦ 789' -ceq ('سلام ' + [char]0x6f1 + [char]0x6f2 + [char]0x6f3 + ' ' + [char]0x664 + [char]0x665 + [char]0x666 + ' 789')))\r",
        ).unwrap();
        let received = rx.recv_timeout(std::time::Duration::from_secs(20));
        let _ = child.kill();
        let contents = captured.lock().unwrap();
        let clean = String::from_utf8_lossy(&contents).replace(&std::env::var("USERPROFILE").unwrap_or_default(), "<user>");
        assert!(received.is_ok(), "PowerShell output did not arrive: {clean:?}");
    }
}
