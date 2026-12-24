import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HistoryPoint, HistoryRange } from "../types/device";

function tickLabel(iso: string, range: HistoryRange): string {
  const d = new Date(iso);
  if (range === "24h") {
    return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function DrainChart({
  points,
  range,
  color = "var(--accent)",
}: {
  points: HistoryPoint[];
  range: HistoryRange;
  color?: string;
}) {
  const data = points.map((p) => ({
    ...p,
    label: tickLabel(p.t, range),
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="drainFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "var(--chart-tick)", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis domain={[0, 100]} tick={{ fill: "var(--chart-tick)", fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              background: "var(--tooltip)",
              border: "1px solid var(--line)",
              borderRadius: 12,
              color: "var(--text)",
            }}
            formatter={(value) => [`${value ?? "—"}%`, "Battery"]}
          />
          <Area
            type="monotone"
            dataKey="percent"
            stroke={color}
            fill="url(#drainFill)"
            strokeWidth={2}
            connectNulls={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
