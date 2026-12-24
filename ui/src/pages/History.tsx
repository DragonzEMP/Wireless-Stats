import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { displayName, formatClock } from "../lib/format";
import { mergeHistoryRows } from "../lib/history";
import { useAppStore } from "../store/app-store";
import type { HistoryRange } from "../types/device";

const RANGES: HistoryRange[] = ["24h", "7d", "30d"];
const COLORS = ["#7dd3fc", "#5eead4", "#fbbf24", "#c4b5fd", "#fb7185", "#86efac"];

export function HistoryPage() {
  const { devices, prefsFor, history, sessions } = useAppStore();
  const [range, setRange] = useState<HistoryRange>("24h");

  const data = useMemo(
    () => mergeHistoryRows(devices, history, range),
    [devices, history, range],
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Insights</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">History & comparison</h1>
        </div>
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

      <div className="card mb-6 h-[340px]">
        {data.length === 0 ? (
          <div className="grid h-full place-items-center text-sm text-zinc-500">
            History appears after the first live battery readings.
          </div>
        ) : (
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "var(--chart-tick)", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={28} />
              <YAxis domain={[0, 100]} tick={{ fill: "var(--chart-tick)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--tooltip)",
                  border: "1px solid var(--line)",
                  borderRadius: 12,
                  color: "var(--text)",
                }}
              />
              <Legend />
              {devices.map((device, i) => (
                <Line
                  key={device.key}
                  type="monotone"
                  dataKey={device.key}
                  name={displayName(device, prefsFor(device.key).nickname)}
                  stroke={COLORS[i % COLORS.length]}
                  dot={false}
                  strokeWidth={2}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <h2 className="mb-3 text-sm font-medium text-zinc-200">Recent charging sessions</h2>
      <div className="card overflow-hidden p-0">
        <table className="w-full text-left text-sm">
          <thead className="text-[11px] uppercase tracking-wide text-zinc-500">
            <tr className="border-b border-white/6">
              <th className="px-4 py-3 font-medium">Device</th>
              <th className="px-4 py-3 font-medium">Started</th>
              <th className="px-4 py-3 font-medium">Ended</th>
              <th className="px-4 py-3 font-medium">Change</th>
            </tr>
          </thead>
          <tbody>
            {sessions.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-zinc-500" colSpan={4}>
                  Charging sessions are recorded when a device starts charging.
                </td>
              </tr>
            ) : (
              sessions.map((session) => (
                <tr key={session.id} className="border-b border-white/5 last:border-0">
                  <td className="px-4 py-3">{session.deviceName}</td>
                  <td className="tabular px-4 py-3 text-zinc-400">{formatClock(session.startedAt)}</td>
                  <td className="tabular px-4 py-3 text-zinc-400">
                    {session.endedAt ? formatClock(session.endedAt) : "In progress"}
                  </td>
                  <td className="tabular px-4 py-3">
                    {session.startPercent}% → {session.endPercent}%
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
