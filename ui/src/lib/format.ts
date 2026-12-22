import type { DeviceStatus, EtaKind } from "../types/device";

export function displayName(device: DeviceStatus, nickname?: string): string {
  const trimmed = nickname?.trim();
  return trimmed ? trimmed : device.name;
}

export function formatPercent(percent: number): string {
  if (percent < 0) return "—";
  return `${percent}%`;
}

export function formatEta(minutes: number | null, kind: EtaKind | null): string | null {
  if (minutes == null || kind == null || minutes < 0) return null;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (kind === "to_full" && minutes === 0) return "Fully charged";
  const span =
    hours > 0 && mins > 0
      ? `${hours}h ${mins}m`
      : hours > 0
        ? `${hours}h`
        : `${mins}m`;
  return kind === "to_full" ? `Full in ${span}` : `~${span} left`;
}

export function formatRelative(iso: string | null, now = Date.now()): string {
  if (!iso) return "Unknown";
  const then = new Date(iso).getTime();
  const delta = Math.max(0, now - then);
  const minutes = Math.round(delta / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function healthPercent(device: DeviceStatus): number | null {
  if (!device.hasCapacity || !device.designCapacityMwh || !device.fullChargeCapacityMwh) {
    return null;
  }
  return Math.round((device.fullChargeCapacityMwh / device.designCapacityMwh) * 100);
}

export function transportLabel(transport: DeviceStatus["transport"]): string {
  switch (transport) {
    case "2.4ghz":
      return "2.4 GHz";
    case "bluetooth":
      return "BT";
    case "ble":
      return "BLE";
    case "usb":
      return "USB";
    default:
      return "HID";
  }
}

export function kindLabel(kind: DeviceStatus["kind"]): string {
  switch (kind) {
    case "mouse":
      return "Mouse";
    case "headset":
      return "Headset";
    case "keyboard":
      return "Keyboard";
    case "gamepad":
      return "Controller";
    case "speaker":
      return "Speaker";
    case "phone":
      return "Phone";
    case "microphone":
      return "Microphone";
    case "touchpad":
      return "Touchpad";
    default:
      return "Device";
  }
}
