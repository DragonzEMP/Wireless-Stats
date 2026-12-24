import { motion } from "framer-motion";
import type { HistoryPoint, MeterStyle } from "../types/device";
import { BatteryRing } from "./BatteryRing";
import { Sparkline } from "./Sparkline";

interface BatteryMeterProps {
  style: MeterStyle;
  percent: number;
  charging?: boolean;
  low?: boolean;
  dim?: boolean;
  size?: "card" | "detail";
  spark?: HistoryPoint[];
}

function tone(charging: boolean, low: boolean) {
  return charging ? "#38bdf8" : low ? "#fb7185" : "var(--accent)";
}

function knownValue(percent: number) {
  const known = percent >= 0;
  return { known, value: known ? Math.max(0, Math.min(100, percent)) : 0 };
}

export function BatteryMeter({
  style,
  percent,
  charging = false,
  low = false,
  dim = false,
  size = "card",
  spark = [],
}: BatteryMeterProps) {
  const { known, value } = knownValue(percent);
  const color = tone(charging, low);
  const detail = size === "detail";

  if (style === "segmented") {
    const blocks = 10;
    const filled = known ? Math.round((value / 100) * blocks) : 0;
    return (
      <div className={`meter-segmented ${detail ? "is-detail" : ""} ${dim ? "is-dim" : ""}`}>
        <div className="meter-segmented-track" aria-hidden>
          {Array.from({ length: blocks }, (_, i) => (
            <motion.span
              key={i}
              className={`meter-seg ${i < filled ? "on" : ""}`}
              style={{ background: i < filled ? color : "var(--ring-track)" }}
              initial={{ opacity: 0.35, scaleY: 0.7 }}
              animate={{ opacity: 1, scaleY: 1 }}
              transition={{ delay: i * 0.03, duration: 0.28 }}
            />
          ))}
        </div>
        <div className={`tabular meter-segmented-value ${dim ? "text-zinc-400" : "text-main"}`}>
          {known ? value : "—"}
          {known ? <span>%</span> : null}
        </div>
      </div>
    );
  }

  if (style === "capsule") {
    return (
      <div className={`meter-capsule-wrap ${detail ? "is-detail" : ""} ${dim ? "is-dim" : ""}`}>
        <div className="meter-capsule" aria-hidden>
          <motion.div
            className="meter-capsule-fill"
            style={{ background: `linear-gradient(180deg, ${color}, color-mix(in srgb, ${color} 55%, #0b1220))` }}
            initial={{ height: 0 }}
            animate={{ height: `${known ? value : 0}%` }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <div className={`tabular meter-capsule-value ${dim ? "text-zinc-400" : "text-main"}`}>
          {known ? value : "—"}
          {known ? <span>%</span> : null}
        </div>
      </div>
    );
  }

  if (style === "minimal") {
    return (
      <div className={`meter-minimal ${detail ? "is-detail" : ""} ${dim ? "is-dim" : ""}`}>
        <div className={`tabular meter-minimal-value ${dim ? "text-zinc-400" : "text-main"}`}>
          {known ? value : "—"}
          {known ? <span>%</span> : null}
        </div>
        <div className="meter-minimal-bar" aria-hidden>
          <motion.div
            className="meter-minimal-fill"
            style={{ background: color }}
            initial={{ width: 0 }}
            animate={{ width: `${known ? value : 0}%` }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <div className="meter-minimal-spark">
          <Sparkline points={spark} color={color} />
        </div>
      </div>
    );
  }

  return (
    <BatteryRing
      percent={percent}
      size={detail ? 128 : 92}
      stroke={detail ? 9 : 7}
      charging={charging}
      low={low}
      dim={dim}
    />
  );
}
