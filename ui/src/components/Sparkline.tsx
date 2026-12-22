import type { HistoryPoint } from "../types/device";

export function Sparkline({ points, color }: { points: HistoryPoint[]; color: string }) {
  const values = points.map((p) => p.percent).filter((n): n is number => n != null);
  if (values.length < 2) {
    return <div className="h-9" />;
  }
  const w = 280;
  const h = 36;
  const d = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = p.percent == null ? h : h - (p.percent / 100) * (h - 4) - 2;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="overflow-visible">
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" opacity="0.95" />
    </svg>
  );
}
