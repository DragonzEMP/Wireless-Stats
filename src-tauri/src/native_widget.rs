use std::ffi::OsStr;
use std::os::windows::ffi::OsStrExt;
use std::sync::OnceLock;

use tauri::AppHandle;

use crate::models::{DevicePrefs, DeviceSnapshot, DeviceStatus};

#[repr(C)]
#[derive(Clone, Copy)]
struct WmWidgetItem {
    kind: i32,
    percent: i32,
    charging: i32,
    full: i32,
    dim: i32,
    low: i32,
    bluetooth: i32,
    wireless_link: i32,
    link: i32,
    bud_left: i32,
    bud_right: i32,
    bud_case: i32,
    vid: u16,
    key: *const u16,
    name: *const u16,
    status: *const u16,
    via: *const u16,
    detail: *const u16,
    trend_ago: *const i64,
    trend_pct: *const i32,
    trend_len: i32,
}

type Callback = extern "C" fn(i32, i32);

extern "C" {
    fn wm_widget_start(callback: Callback);
    fn wm_widget_stop();
    fn wm_widget_apply(
        visible: i32,
        strip_on: i32,
        items: *const WmWidgetItem,
        count: i32,
        tooltip: *const u16,
    );
}

static APP: OnceLock<AppHandle> = OnceLock::new();

fn wide(text: &str) -> Vec<u16> {
    OsStr::new(text).encode_wide().chain(std::iter::once(0)).collect()
}

fn kind_code(kind: &str) -> i32 {
    match kind {
        "mouse" => 1,
        "headset" => 2,
        "keyboard" => 3,
        "gamepad" => 4,
        "phone" => 5,
        "microphone" => 6,
        "speaker" => 7,
        "touchpad" => 8,
        _ => 0,
    }
}

fn connection_kind(via: &str) -> i32 {
    let lower = via.to_ascii_lowercase();
    if lower.contains("bluetooth") {
        2
    } else if lower.contains("usb") {
        3
    } else if lower.contains("2.4") || lower.contains("receiver") || lower.contains("dongle") {
        1
    } else {
        0
    }
}

fn display_name(device: &DeviceStatus, prefs: Option<&DevicePrefs>) -> String {
    prefs
        .map(|p| p.nickname.trim().to_string())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| device.name.clone())
}

fn status_text(device: &DeviceStatus) -> String {
    if !device.connected {
        return "Disconnected".into();
    }
    if device.asleep {
        return "Asleep".into();
    }
    if device.full {
        return "Fully charged".into();
    }
    if device.charging {
        return "Charging".into();
    }
    if device.reading_state == "last_known" {
        return "Last known".into();
    }
    String::new()
}

struct OwnedItem {
    raw: WmWidgetItem,
    _key: Vec<u16>,
    _name: Vec<u16>,
    _status: Vec<u16>,
    _via: Vec<u16>,
    _detail: Vec<u16>,
    _trend_ago: Vec<i64>,
    _trend_pct: Vec<i32>,
}

pub fn start(app: AppHandle) {
    let _ = APP.set(app);
    unsafe { wm_widget_start(on_event) };
}

pub fn stop() {
    unsafe { wm_widget_stop() };
}

pub fn apply(
    visible: bool,
    snapshot: &DeviceSnapshot,
    prefs: &std::collections::HashMap<String, DevicePrefs>,
    warn_level: i32,
    trend: impl Fn(&str) -> Vec<(i64, i32)>,
) {
    let mut owned = Vec::new();
    let mut tooltip_parts = vec!["Wireless Monitor".to_string()];

    for device in &snapshot.devices {
        let pref = prefs.get(&device.key).cloned().unwrap_or_default();
        if pref.hidden || !pref.show_on_strip || device.percent < 0 {
            continue;
        }
        if !device.connected && device.reading_state != "last_known" && device.reading_state != "disconnected" {
            continue;
        }
        let name = display_name(device, Some(&pref));
        let status = status_text(device);
        let warn = if pref.warn_level > 0 {
            pref.warn_level
        } else {
            warn_level
        };
        let points = trend(&device.key);
        let mut item = OwnedItem {
            raw: WmWidgetItem {
                kind: kind_code(&device.kind),
                percent: device.percent,
                charging: i32::from(device.charging),
                full: i32::from(device.full),
                dim: i32::from(!device.connected || device.asleep || device.reading_state == "last_known"),
                low: i32::from(!device.charging && !device.full && device.percent <= warn),
                bluetooth: i32::from(device.via.eq_ignore_ascii_case("Bluetooth") || device.transport.eq_ignore_ascii_case("bluetooth")),
                wireless_link: i32::from(device.via.to_ascii_lowercase().contains("2.4")),
                link: connection_kind(&device.via),
                bud_left: -1,
                bud_right: -1,
                bud_case: -1,
                vid: device.vid.unwrap_or(0) as u16,
                key: std::ptr::null(),
                name: std::ptr::null(),
                status: std::ptr::null(),
                via: std::ptr::null(),
                detail: std::ptr::null(),
                trend_ago: std::ptr::null(),
                trend_pct: std::ptr::null(),
                trend_len: 0,
            },
            _key: wide(&device.key),
            _name: wide(&name),
            _status: wide(&status),
            _via: wide(&device.via),
            _detail: wide(device.detail.as_deref().unwrap_or("")),
            _trend_ago: points.iter().map(|p| p.0).collect(),
            _trend_pct: points.iter().map(|p| p.1).collect(),
        };
        if let Some(batteries) = &device.batteries {
            for battery in batteries {
                match battery.name.to_ascii_lowercase().as_str() {
                    "left" => item.raw.bud_left = battery.percent,
                    "right" => item.raw.bud_right = battery.percent,
                    "case" => item.raw.bud_case = battery.percent,
                    _ => {}
                }
            }
        }
        tooltip_parts.push(if device.charging {
            format!("{name} {}% charging", device.percent)
        } else {
            format!("{name} {}%", device.percent)
        });
        owned.push(item);
    }

    for item in &mut owned {
        item.raw.key = item._key.as_ptr();
        item.raw.name = item._name.as_ptr();
        item.raw.status = item._status.as_ptr();
        item.raw.via = item._via.as_ptr();
        item.raw.detail = item._detail.as_ptr();
        item.raw.trend_ago = item._trend_ago.as_ptr();
        item.raw.trend_pct = item._trend_pct.as_ptr();
        item.raw.trend_len = item._trend_ago.len() as i32;
    }

    let raw: Vec<WmWidgetItem> = owned
        .iter()
        .map(|item| WmWidgetItem { ..item.raw })
        .collect();
    let tooltip = wide(&if tooltip_parts.len() == 1 {
        "Wireless Monitor: No devices with battery info found".into()
    } else {
        tooltip_parts.join("\n")
    });
    unsafe {
        wm_widget_apply(
            i32::from(visible),
            i32::from(visible),
            raw.as_ptr(),
            raw.len() as i32,
            tooltip.as_ptr(),
        );
    }
}

extern "C" fn on_event(event: i32, _item: i32) {
    let Some(app) = APP.get() else {
        return;
    };
    let handle = app.clone();
    let _ = handle.clone().run_on_main_thread(move || {
        crate::handle_widget_event(&handle, event);
    });
}
