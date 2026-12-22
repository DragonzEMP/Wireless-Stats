import { motion } from "framer-motion";

interface BatteryRingProps {
  percent: number;
  size?: number;
  stroke?: number;
  charging?: boolean;
  low?: boolean;
  dim?: boolean;
  label?: string;
}

export function BatteryRing({
  percent,
  size = 92,
  stroke = 7,
  charging = false,
  low = false,
  dim = false,
  label,
}: BatteryRingProps) {
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const known = percent >= 0;
  const value = known ? Math.max(0, Math.min(100, percent)) : 0;
  const color = charging ? "#38bdf8" : low ? "#fb7185" : "var(--accent)";

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(255 255 255 / 0.08)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - (circ * value) / 100 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          opacity={dim ? 0.45 : 1}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className={`tabular text-lg font-semibold ${dim ? "text-zinc-400" : "text-white"}`}>
          {known ? `${value}` : "—"}
          {known ? <span className="text-[11px] text-zinc-400">%</span> : null}
        </div>
        {label ? <div className="absolute bottom-3 text-[10px] uppercase tracking-wide text-zinc-500">{label}</div> : null}
      </div>
    </div>
  );
}
