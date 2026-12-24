export const DEVICE_KINDS = [
  "other",
  "mouse",
  "headset",
  "keyboard",
  "gamepad",
  "phone",
  "microphone",
  "speaker",
  "touchpad",
] as const;

export type DeviceKind = (typeof DEVICE_KINDS)[number];

export const BATTERY_BANDS = ["unreported", "normal", "low", "critical"] as const;
export type BatteryBand = (typeof BATTERY_BANDS)[number];

export const BATTERY_OUTCOMES = [
  "unspecified",
  "reported",
  "cached",
  "sleepReported",
  "noResponse",
  "unavailable",
  "queryFailed",
  "invalidResponse",
  "notYetRead",
  "disconnected",
] as const;
export type BatteryOutcome = (typeof BATTERY_OUTCOMES)[number];

export const READING_STATES = [
  "current",
  "last_known",
  "unknown",
  "disconnected",
] as const;
export type ReadingState = (typeof READING_STATES)[number];

export const CONNECTION_TRANSPORTS = [
  "2.4ghz",
  "bluetooth",
  "ble",
  "usb",
  "unknown",
] as const;
export type ConnectionTransport = (typeof CONNECTION_TRANSPORTS)[number];

export type EtaKind = "to_empty" | "to_full";

export interface BatteryComponent {
  name: string;
  percent: number;
  charging: boolean;
  full: boolean;
}

export interface DeviceStatus {
  key: string;
  name: string;
  via: string;
  transport: ConnectionTransport;
  kind: DeviceKind;
  percent: number;
  detail?: string;
  levelText?: string;
  note?: string;
  charging: boolean;
  full: boolean;
  asleep: boolean;
  connected: boolean;
  millivolts?: number;
  percentFromVoltage?: boolean;
  vid?: number;
  pid?: number;
  unsupported?: boolean;
  batteries?: BatteryComponent[];
  hasCapacity?: boolean;
  designCapacityMwh?: number;
  fullChargeCapacityMwh?: number;
  batteryBand: BatteryBand;
  chargeKnown: boolean;
  outcome: BatteryOutcome;
  readingState: ReadingState;
  lastSeenAt: string | null;
  etaMinutes: number | null;
  etaKind: EtaKind | null;
  drainPercentPerHour: number | null;
  brand: string;
}

export interface DeviceSnapshot {
  generatedAt: string;
  source: "mock" | "poller";
  pollIntervalSeconds: number;
  devices: DeviceStatus[];
}

export interface HistoryPoint {
  t: string;
  percent: number | null;
  charging: boolean;
}

export interface ChargingSession {
  id: string;
  deviceKey: string;
  deviceName: string;
  startedAt: string;
  endedAt: string | null;
  startPercent: number;
  endPercent: number;
}

export type HistoryRange = "24h" | "7d" | "30d";

export interface DevicePrefs {
  nickname: string;
  hidden: boolean;
  alertThreshold: number;
  warnLevel: number;
  iconOverride: DeviceKind | "default";
  showOnStrip: boolean;
}

export interface AppSettings {
  pollIntervalSeconds: number;
  defaultAlertThreshold: number;
  defaultWarnLevel: number;
  chargedAlert: boolean;
  launchAtStartup: boolean;
  accent: AccentId;
  useDemoPoller: boolean;
  showTaskbarStrip: boolean;
  theme: ThemeId;
  meterStyle: MeterStyle;
}

export const ACCENTS = ["ice", "mint", "amber", "violet"] as const;
export type AccentId = (typeof ACCENTS)[number];

export const THEMES = [
  {
    id: "obsidian",
    label: "Obsidian",
    hint: "Matte zinc dark with translucent borders",
    swatch: "linear-gradient(135deg, #07080a, #14171d 55%, #7dd3fc)",
  },
  {
    id: "midnight",
    label: "Midnight Glass",
    hint: "Deep navy frost with cyan accents",
    swatch: "linear-gradient(135deg, #07111f, #0b1a2e 50%, #38bdf8)",
  },
  {
    id: "nord",
    label: "Nord Frost",
    hint: "Arctic slate with ice-blue highlights",
    swatch: "linear-gradient(135deg, #2e3440, #3b4252 50%, #88c0d0)",
  },
  {
    id: "light",
    label: "Clean Light",
    hint: "High-contrast daytime light mode",
    swatch: "linear-gradient(135deg, #f4f6f8, #ffffff 50%, #0284c7)",
  },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];

export const METER_STYLES = [
  {
    id: "ring",
    label: "Ring",
    hint: "Circular animated gauge",
  },
  {
    id: "segmented",
    label: "Segmented Bar",
    hint: "Hardware-style block segments",
  },
  {
    id: "capsule",
    label: "Vertical Capsule",
    hint: "Side fill pill with bold percent",
  },
  {
    id: "minimal",
    label: "Minimal Strip",
    hint: "Compact bar, number, and sparkline",
  },
] as const;
export type MeterStyle = (typeof METER_STYLES)[number]["id"];
