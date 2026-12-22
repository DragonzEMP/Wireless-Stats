import type { DeviceStatus, HistoryPoint, HistoryRange } from "../types/device";

const RANGE_MS: Record<HistoryRange, number> = {
  "24h": 24 * 3600_000,
  "7d": 7 * 24 * 3600_000,
  "30d": 30 * 24 * 3600_000,
};

export function emptyHistory(): Record<HistoryRange, HistoryPoint[]> {
  return { "24h": [], "7d": [], "30d": [] };
}

export function mergeHistoryRows(
  devices: DeviceStatus[],
  history: Record<string, Record<HistoryRange, HistoryPoint[]>>,
  range: HistoryRange,
): Array<Record<string, string | number | null>> {
  const cutoff = Date.now() - RANGE_MS[range];
  const stamps = new Set<string>();
  for (const device of devices) {
    for (const point of history[device.key]?.[range] ?? []) {
      if (new Date(point.t).getTime() >= cutoff) stamps.add(point.t);
    }
  }
  const ordered = [...stamps].sort();
  return ordered.map((stamp) => {
    const row: Record<string, string | number | null> = {
      t: stamp,
      label:
        range === "24h"
          ? new Date(stamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
          : new Date(stamp).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    };
    for (const device of devices) {
      const points = history[device.key]?.[range] ?? [];
      const match = [...points].reverse().find((point) => point.t <= stamp);
      row[device.key] = match?.percent ?? null;
    }
    return row;
  });
}
