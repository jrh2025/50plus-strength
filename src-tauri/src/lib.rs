#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("啟動 50+ 居家肌力訓練應用程式時發生錯誤");
}
