# Wireless Monitor

Windows desktop dashboard for wireless device batteries. It shows live charge for mice, headsets, keyboards, controllers, and other wireless gear, with history, charging sessions, tray alerts, and a taskbar strip.

This project is a redesigned frontend and packaging around the device-protocol work from [krisgfx9/Wireless-Device-Battery-Monitor](https://github.com/krisgfx9/Wireless-Device-Battery-Monitor) (BatteryHub / Wireless Battery). The native poller reuses that GPL-3.0 driver chain. Credit for the original hardware support belongs to that upstream project.

## Features

- Dashboard with per-device cards, four meter styles (Ring, Segmented Bar, Vertical Capsule, Minimal Strip), and charging / low / disconnected states
- Device detail, nicknames, hide/reorder, and icon overrides
- History charts for 24 hours, 7 days, and 30 days, plus charging sessions
- Drain rate and time-to-empty / time-to-full estimates when enough history exists
- Native Windows tray icon, toasts, launch at startup, and a layered taskbar widget
- Four dashboard themes (Obsidian, Midnight Glass, Nord Frost, Clean Light) and four meter styles, saved in Local AppData
- Local persistence in `%LOCALAPPDATA%\WirelessMonitor`
- Demo poller for UI preview without talking to hardware

## Preview the UI

```bat
npm install
npm install --prefix ui
npm run dev
```

Open http://localhost:5173. Browser preview uses mock data.

## Desktop app

Needs Node.js, Rust, and Visual Studio 2022 Build Tools with MSVC and CMake.

```bat
native\build.bat
npm run tauri dev
```

Production installer (Release, system WebView2 runtime):

```bat
npm run tauri build
```

The NSIS setup is written to `src-tauri\target\release\bundle\nsis\`.

The Tauri host starts `battery-poller.exe`, reads NDJSON snapshots, and keeps settings, last-known battery state, history, and charging sessions in Local AppData.

Use **Settings → Use demo poller** to run the sidecar without hardware.

## Layout

- `ui/` — React, Tailwind, Framer Motion, Recharts
- `src-tauri/` — Tauri 2 window, tray, notifications, autostart, poller IPC, taskbar widget host
- `shared/device-schema.json` — `DeviceSnapshot` contract
- `native/` — `battery-poller.exe` sidecar (`--demo`, `--once`, `--interval`, `--dump`)

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).

Upstream: [Wireless Device Battery Monitor](https://github.com/krisgfx9/Wireless-Device-Battery-Monitor) by krisgfx9, also GPL-3.0-or-later.
