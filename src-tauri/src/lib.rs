#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        // -------------------------------------------------------------------
        // System-wide Quick Capture hotkey (Ctrl+Shift+Space on Windows 11)
        // 1. Add `tauri-plugin-global-shortcut = "2"` to Cargo.toml
        // 2. Install `@tauri-apps/plugin-global-shortcut` in package.json
        // 3. Add `"global-shortcut:allow-register"` to capabilities/default.json
        // 4. Register the plugin and shortcut below:
        //
        // .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        //
        // Inside `.setup(|app| { ... })`:
        // use tauri::Emitter;
        // use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
        // let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::Space);
        // app.global_shortcut().on_shortcut(shortcut, |app, _sc, event| {
        //     if event.state() == ShortcutState::Pressed {
        //         if let Some(window) = app.get_webview_window("main") {
        //             let _ = window.show();
        //             let _ = window.set_focus();
        //             let _ = window.emit("nodebook://quick-capture", ());
        //         }
        //     }
        // })?;
        // -------------------------------------------------------------------
        // Windows 11 System Tray & "Close to Tray" setup
        // 1. Enable `features = ["tray-icon"]` on `tauri` in Cargo.toml
        // 2. Add a tray menu ("Open Nodebook", "Quick Capture", "Quit") in `.setup`:
        //
        // use tauri::{
        //     menu::{Menu, MenuItem},
        //     tray::TrayIconBuilder,
        //     Manager,
        // };
        // let show_i = MenuItem::with_id(app, "show", "Open Nodebook", true, None::<&str>)?;
        // let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
        // let menu = Menu::with_items(app, &[&show_i, &quit_i])?;
        // TrayIconBuilder::new()
        //     .menu(&menu)
        //     .on_menu_event(|app, event| match event.id.as_ref() {
        //         "show" => {
        //             if let Some(w) = app.get_webview_window("main") {
        //                 let _ = w.show();
        //                 let _ = w.set_focus();
        //             }
        //         }
        //         "quit" => app.exit(0),
        //         _ => {}
        //     })
        //     .build(app)?;
        // -------------------------------------------------------------------
        // To minimize to tray instead of exiting when clicking the close button:
        // .on_window_event(|window, event| {
        //     if let tauri::WindowEvent::CloseRequested { api, .. } = event {
        //         let _ = window.hide();
        //         api.prevent_close();
        //     }
        // })
        .run(tauri::generate_context!())
        .expect("error while running Nodebook application");
}
