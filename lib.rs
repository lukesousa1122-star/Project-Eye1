use serde::{Deserialize, Serialize};
use std::{
    fs,
    path::{Path, PathBuf},
    process::{Child, Command},
    sync::Mutex,
};
use tauri::{Manager, State};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BuildEntry {
    id: String,
    name: String,
    version: String,
    executable: String,
    install_path: String,
    added_at: String,
}

#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct AppConfig {
    builds: Vec<BuildEntry>,
    selected_build: Option<String>,
    backend_url: String,
    launch_arguments: String,
}

struct RuntimeState {
    config_path: PathBuf,
    child: Mutex<Option<Child>>,
}

fn load_config(path: &Path) -> AppConfig {
    fs::read_to_string(path)
        .ok()
        .and_then(|raw| serde_json::from_str(&raw).ok())
        .unwrap_or_default()
}

fn save_config(path: &Path, config: &AppConfig) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let raw = serde_json::to_string_pretty(config).map_err(|e| e.to_string())?;
    fs::write(path, raw).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_config(state: State<RuntimeState>) -> Result<AppConfig, String> {
    Ok(load_config(&state.config_path))
}

#[tauri::command]
fn save_config_command(state: State<RuntimeState>, config: AppConfig) -> Result<(), String> {
    save_config(&state.config_path, &config)
}

#[tauri::command]
fn add_build(
    state: State<RuntimeState>,
    name: String,
    version: String,
    executable: String,
) -> Result<AppConfig, String> {
    let exe = PathBuf::from(&executable);
    if !exe.is_file() {
        return Err("The selected executable does not exist.".into());
    }
    let install_path = exe.parent()
        .ok_or("Could not determine the build folder.")?
        .to_string_lossy().to_string();

    let mut config = load_config(&state.config_path);
    let id = format!("build-{}", std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_millis());
    config.builds.push(BuildEntry {
        id: id.clone(),
        name,
        version,
        executable,
        install_path,
        added_at: chrono_free_timestamp(),
    });
    config.selected_build = Some(id);
    save_config(&state.config_path, &config)?;
    Ok(config)
}

fn chrono_free_timestamp() -> String {
    // Stable, dependency-free timestamp for display and sorting.
    format!("{}", std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs())
}

#[tauri::command]
fn remove_build(state: State<RuntimeState>, build_id: String) -> Result<AppConfig, String> {
    let mut config = load_config(&state.config_path);
    config.builds.retain(|b| b.id != build_id);
    if config.selected_build.as_deref() == Some(&build_id) {
        config.selected_build = config.builds.first().map(|b| b.id.clone());
    }
    save_config(&state.config_path, &config)?;
    Ok(config)
}

#[tauri::command]
fn launch_build(state: State<RuntimeState>, build_id: String) -> Result<String, String> {
    let config = load_config(&state.config_path);
    let build = config.builds.iter().find(|b| b.id == build_id)
        .ok_or("Build not found.")?;
    let exe = PathBuf::from(&build.executable);
    if !exe.is_file() {
        return Err("Fortnite executable was not found. Re-import the build.".into());
    }

    // Arguments are split on whitespace. Do not put passwords or account tokens here.
    let mut command = Command::new(&exe);
    command.current_dir(&build.install_path);
    for arg in config.launch_arguments.split_whitespace() {
        command.arg(arg);
    }
    let child = command.spawn().map_err(|e| format!("Could not start game: {e}"))?;
    let pid = child.id();
    *state.child.lock().map_err(|_| "Process state unavailable.")? = Some(child);
    Ok(format!("Fortnite started (process {pid})."))
}

#[tauri::command]
fn choose_executable() -> Option<String> {
    // File selection is handled in the webview through the native dialog in a future enhancement.
    None
}

pub fn run() {
    let app = tauri::Builder::default()
        .setup(|app| {
            let base = app.path().app_config_dir()?;
            let config_path = base.join("project-eye.json");
            app.manage(RuntimeState {
                config_path,
                child: Mutex::new(None),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_config, save_config_command, add_build, remove_build, launch_build
        ])
        .run(tauri::generate_context!())
        .expect("error while running Project Eye");
}
