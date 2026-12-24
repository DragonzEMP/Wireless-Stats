mod models;
mod native_widget;
mod poller;
mod store;
mod tray_icon;

use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;

use tauri::menu::{CheckMenuItem, Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, RunEvent, WindowEvent};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_notification::NotificationExt;

use models::{AppSettings, AppStatePayload, DevicePrefs, DeviceSnapshot, DeviceStatus, HistoryBundle};
use poller::{find_poller, spawn_poller, PollerHandle};
use store::Store;
use tray_icon::render_percent_icon;

struct Runtime {
    store: Mutex<Store>,
    poller: Mutex<Option<PollerHandle>>,
    latest: Mutex<DeviceSnapshot>,
    generation: AtomicU64,
    poller_path: Option<String>,
    demo_fallback: Mutex<bool>,
}

impl Runtime {
    fn new() -> Self {
        let store = Store::load();
        let snapshot = DeviceSnapshot {
            generated_at: String::new(),
            source: "poller".into(),
            poll_interval_seconds: store.settings.poll_interval_seconds,
            devices: store.last_known.values().cloned().collect(),
        };
        let path = find_poller().map(|p| p.to_string_lossy().into_owned());
        Self {
            store: Mutex::new(store),
            poller: Mutex::new(None),
            latest: Mutex::new(snapshot),
            generation: AtomicU64::new(0),
            poller_path: path,
            demo_fallback: Mutex::new(false),
        }
    }
}

fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        #[cfg(windows)]
        force_foreground(&window);
    }
    let _ = app.emit("open-dashboard", ());
}

#[cfg(windows)]
fn force_foreground(window: &tauri::WebviewWindow) {
    use windows_sys::Win32::Foundation::HWND;
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        BringWindowToTop, SetForegroundWindow, ShowWindow, SW_RESTORE, SW_SHOW,
    };

    let Ok(hwnd) = window.hwnd() else {
        return;
    };
    let handle = hwnd.0 as HWND;
    unsafe {
        ShowWindow(handle, SW_RESTORE);
        ShowWindow(handle, SW_SHOW);
        BringWindowToTop(handle);
        SetForegroundWindow(handle);
    }
}

fn tray_tooltip(snapshot: &DeviceSnapshot) -> String {
    let mut parts: Vec<String> = snapshot
        .devices
        .iter()
        .filter(|d| d.connected && d.percent >= 0)
        .map(|d| {
            if d.charging {
                format!("{} {}% charging", d.name, d.percent)
            } else {
                format!("{} {}%", d.name, d.percent)
            }
        })
        .collect();
    if parts.is_empty() {
        "Wireless Monitor".into()
    } else {
        parts.insert(0, "Wireless Monitor".into());
        parts.join(" · ")
    }
}

fn primary_device(snapshot: &DeviceSnapshot) -> Option<&DeviceStatus> {
    snapshot
        .devices
        .iter()
        .filter(|d| d.connected && d.percent >= 0)
        .min_by_key(|d| d.percent)
}

fn apply_autostart(app: &AppHandle, enabled: bool) {
    let manager = app.autolaunch();
    let _ = if enabled {
        manager.enable()
    } else {
        manager.disable()
    };
}

fn update_tray(app: &AppHandle, snapshot: &DeviceSnapshot, warn_level: i32) {
    let Some(tray) = app.tray_by_id("main") else {
        return;
    };
    let _ = tray.set_tooltip(Some(&tray_tooltip(snapshot)));
    if let Some(device) = primary_device(snapshot) {
        let low = !device.charging && device.percent <= warn_level;
        let icon = render_percent_icon(device.percent, low, device.charging);
        let _ = tray.set_icon(Some(icon));
    }
}

fn update_strip(app: &AppHandle) {
    let runtime = app.state::<Arc<Runtime>>();
    let store = runtime.store.lock().unwrap();
    let snapshot = runtime.latest.lock().unwrap();
    native_widget::apply(
        store.settings.show_taskbar_strip,
        &snapshot,
        &store.prefs,
        store.settings.default_warn_level,
        |key| store.trend_24h(key),
    );
}

pub(crate) fn handle_widget_event(app: &AppHandle, event: i32) {
    match event {
        0 => {}
        1 => show_main(app),
        2 | 3 => {
            if let Some(poller) = app.state::<Arc<Runtime>>().poller.lock().unwrap().as_mut() {
                poller.refresh();
            }
        }
        4 => handle_menu(app, "toggle-strip"),
        5 => handle_menu(app, "quit"),
        _ => {}
    }
}

fn build_tray_menu(app: &AppHandle, strip_on: bool) -> tauri::Result<Menu<tauri::Wry>> {
    let show = MenuItem::with_id(app, "show", "Open Dashboard", true, None::<&str>)?;
    let refresh = MenuItem::with_id(app, "refresh", "Refresh Now", true, None::<&str>)?;
    let strip = CheckMenuItem::with_id(
        app,
        "toggle-strip",
        "Show Taskbar Strip",
        true,
        strip_on,
        None::<&str>,
    )?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    Menu::with_items(app, &[&show, &refresh, &strip, &quit])
}

fn handle_menu(app: &AppHandle, id: &str) {
    match id {
        "show" => show_main(app),
        "refresh" => {
            if let Some(poller) = app.state::<Arc<Runtime>>().poller.lock().unwrap().as_mut() {
                poller.refresh();
            }
        }
        "toggle-strip" => {
            let enabled = {
                let runtime = app.state::<Arc<Runtime>>();
                let mut store = runtime.store.lock().unwrap();
                store.settings.show_taskbar_strip = !store.settings.show_taskbar_strip;
                let next = store.settings.clone();
                let enabled = next.show_taskbar_strip;
                store.save_settings(next);
                enabled
            };
            let _ = app.emit("settings", {
                app.state::<Arc<Runtime>>()
                    .store
                    .lock()
                    .unwrap()
                    .settings
                    .clone()
            });
            if let Ok(menu) = build_tray_menu(app, enabled) {
                if let Some(tray) = app.tray_by_id("main") {
                    let _ = tray.set_menu(Some(menu));
                }
            }
            update_strip(app);
        }
        "quit" => {
            if let Some(mut poller) = app.state::<Arc<Runtime>>().poller.lock().unwrap().take() {
                poller.stop();
            }
            app.exit(0);
        }
        _ => {}
    }
}

fn start_poller(app: &AppHandle) {
    let runtime = app.state::<Arc<Runtime>>();
    let (interval, demo) = {
        let store = runtime.store.lock().unwrap();
        (
            store.settings.poll_interval_seconds.max(15),
            store.settings.use_demo_poller,
        )
    };

    if let Some(mut old) = runtime.poller.lock().unwrap().take() {
        old.stop();
    }

    let Some(path) = find_poller() else {
        *runtime.demo_fallback.lock().unwrap() = true;
        let mut latest = runtime.latest.lock().unwrap();
        latest.source = "mock".into();
        let _ = app.emit("snapshot", latest.clone());
        return;
    };

    match spawn_poller(&path, interval, demo) {
        Ok((handle, rx)) => {
            *runtime.poller.lock().unwrap() = Some(handle);
            *runtime.demo_fallback.lock().unwrap() = demo;
            let gen = runtime.generation.fetch_add(1, Ordering::SeqCst) + 1;
            let app_handle = app.clone();
            thread::spawn(move || {
                while let Ok(snapshot) = rx.recv() {
                    let runtime = app_handle.state::<Arc<Runtime>>();
                    if runtime.generation.load(Ordering::SeqCst) != gen {
                        break;
                    }
                    let (merged, alerts, warn) = {
                        let mut store = runtime.store.lock().unwrap();
                        let warn = store.settings.default_warn_level;
                        let (merged, alerts) = store.apply_snapshot(snapshot);
                        (merged, alerts, warn)
                    };
                    *runtime.latest.lock().unwrap() = merged.clone();
                    let _ = app_handle.emit("snapshot", merged.clone());
                    update_tray(&app_handle, &merged, warn);
                    update_strip(&app_handle);
                    for alert in alerts {
                        let _ = app_handle
                            .notification()
                            .builder()
                            .title(alert.title)
                            .body(alert.body)
                            .show();
                    }
                }
            });
        }
        Err(err) => {
            eprintln!("{err}");
            *runtime.demo_fallback.lock().unwrap() = true;
        }
    }
}

#[tauri::command]
fn get_app_state(runtime: tauri::State<Arc<Runtime>>) -> AppStatePayload {
    let store = runtime.store.lock().unwrap();
    AppStatePayload {
        settings: store.settings.clone(),
        prefs: store.prefs.clone(),
        snapshot: runtime.latest.lock().unwrap().clone(),
        history: store.history_bundle(),
        poller_path: runtime.poller_path.clone(),
        demo_fallback: *runtime.demo_fallback.lock().unwrap(),
    }
}

#[tauri::command]
fn get_history(runtime: tauri::State<Arc<Runtime>>) -> HistoryBundle {
    runtime.store.lock().unwrap().history_bundle()
}

#[tauri::command]
fn save_settings(app: AppHandle, runtime: tauri::State<Arc<Runtime>>, settings: AppSettings) {
    let (restart, autostart, strip_on) = {
        let mut store = runtime.store.lock().unwrap();
        let restart = store.settings.poll_interval_seconds != settings.poll_interval_seconds
            || store.settings.use_demo_poller != settings.use_demo_poller;
        let autostart = settings.launch_at_startup;
        let strip_on = settings.show_taskbar_strip;
        store.save_settings(settings.clone());
        (restart, autostart, strip_on)
    };
    apply_autostart(&app, autostart);
    let _ = app.emit("settings", settings);
    if let Ok(menu) = build_tray_menu(&app, strip_on) {
        if let Some(tray) = app.tray_by_id("main") {
            let _ = tray.set_menu(Some(menu));
        }
    }
    update_strip(&app);
    if restart {
        start_poller(&app);
    } else if let Some(poller) = runtime.poller.lock().unwrap().as_mut() {
        let interval = runtime.store.lock().unwrap().settings.poll_interval_seconds;
        poller.set_interval(interval.max(15));
    }
}

#[tauri::command]
fn save_prefs(app: AppHandle, runtime: tauri::State<Arc<Runtime>>, prefs: HashMap<String, DevicePrefs>) {
    runtime.store.lock().unwrap().save_prefs(prefs.clone());
    let _ = app.emit("prefs", prefs);
    update_strip(&app);
}

#[tauri::command]
fn refresh_now(runtime: tauri::State<Arc<Runtime>>) {
    if let Some(poller) = runtime.poller.lock().unwrap().as_mut() {
        poller.refresh();
    }
}

#[tauri::command]
fn open_dashboard(app: AppHandle) {
    show_main(&app);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let runtime = Arc::new(Runtime::new());

    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![]),
        ))
        .manage(runtime)
        .invoke_handler(tauri::generate_handler![
            get_app_state,
            get_history,
            save_settings,
            save_prefs,
            refresh_now,
            open_dashboard
        ])
        .setup(|app| {
            let strip_on = app
                .state::<Arc<Runtime>>()
                .store
                .lock()
                .unwrap()
                .settings
                .show_taskbar_strip;
            let menu = build_tray_menu(app.handle(), strip_on)?;

            let mut tray = TrayIconBuilder::with_id("main")
                .menu(&menu)
                .tooltip("Wireless Monitor")
                .on_menu_event(|app, event| handle_menu(app, event.id.as_ref()))
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;

            if let Some(window) = app.get_webview_window("main") {
                let handle = app.handle().clone();
                window.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        if let Some(win) = handle.get_webview_window("main") {
                            let _ = win.hide();
                        }
                    }
                });
            }

            native_widget::start(app.handle().clone());

            let launch = app
                .state::<Arc<Runtime>>()
                .store
                .lock()
                .unwrap()
                .settings
                .launch_at_startup;
            apply_autostart(app.handle(), launch);

            let _ = app.notification().request_permission();
            update_strip(app.handle());
            start_poller(app.handle());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Wireless Monitor")
        .run(|app, event| {
            if matches!(event, RunEvent::Exit | RunEvent::ExitRequested { .. }) {
                native_widget::stop();
                if let Some(runtime) = app.try_state::<Arc<Runtime>>() {
                    runtime.generation.fetch_add(1, Ordering::SeqCst);
                    if let Some(mut poller) = runtime.poller.lock().unwrap().take() {
                        poller.stop();
                    }
                }
            }
        });
}
