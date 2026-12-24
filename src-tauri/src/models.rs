use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatteryComponent {
    pub name: String,
    pub percent: i32,
    pub charging: bool,
    pub full: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceStatus {
    pub key: String,
    pub name: String,
    pub via: String,
    #[serde(default = "default_transport")]
    pub transport: String,
    #[serde(default = "default_kind")]
    pub kind: String,
    pub percent: i32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub level_text: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
    #[serde(default)]
    pub charging: bool,
    #[serde(default)]
    pub full: bool,
    #[serde(default)]
    pub asleep: bool,
    #[serde(default = "default_true")]
    pub connected: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub millivolts: Option<i32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub percent_from_voltage: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub vid: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pid: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub unsupported: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub batteries: Option<Vec<BatteryComponent>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub has_capacity: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub design_capacity_mwh: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub full_charge_capacity_mwh: Option<u32>,
    #[serde(default = "default_band")]
    pub battery_band: String,
    #[serde(default)]
    pub charge_known: bool,
    #[serde(default = "default_outcome")]
    pub outcome: String,
    #[serde(default = "default_reading")]
    pub reading_state: String,
    #[serde(default)]
    pub last_seen_at: Option<String>,
    #[serde(default)]
    pub eta_minutes: Option<i32>,
    #[serde(default)]
    pub eta_kind: Option<String>,
    #[serde(default)]
    pub drain_percent_per_hour: Option<f64>,
    #[serde(default)]
    pub brand: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceSnapshot {
    pub generated_at: String,
    pub source: String,
    pub poll_interval_seconds: u32,
    pub devices: Vec<DeviceStatus>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryPoint {
    pub t: String,
    pub percent: Option<i32>,
    pub charging: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChargingSession {
    pub id: String,
    pub device_key: String,
    pub device_name: String,
    pub started_at: String,
    pub ended_at: Option<String>,
    pub start_percent: i32,
    pub end_percent: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DevicePrefs {
    #[serde(default)]
    pub nickname: String,
    #[serde(default)]
    pub hidden: bool,
    #[serde(default)]
    pub alert_threshold: i32,
    #[serde(default)]
    pub warn_level: i32,
    #[serde(default = "default_icon")]
    pub icon_override: String,
    #[serde(default = "default_true")]
    pub show_on_strip: bool,
}

impl Default for DevicePrefs {
    fn default() -> Self {
        Self {
            nickname: String::new(),
            hidden: false,
            alert_threshold: 0,
            warn_level: 0,
            icon_override: default_icon(),
            show_on_strip: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    #[serde(default = "default_interval")]
    pub poll_interval_seconds: u32,
    #[serde(default = "default_alert")]
    pub default_alert_threshold: i32,
    #[serde(default = "default_warn")]
    pub default_warn_level: i32,
    #[serde(default = "default_true")]
    pub charged_alert: bool,
    #[serde(default)]
    pub launch_at_startup: bool,
    #[serde(default = "default_accent")]
    pub accent: String,
    #[serde(default)]
    pub use_demo_poller: bool,
    #[serde(default = "default_true")]
    pub show_taskbar_strip: bool,
    #[serde(default = "default_theme")]
    pub theme: String,
    #[serde(default = "default_meter")]
    pub meter_style: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            poll_interval_seconds: default_interval(),
            default_alert_threshold: default_alert(),
            default_warn_level: default_warn(),
            charged_alert: true,
            launch_at_startup: false,
            accent: default_accent(),
            use_demo_poller: false,
            show_taskbar_strip: true,
            theme: default_theme(),
            meter_style: default_meter(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryBundle {
    pub history: std::collections::HashMap<String, std::collections::HashMap<String, Vec<HistoryPoint>>>,
    pub sessions: Vec<ChargingSession>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppStatePayload {
    pub settings: AppSettings,
    pub prefs: std::collections::HashMap<String, DevicePrefs>,
    pub snapshot: DeviceSnapshot,
    pub history: HistoryBundle,
    pub poller_path: Option<String>,
    pub demo_fallback: bool,
}

fn default_true() -> bool {
    true
}
fn default_interval() -> u32 {
    60
}
fn default_alert() -> i32 {
    20
}
fn default_warn() -> i32 {
    15
}
fn default_accent() -> String {
    "ice".into()
}
fn default_theme() -> String {
    "obsidian".into()
}
fn default_meter() -> String {
    "ring".into()
}
fn default_icon() -> String {
    "default".into()
}
fn default_transport() -> String {
    "unknown".into()
}
fn default_kind() -> String {
    "other".into()
}
fn default_band() -> String {
    "unreported".into()
}
fn default_outcome() -> String {
    "unspecified".into()
}
fn default_reading() -> String {
    "unknown".into()
}
