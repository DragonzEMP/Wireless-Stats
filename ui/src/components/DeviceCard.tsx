import { motion } from "framer-motion";
import { displayName, formatEta, formatPercent, formatRelative, transportLabel } from "../lib/format";
import { resolvedKind, useAppStore } from "../store/app-store";
import type { DeviceStatus } from "../types/device";
import { BatteryMeter } from "./BatteryMeter";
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
  const meter = settings.meterStyle || "ring";
  const status = !device.connected
    ? device.percent >= 0
      ? `Last seen ${formatRelative(device.lastSeenAt)} · ${formatPercent(device.percent)}`
      : "No reading yet"
    : eta ?? "Estimating…";

  return (
    <motion.button
      layout
      type="button"
      onClick={() => setSelectedKey(device.key)}
      whileHover={{ y: meter === "minimal" ? -2 : -4 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      className={`card meter-card meter-style-${meter} w-full cursor-pointer text-left ${device.charging && device.connected ? "glow-charge" : ""} ${low ? "glow-low" : ""} ${dim ? "opacity-80" : ""}`}
    >
      {meter === "capsule" ? (
        <div className="relative z-10 meter-capsule-card">
          <BatteryMeter style="capsule" percent={device.percent} charging={device.charging} low={low} dim={dim} spark={spark} />
          <div className="min-w-0 flex-1">
            <CardHeader device={device} kind={kind} nickname={prefs.nickname} charging={device.charging} low={low} />
            <div className="mt-4 flex items-end justify-between gap-3">
              <div className="tabular text-xs text-zinc-400">{status}</div>
              {device.batteries?.length ? <BatteryParts device={device} /> : null}
            </div>
            <div className="mt-3">
              <Sparkline points={spark} color={low ? "#fb7185" : device.charging ? "#38bdf8" : "var(--accent)"} />
            </div>
          </div>
        </div>
      ) : meter === "minimal" ? (
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="grid h-8 w-8 place-items-center rounded-xl border border-white/8 bg-white/4 text-zinc-200">
                <DeviceIcon kind={kind} />
              </div>
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold tracking-tight">{displayName(device, prefs.nickname)}</div>
                <div className="truncate text-[11px] text-zinc-400">
                  {transportLabel(device.transport)} · {device.brand}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {device.connected && device.charging ? <ChargeBolt full={device.full} /> : null}
              {low ? <span className="rounded-full bg-rose-400/12 px-2 py-0.5 text-[11px] font-medium text-rose-300">Low</span> : null}
            </div>
          </div>
          <div className="mt-3">
            <BatteryMeter style="minimal" percent={device.percent} charging={device.charging} low={low} dim={dim} spark={spark} />
          </div>
        </div>
      ) : (
        <>
          <CardHeader device={device} kind={kind} nickname={prefs.nickname} charging={device.charging} low={low} />
          <div className={`relative z-10 mt-5 ${meter === "segmented" ? "meter-segmented-card" : "flex items-center justify-between gap-4"}`}>
            <BatteryMeter style={meter} percent={device.percent} charging={device.charging} low={low} dim={dim} spark={spark} />
            {meter === "ring" ? (
              <div className="flex min-w-0 flex-1 flex-col items-end gap-2">
                {device.batteries?.length ? <BatteryParts device={device} /> : null}
                <div className="tabular text-right text-xs text-zinc-400">{status}</div>
              </div>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-3">
                {device.batteries?.length ? <BatteryParts device={device} /> : <span />}
                <div className="tabular text-right text-xs text-zinc-400">{status}</div>
              </div>
            )}
          </div>
          <div className="relative z-10 mt-4">
            <Sparkline points={spark} color={low ? "#fb7185" : device.charging ? "#38bdf8" : "var(--accent)"} />
          </div>
        </>
      )}
    </motion.button>
  );
}

function CardHeader({
  device,
  kind,
  nickname,
  charging,
  low,
}: {
  device: DeviceStatus;
  kind: ReturnType<typeof resolvedKind>;
  nickname: string;
  charging: boolean;
  low: boolean;
}) {
  return (
    <div className="relative z-10 flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-2xl border border-white/8 bg-white/4 text-zinc-200">
          <DeviceIcon kind={kind} />
        </div>
        <div>
          <div className="text-[15px] font-semibold tracking-tight">{displayName(device, nickname)}</div>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-400">
            <span className="rounded-full border border-white/8 px-2 py-0.5">{transportLabel(device.transport)}</span>
            <span>{device.brand}</span>
          </div>
        </div>
      </div>
      {device.connected && charging ? <ChargeBolt full={device.full} /> : null}
      {low ? (
        <span className="rounded-full bg-rose-400/12 px-2 py-0.5 text-[11px] font-medium text-rose-300">Low</span>
      ) : null}
    </div>
  );
}

function BatteryParts({ device }: { device: DeviceStatus }) {
  return (
    <div className="flex gap-2 text-[11px] text-zinc-400">
      {device.batteries?.map((part) => (
        <span key={part.name} className="tabular">
          {part.name[0]} {part.percent}%
        </span>
      ))}
    </div>
  );
}
