use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::models::{
    AppSettings, ChargingSession, DevicePrefs, DeviceSnapshot, DeviceStatus, HistoryBundle,
    HistoryPoint,
};

const HISTORY_KEEP_MS: i64 = 30 * 24 * 60 * 60 * 1000;

pub struct Store {
    dir: PathBuf,
    pub settings: AppSettings,
    pub prefs: HashMap<String, DevicePrefs>,
    pub last_known: HashMap<String, DeviceStatus>,
    pub points: HashMap<String, Vec<HistoryPoint>>,
    pub sessions: Vec<ChargingSession>,
    charging_open: HashMap<String, String>,
    notified_low: HashMap<String, bool>,
    notified_full: HashMap<String, bool>,
}

impl Store {
    pub fn load() -> Self {
        let dir = data_dir();
        let _ = fs::create_dir_all(&dir);
        let mut store = Self {
            dir: dir.clone(),
            settings: read_json(&dir.join("settings.json")).unwrap_or_default(),
            prefs: read_json(&dir.join("prefs.json")).unwrap_or_default(),
            last_known: read_json(&dir.join("last-known.json")).unwrap_or_default(),
            points: HashMap::new(),
            sessions: read_json(&dir.join("sessions.json")).unwrap_or_default(),
            charging_open: HashMap::new(),
            notified_low: HashMap::new(),
            notified_full: HashMap::new(),
        };
        if let Some(points) = read_json::<HashMap<String, Vec<HistoryPoint>>>(&dir.join("history.json"))
        {
            store.points = points;
        }
        for session in &store.sessions {
            if session.ended_at.is_none() {
                store
                    .charging_open
                    .insert(session.device_key.clone(), session.id.clone());
            }
        }
        store
    }

    pub fn save_settings(&mut self, settings: AppSettings) {
        self.settings = settings;
        write_json(&self.dir.join("settings.json"), &self.settings);
    }

    pub fn save_prefs(&mut self, prefs: HashMap<String, DevicePrefs>) {
        self.prefs = prefs;
        write_json(&self.dir.join("prefs.json"), &self.prefs);
    }

    pub fn apply_snapshot(&mut self, mut snapshot: DeviceSnapshot) -> (DeviceSnapshot, Vec<Alert>) {
        let now = snapshot.generated_at.clone();
        let mut seen = HashMap::new();

        for device in &mut snapshot.devices {
            if device.percent >= 0 {
                if device.last_seen_at.is_none() {
                    device.last_seen_at = Some(now.clone());
                }
                self.last_known.insert(device.key.clone(), device.clone());
                self.record_point(&device.key, &now, device.percent, device.charging);
                self.update_session(device, &now);
            } else if let Some(prev) = self.last_known.get(&device.key) {
                if prev.percent >= 0 {
                    device.percent = prev.percent;
                    device.charging = false;
                    device.reading_state = if device.connected {
                        "last_known".into()
                    } else {
                        "disconnected".into()
                    };
                    device.last_seen_at = prev.last_seen_at.clone();
                    if device.batteries.is_none() {
                        device.batteries = prev.batteries.clone();
                    }
                }
            }
            self.fill_estimates(device);
            seen.insert(device.key.clone(), true);
        }

        for (key, prev) in self.last_known.clone() {
            if seen.contains_key(&key) {
                continue;
            }
            let mut stale = prev;
            stale.connected = false;
            stale.charging = false;
            stale.asleep = false;
            stale.reading_state = "disconnected".into();
            stale.outcome = "disconnected".into();
            snapshot.devices.push(stale);
        }

        write_json(&self.dir.join("last-known.json"), &self.last_known);
        write_json(&self.dir.join("history.json"), &self.points);
        write_json(&self.dir.join("sessions.json"), &self.sessions);

        let alerts = self.collect_alerts(&snapshot);
        (snapshot, alerts)
    }

    pub fn trend_24h(&self, key: &str) -> Vec<(i64, i32)> {
        let Some(points) = self.points.get(key) else {
            return Vec::new();
        };
        let now = now_ms();
        let cutoff = now - 24 * 60 * 60 * 1000;
        points
            .iter()
            .filter_map(|point| {
                let ts = parse_ms(&point.t)?;
                let percent = point.percent?;
                if ts < cutoff {
                    return None;
                }
                Some(((ts - now) / 1000, percent))
            })
            .collect()
    }

    pub fn history_bundle(&self) -> HistoryBundle {
        let mut history = HashMap::new();
        for (key, points) in &self.points {
            let mut ranges = HashMap::new();
            ranges.insert("24h".into(), filter_range(points, 24 * 60 * 60 * 1000, 1));
            ranges.insert("7d".into(), filter_range(points, 7 * 24 * 60 * 60 * 1000, 15));
            ranges.insert("30d".into(), filter_range(points, HISTORY_KEEP_MS, 60));
            history.insert(key.clone(), ranges);
        }
        HistoryBundle {
            history,
            sessions: self.sessions.clone(),
        }
    }

    fn record_point(&mut self, key: &str, t: &str, percent: i32, charging: bool) {
        let entry = self.points.entry(key.to_string()).or_default();
        if let Some(last) = entry.last() {
            if last.percent == Some(percent) && last.charging == charging {
                if let (Some(prev), Some(now)) = (parse_ms(&last.t), parse_ms(t)) {
                    if now - prev < 45_000 {
                        return;
                    }
                }
            }
        }
        entry.push(HistoryPoint {
            t: t.to_string(),
            percent: Some(percent),
            charging,
        });
        let cutoff = now_ms() - HISTORY_KEEP_MS;
        entry.retain(|point| parse_ms(&point.t).unwrap_or(0) >= cutoff);
    }

    fn update_session(&mut self, device: &DeviceStatus, now: &str) {
        let charging = device.charging && device.connected;
        if charging {
            if let Some(id) = self.charging_open.get(&device.key).cloned() {
                if let Some(session) = self.sessions.iter_mut().find(|s| s.id == id) {
                    session.end_percent = device.percent.max(session.end_percent);
                    session.device_name = display_name(device, self.prefs.get(&device.key));
                }
            } else {
                let id = format!("{}-{}", device.key, now);
                self.sessions.insert(
                    0,
                    ChargingSession {
                        id: id.clone(),
                        device_key: device.key.clone(),
                        device_name: display_name(device, self.prefs.get(&device.key)),
                        started_at: now.to_string(),
                        ended_at: None,
                        start_percent: device.percent.max(0),
                        end_percent: device.percent.max(0),
                    },
                );
                self.charging_open.insert(device.key.clone(), id);
            }
        } else if let Some(id) = self.charging_open.remove(&device.key) {
            if let Some(session) = self.sessions.iter_mut().find(|s| s.id == id) {
                session.ended_at = Some(now.to_string());
                if device.percent >= 0 {
                    session.end_percent = device.percent;
                }
            }
        }
        if self.sessions.len() > 200 {
            self.sessions.truncate(200);
        }
    }

    fn fill_estimates(&self, device: &mut DeviceStatus) {
        let Some(points) = self.points.get(&device.key) else {
            return;
        };
        if device.percent < 0 {
            return;
        }
        if device.charging {
            if let Some(rate) = charge_rate(points) {
                if rate > 0.05 {
                    let remain = (100 - device.percent).max(0) as f64;
                    device.eta_minutes = Some((remain / rate * 60.0).round() as i32);
                    device.eta_kind = Some("to_full".into());
                }
            }
            return;
        }
        if let Some(drain) = drain_rate(points) {
            device.drain_percent_per_hour = Some((drain * 10.0).round() / 10.0);
            if drain > 0.05 && device.percent > 0 {
                device.eta_minutes = Some(((device.percent as f64) / drain * 60.0).round() as i32);
                device.eta_kind = Some("to_empty".into());
            }
        }
    }

    fn collect_alerts(&mut self, snapshot: &DeviceSnapshot) -> Vec<Alert> {
        let mut alerts = Vec::new();
        for device in &snapshot.devices {
            let prefs = self.prefs.get(&device.key).cloned().unwrap_or_default();
            if prefs.hidden || !device.connected || device.percent < 0 {
                continue;
            }
            let name = display_name(device, Some(&prefs));
            let threshold = if prefs.alert_threshold > 0 {
                prefs.alert_threshold
            } else {
                self.settings.default_alert_threshold
            };
            let low = !device.charging && device.percent <= threshold;
            let was_low = *self.notified_low.get(&device.key).unwrap_or(&false);
            if low && !was_low {
                alerts.push(Alert {
                    title: format!("{name} is low"),
                    body: format!("{}% battery remaining", device.percent),
                });
            }
            self.notified_low.insert(device.key.clone(), low);

            let full = device.full || (device.charging && device.percent >= 100);
            let was_full = *self.notified_full.get(&device.key).unwrap_or(&false);
            if self.settings.charged_alert && full && !was_full {
                alerts.push(Alert {
                    title: format!("{name} is fully charged"),
                    body: "You can unplug it now.".into(),
                });
            }
            self.notified_full.insert(device.key.clone(), full);
        }
        alerts
    }
}

pub struct Alert {
    pub title: String,
    pub body: String,
}

fn display_name(device: &DeviceStatus, prefs: Option<&DevicePrefs>) -> String {
    prefs
        .map(|p| p.nickname.trim().to_string())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| device.name.clone())
}

fn drain_rate(points: &[HistoryPoint]) -> Option<f64> {
    rate(points, false)
}

fn charge_rate(points: &[HistoryPoint]) -> Option<f64> {
    rate(points, true)
}

fn rate(points: &[HistoryPoint], charging: bool) -> Option<f64> {
    let recent: Vec<_> = points
        .iter()
        .rev()
        .filter(|p| p.charging == charging && p.percent.is_some())
        .take(12)
        .collect();
    if recent.len() < 2 {
        return None;
    }
    let newest = recent[0];
    let oldest = recent[recent.len() - 1];
    let dt_h = (parse_ms(&newest.t)? - parse_ms(&oldest.t)?) as f64 / 3_600_000.0;
    if dt_h < 0.05 {
        return None;
    }
    let delta = if charging {
        newest.percent? - oldest.percent?
    } else {
        oldest.percent? - newest.percent?
    };
    if delta <= 0 {
        return None;
    }
    Some(delta as f64 / dt_h)
}

fn filter_range(points: &[HistoryPoint], window_ms: i64, min_gap_min: i64) -> Vec<HistoryPoint> {
    let cutoff = now_ms() - window_ms;
    let mut out = Vec::new();
    let mut last_kept = 0;
    for point in points {
        let Some(ts) = parse_ms(&point.t) else {
            continue;
        };
        if ts < cutoff {
            continue;
        }
        if last_kept != 0 && ts - last_kept < min_gap_min * 60_000 {
            if let Some(prev) = out.last_mut() {
                *prev = point.clone();
            }
            continue;
        }
        out.push(point.clone());
        last_kept = ts;
    }
    out
}

fn data_dir() -> PathBuf {
    let base = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("."));
    base.join("WirelessMonitor")
}

fn read_json<T: serde::de::DeserializeOwned>(path: &Path) -> Option<T> {
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str(&raw).ok()
}

fn write_json<T: serde::Serialize>(path: &Path, value: &T) {
    if let Ok(raw) = serde_json::to_string_pretty(value) {
        let _ = fs::write(path, raw);
    }
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn parse_ms(iso: &str) -> Option<i64> {
    chrono::DateTime::parse_from_rfc3339(iso)
        .ok()
        .map(|dt| dt.timestamp_millis())
        .or_else(|| {
            chrono::NaiveDateTime::parse_from_str(iso, "%Y-%m-%dT%H:%M:%SZ")
                .ok()
                .map(|dt| dt.and_utc().timestamp_millis())
        })
}
