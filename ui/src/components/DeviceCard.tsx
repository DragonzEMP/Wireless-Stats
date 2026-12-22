import { motion } from "framer-motion";
import { displayName, formatEta, formatPercent, formatRelative, transportLabel } from "../lib/format";
import { resolvedKind, useAppStore } from "../store/app-store";
import type { DeviceStatus } from "../types/device";
import { BatteryRing } from "./BatteryRing";
import { ChargeBolt } from "./ChargeBolt";
import { DeviceIcon } from "./DeviceIcon";
import { Sparkline } from "./Sparkline";

export function DeviceCard({ device }: { device: DeviceStatus }) {
  const { prefsFor, setSelectedKey, settings, historyFor } = useAppStore();
  const prefs = prefsFor(device.key);
  const kind = resolvedKind(device, prefs);
  const warn = prefs.warnLevel || settings.defaultWarnLevel;
  const low = device.connected && !device.charging && device.percent >= 0 && device.percent <= warn;
  const dim = !device.connected || device.readingState !== "current";
  const eta = formatEta(device.etaMinutes, device.etaKind);
  const spark = historyFor(device.key, "24h");

  return (
    <motion.button
      layout
      type="button"
      onClick={() => setSelectedKey(device.key)}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      className={`card w-full cursor-pointer text-left ${device.charging && device.connected ? "glow-charge" : ""} ${low ? "glow-low" : ""} ${dim ? "opacity-80" : ""}`}
    >
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl border border-white/8 bg-white/4 text-zinc-200">
            <DeviceIcon kind={kind} />
          </div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight">{displayName(device, prefs.nickname)}</div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-400">
              <span className="rounded-full border border-white/8 px-2 py-0.5">{transportLabel(device.transport)}</span>
              <span>{device.brand}</span>
            </div>
          </div>
        </div>
        {device.connected && device.charging ? <ChargeBolt full={device.full} /> : null}
        {low ? (
          <span className="rounded-full bg-rose-400/12 px-2 py-0.5 text-[11px] font-medium text-rose-300">Low</span>
        ) : null}
      </div>

      <div className="relative z-10 mt-5 flex items-center justify-between gap-4">
        <BatteryRing percent={device.percent} charging={device.charging} low={low} dim={dim} />
        <div className="flex min-w-0 flex-1 flex-col items-end gap-2">
          {device.batteries?.length ? (
            <div className="flex gap-2 text-[11px] text-zinc-400">
              {device.batteries.map((part) => (
                <span key={part.name} className="tabular">
                  {part.name[0]} {part.percent}%
                </span>
              ))}
            </div>
          ) : null}
          <div className="tabular text-right text-xs text-zinc-400">
            {!device.connected
              ? device.percent >= 0
                ? `Last seen ${formatRelative(device.lastSeenAt)} · ${formatPercent(device.percent)}`
                : "No reading yet"
              : eta ?? "Estimating…"}
          </div>
        </div>
      </div>
      <div className="relative z-10 mt-4">
        <Sparkline points={spark} color={low ? "#fb7185" : device.charging ? "#38bdf8" : "var(--accent)"} />
      </div>
    </motion.button>
  );
}
