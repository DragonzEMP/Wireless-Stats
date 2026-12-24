import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useState } from "react";
import {
  displayName,
  formatEta,
  formatRelative,
  healthPercent,
  kindLabel,
  transportLabel,
} from "../lib/format";
import { resolvedKind, useAppStore } from "../store/app-store";
import type { DeviceKind, HistoryRange } from "../types/device";
import { BatteryMeter } from "./BatteryMeter";
import { ChargeBolt } from "./ChargeBolt";
import { DeviceIcon } from "./DeviceIcon";
import { DrainChart } from "./DrainChart";

const RANGES: HistoryRange[] = ["24h", "7d", "30d"];
const ICON_CHOICES: Array<DeviceKind | "default"> = [
  "default",
  "mouse",
  "headset",
  "keyboard",
  "gamepad",
  "speaker",
];

export function DeviceDetail() {
  const { devices, selectedKey, setSelectedKey, prefsFor, updatePrefs, settings } = useAppStore();
  const device = devices.find((d) => d.key === selectedKey) ?? null;
  const [range, setRange] = useState<HistoryRange>("24h");

  return (
    <AnimatePresence>
      {device ? (
        <>
          <motion.button
            type="button"
            aria-label="Close details"
            className="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedKey(null)}
          />
          <motion.aside
            className="drawer"
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
          >
            <DetailBody
              deviceKey={device.key}
              range={range}
              setRange={setRange}
              onClose={() => setSelectedKey(null)}
              prefsFor={prefsFor}
              updatePrefs={updatePrefs}
              settingsWarn={settings.defaultWarnLevel}
              settingsAlert={settings.defaultAlertThreshold}
            />
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}

function DetailBody({
  deviceKey,
  range,
  setRange,
  onClose,
  prefsFor,
  updatePrefs,
  settingsWarn,
  settingsAlert,
}: {
  deviceKey: string;
  range: HistoryRange;
  setRange: (range: HistoryRange) => void;
  onClose: () => void;
  prefsFor: ReturnType<typeof useAppStore>["prefsFor"];
  updatePrefs: ReturnType<typeof useAppStore>["updatePrefs"];
  settingsWarn: number;
  settingsAlert: number;
}) {
  const { devices, historyFor, settings } = useAppStore();
  const device = devices.find((d) => d.key === deviceKey);
  if (!device) return null;
  const prefs = prefsFor(device.key);
  const kind = resolvedKind(device, prefs);
  const warn = prefs.warnLevel || settingsWarn;
  const low = device.connected && !device.charging && device.percent <= warn;
  const health = healthPercent(device);
  const eta = formatEta(device.etaMinutes, device.etaKind);
  const points = historyFor(device.key, range);

  return (
    <div>
      <div className="mb-5 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/8 bg-white/4">
            <DeviceIcon kind={kind} />
          </div>
          <div>
            <div className="text-lg font-semibold">{displayName(device, prefs.nickname)}</div>
            <div className="text-xs text-zinc-400">
              {kindLabel(kind)} · {transportLabel(device.transport)} · {device.via}
            </div>
          </div>
        </div>
        <button type="button" className="win-btn" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <div className={`card mb-5 ${device.charging ? "glow-charge" : ""} ${low ? "glow-low" : ""}`}>
        <div className={`relative z-10 flex items-center gap-5 ${settings.meterStyle === "capsule" ? "meter-detail-capsule" : ""}`}>
          <BatteryMeter
            style={settings.meterStyle || "ring"}
            percent={device.percent}
            charging={device.charging}
            low={low}
            dim={!device.connected}
            size="detail"
            spark={points}
          />
          <div className="space-y-2">
            {device.connected && device.charging ? <ChargeBolt full={device.full} /> : null}
            {!device.connected ? (
              <div className="text-sm text-zinc-300">
                Last seen {formatRelative(device.lastSeenAt)}
                <div className="tabular text-zinc-500">
                  Last reading {device.percent >= 0 ? `${device.percent}%` : "unknown"}
                </div>
              </div>
            ) : (
              <div className="tabular text-sm text-zinc-300">{eta ?? "No estimate yet"}</div>
            )}
            {device.note ? <p className="max-w-xs text-xs text-zinc-500">{device.note}</p> : null}
          </div>
        </div>
      </div>

      {device.batteries?.length ? (
        <div className="mb-5 grid grid-cols-3 gap-3">
          {device.batteries.map((part) => (
            <div key={part.name} className="card flex flex-col items-center py-4">
              <BatteryMeter
                style={settings.meterStyle || "ring"}
                percent={part.percent}
                charging={part.charging}
                size="card"
              />
              <div className="mt-2 text-xs text-zinc-400">{part.name}</div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-zinc-200">Battery history</h3>
        <div className="flex gap-2">
          {RANGES.map((item) => (
            <button
              key={item}
              type="button"
              className={`pill ${range === item ? "active" : ""}`}
              onClick={() => setRange(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div className="card mb-5">
        <DrainChart points={points} range={range} />
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <Stat label="Drain rate" value={device.drainPercentPerHour != null ? `${device.drainPercentPerHour.toFixed(1)}%/h` : "—"} />
        <Stat label="Battery health" value={health != null ? `${health}%` : "Not reported"} />
        <Stat
          label="Capacity"
          value={
            device.hasCapacity && device.fullChargeCapacityMwh && device.designCapacityMwh
              ? `${device.fullChargeCapacityMwh} / ${device.designCapacityMwh} mWh`
              : "—"
          }
        />
        <Stat label="Alert threshold" value={`${prefs.alertThreshold || settingsAlert}%`} />
      </div>

      <div className="space-y-4">
        <label className="block text-xs text-zinc-400">
          Nickname
          <input
            className="field mt-1"
            value={prefs.nickname}
            maxLength={64}
            placeholder={device.name}
            onChange={(e) => updatePrefs(device.key, { nickname: e.target.value })}
          />
        </label>
        <label className="block text-xs text-zinc-400">
          Alert threshold ({prefs.alertThreshold || settingsAlert}%)
          <input
            className="mt-2 w-full"
            type="range"
            min={5}
            max={40}
            value={prefs.alertThreshold || settingsAlert}
            onChange={(e) => updatePrefs(device.key, { alertThreshold: Number(e.target.value) })}
          />
        </label>
        <label className="block text-xs text-zinc-400">
          Icon override
          <select
            className="field mt-1"
            value={prefs.iconOverride}
            onChange={(e) =>
              updatePrefs(device.key, { iconOverride: e.target.value as DeviceKind | "default" })
            }
          >
            {ICON_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {choice === "default" ? "Use device kind" : kindLabel(choice)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center justify-between text-sm text-zinc-300">
          Hide this device
          <input
            type="checkbox"
            checked={prefs.hidden}
            onChange={(e) => updatePrefs(device.key, { hidden: e.target.checked })}
          />
        </label>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <div className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="tabular mt-1 text-sm font-medium">{value}</div>
    </div>
  );
}
