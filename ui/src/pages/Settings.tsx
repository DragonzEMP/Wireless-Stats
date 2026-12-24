import { ACCENTS, METER_STYLES, THEMES, type AccentId, type MeterStyle, type ThemeId } from "../types/device";
import { ACCENT_HEX, useAppStore } from "../store/app-store";

const INTERVALS = [30, 60, 120, 300, 600];

export function SettingsPage() {
  const { settings, updateSettings, devices, prefsFor, updatePrefs } = useAppStore();

  return (
    <div className="max-w-2xl">
      <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Preferences</p>
      <h1 className="mt-1 mb-6 text-3xl font-semibold tracking-tight">Settings</h1>

      <section className="card mb-4 space-y-4">
        <h2 className="text-sm font-medium">Polling</h2>
        <label className="block text-xs text-zinc-400">
          Check battery every
          <select
            className="field mt-1"
            value={settings.pollIntervalSeconds}
            onChange={(e) => updateSettings({ pollIntervalSeconds: Number(e.target.value) })}
          >
            {INTERVALS.map((seconds) => (
              <option key={seconds} value={seconds}>
                {seconds < 60 ? `${seconds} seconds` : `${seconds / 60} minute${seconds === 60 ? "" : "s"}`}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center justify-between text-sm text-zinc-300">
          Use demo poller
          <input
            type="checkbox"
            checked={settings.useDemoPoller}
            onChange={(e) => updateSettings({ useDemoPoller: e.target.checked })}
          />
        </label>
        <p className="text-xs text-zinc-500">
          Demo mode runs the sidecar without talking to hardware. Leave it off to poll real devices.
        </p>
      </section>

      <section className="card mb-4 space-y-4">
        <h2 className="text-sm font-medium">Notifications</h2>
        <Slider
          label={`Default low-battery alert (${settings.defaultAlertThreshold}%)`}
          min={5}
          max={40}
          value={settings.defaultAlertThreshold}
          onChange={(defaultAlertThreshold) => updateSettings({ defaultAlertThreshold })}
        />
        <Slider
          label={`Default red warning level (${settings.defaultWarnLevel}%)`}
          min={5}
          max={50}
          value={settings.defaultWarnLevel}
          onChange={(defaultWarnLevel) => updateSettings({ defaultWarnLevel })}
        />
        <label className="flex items-center justify-between text-sm text-zinc-300">
          Notify when fully charged
          <input
            type="checkbox"
            checked={settings.chargedAlert}
            onChange={(e) => updateSettings({ chargedAlert: e.target.checked })}
          />
        </label>
      </section>

      <section className="card mb-4 space-y-4">
        <h2 className="text-sm font-medium">Startup & appearance</h2>
        <label className="flex items-center justify-between text-sm text-zinc-300">
          Launch at startup
          <input
            type="checkbox"
            checked={settings.launchAtStartup}
            onChange={(e) => updateSettings({ launchAtStartup: e.target.checked })}
          />
        </label>
        <label className="flex items-center justify-between text-sm text-zinc-300">
          Show taskbar strip
          <input
            type="checkbox"
            checked={settings.showTaskbarStrip}
            onChange={(e) => updateSettings({ showTaskbarStrip: e.target.checked })}
          />
        </label>
        {devices.length ? (
          <div className="space-y-2">
            <div className="text-xs text-zinc-400">Devices on the strip</div>
            {devices.map((device) => (
              <label key={device.key} className="flex items-center justify-between text-sm text-zinc-300">
                {device.name}
                <input
                  type="checkbox"
                  checked={prefsFor(device.key).showOnStrip}
                  onChange={(e) => updatePrefs(device.key, { showOnStrip: e.target.checked })}
                />
              </label>
            ))}
          </div>
        ) : null}
        <div>
          <div className="mb-2 text-xs text-zinc-400">Dashboard theme</div>
          <div className="theme-grid">
            {THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className={`theme-card ${settings.theme === theme.id ? "active" : ""}`}
                onClick={() => updateSettings({ theme: theme.id as ThemeId })}
              >
                <span className="theme-swatch" style={{ background: theme.swatch }} />
                <span className="text-sm font-medium">{theme.label}</span>
                <span className="text-xs text-zinc-500">{theme.hint}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-xs text-zinc-400">Meter style</div>
          <div className="theme-grid">
            {METER_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                className={`theme-card ${settings.meterStyle === style.id ? "active" : ""}`}
                onClick={() => updateSettings({ meterStyle: style.id as MeterStyle })}
              >
                <span className={`meter-preview meter-preview-${style.id}`} aria-hidden />
                <span className="text-sm font-medium">{style.label}</span>
                <span className="text-xs text-zinc-500">{style.hint}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-xs text-zinc-400">Theme accent</div>
          <div className="flex gap-2">
            {ACCENTS.map((accent) => (
              <button
                key={accent}
                type="button"
                aria-label={accent}
                className={`h-8 w-8 rounded-full border ${settings.accent === accent ? "border-white" : "border-white/10"}`}
                style={{ background: ACCENT_HEX[accent] }}
                onClick={() => updateSettings({ accent: accent as AccentId })}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="card space-y-2">
        <h2 className="text-sm font-medium">About</h2>
        <p className="text-sm text-zinc-400">
          Wireless Monitor is a redesigned dashboard for wireless device batteries. The desktop app polls
          hardware through the native sidecar and stores history in Local AppData.
        </p>
        <p className="text-sm text-zinc-400">
          Licensed under GPL-3.0-or-later. Device protocol work is derived from BatteryHub, which is also
          GPL-3.0-or-later. Source must remain available with any distributed build.
        </p>
      </section>
    </div>
  );
}

function Slider({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-xs text-zinc-400">
      {label}
      <input
        className="mt-2 w-full"
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
