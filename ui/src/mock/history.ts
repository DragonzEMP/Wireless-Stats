import type { ChargingSession, HistoryPoint, HistoryRange } from "../types/device";

function isoHoursAgo(hours: number, from = Date.now()): string {
  return new Date(from - hours * 3600_000).toISOString();
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function series(
  hours: number,
  stepHours: number,
  current: number,
  drainPerHour: number,
  charges: Array<{ atHour: number; to: number }>,
  gaps: Array<{ fromHour: number; toHour: number }> = [],
): HistoryPoint[] {
  const steps = Math.round(hours / stepHours);
  const points: HistoryPoint[] = [];
  let level = clamp(current + drainPerHour * hours * 0.42);

  for (let i = steps; i >= 0; i -= 1) {
    const hour = i * stepHours;
    const inGap = gaps.some((g) => hour <= g.fromHour && hour >= g.toHour);
    const charge = charges.find((c) => Math.abs(c.atHour - hour) <= stepHours / 2);
    if (charge) {
      level = charge.to;
    } else if (i !== steps) {
      level = clamp(level - drainPerHour * stepHours);
    }
    points.push({
      t: isoHoursAgo(hour),
      percent: inGap ? null : clamp(level),
      charging: Boolean(charge),
    });
  }

  const last = points[points.length - 1];
  if (last && last.percent != null) {
    last.percent = clamp(current);
  }
  return points;
}

export const HISTORY: Record<string, Record<HistoryRange, HistoryPoint[]>> = {
  "mouse-gpx2": {
    "24h": series(24, 0.5, 86, 3.4, [{ atHour: 1.5, to: 86 }]),
    "7d": series(24 * 7, 3, 86, 2.8, [
      { atHour: 18, to: 100 },
      { atHour: 70, to: 98 },
      { atHour: 130, to: 100 },
    ]),
    "30d": series(24 * 30, 8, 86, 2.4, [
      { atHour: 20, to: 100 },
      { atHour: 90, to: 97 },
      { atHour: 180, to: 100 },
      { atHour: 310, to: 99 },
      { atHour: 480, to: 100 },
    ]),
  },
  "headset-xm5": {
    "24h": series(24, 0.5, 74, 0.7, []),
    "7d": series(24 * 7, 3, 74, 0.55, [{ atHour: 96, to: 100 }]),
    "30d": series(24 * 30, 8, 74, 0.5, [
      { atHour: 110, to: 100 },
      { atHour: 280, to: 100 },
      { atHour: 500, to: 100 },
    ]),
  },
  "buds-galaxy": {
    "24h": series(24, 0.5, 61, 2.1, [{ atHour: 9, to: 100 }]),
    "7d": series(24 * 7, 3, 61, 1.8, [
      { atHour: 12, to: 100 },
      { atHour: 60, to: 100 },
      { atHour: 118, to: 100 },
    ]),
    "30d": series(24 * 30, 8, 61, 1.6, [
      { atHour: 30, to: 100 },
      { atHour: 140, to: 100 },
      { atHour: 260, to: 100 },
      { atHour: 410, to: 100 },
    ]),
  },
  "keyboard-k2he": {
    "24h": series(24, 0.5, 14, 0.6, []),
    "7d": series(24 * 7, 3, 14, 0.45, []),
    "30d": series(24 * 30, 8, 14, 0.4, [{ atHour: 520, to: 100 }]),
  },
  "pad-xbox": {
    "24h": series(24, 0.5, 41, 0.9, [], [{ fromHour: 3, toHour: 0 }]),
    "7d": series(24 * 7, 3, 41, 0.7, [{ atHour: 40, to: 100 }], [{ fromHour: 3, toHour: 0 }]),
    "30d": series(
      24 * 30,
      8,
      41,
      0.6,
      [
        { atHour: 80, to: 100 },
        { atHour: 240, to: 100 },
      ],
      [{ fromHour: 3, toHour: 0 }],
    ),
  },
  "pad-dualsense": {
    "24h": series(24, 0.5, 100, 1.1, [{ atHour: 2, to: 100 }]),
    "7d": series(24 * 7, 3, 100, 0.9, [{ atHour: 84, to: 100 }]),
    "30d": series(24 * 30, 8, 100, 0.8, [
      { atHour: 100, to: 100 },
      { atHour: 300, to: 100 },
      { atHour: 540, to: 100 },
    ]),
  },
};

export const CHARGING_SESSIONS: ChargingSession[] = [
  {
    id: "s1",
    deviceKey: "mouse-gpx2",
    deviceName: "G Pro X Superlight 2",
    startedAt: isoHoursAgo(1.6),
    endedAt: null,
    startPercent: 38,
    endPercent: 86,
  },
  {
    id: "s2",
    deviceKey: "buds-galaxy",
    deviceName: "Galaxy Buds3 Pro",
    startedAt: isoHoursAgo(9.4),
    endedAt: isoHoursAgo(8.1),
    startPercent: 22,
    endPercent: 100,
  },
  {
    id: "s3",
    deviceKey: "headset-xm5",
    deviceName: "WH-1000XM5",
    startedAt: isoHoursAgo(96),
    endedAt: isoHoursAgo(93.5),
    startPercent: 18,
    endPercent: 100,
  },
  {
    id: "s4",
    deviceKey: "pad-xbox",
    deviceName: "Xbox Wireless Controller",
    startedAt: isoHoursAgo(40),
    endedAt: isoHoursAgo(37.2),
    startPercent: 11,
    endPercent: 100,
  },
  {
    id: "s5",
    deviceKey: "pad-dualsense",
    deviceName: "DualSense Wireless Controller",
    startedAt: isoHoursAgo(84),
    endedAt: isoHoursAgo(81),
    startPercent: 27,
    endPercent: 100,
  },
  {
    id: "s6",
    deviceKey: "keyboard-k2he",
    deviceName: "Keychron K2 HE",
    startedAt: isoHoursAgo(520),
    endedAt: isoHoursAgo(512),
    startPercent: 8,
    endPercent: 100,
  },
];
