import type {
  AppSettings,
  ChargingSession,
  DevicePrefs,
  DeviceSnapshot,
  HistoryPoint,
  HistoryRange,
} from "../types/device";

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function windowAction(
  action: "minimize" | "toggleMaximize" | "close" | "startDragging",
): Promise<void> {
  if (!isTauri()) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  const win = getCurrentWindow();
  if (action === "minimize") await win.minimize();
  if (action === "toggleMaximize") await win.toggleMaximize();
  if (action === "close") await win.close();
  if (action === "startDragging") await win.startDragging();
}

export interface HistoryBundle {
  history: Record<string, Record<HistoryRange, HistoryPoint[]>>;
  sessions: ChargingSession[];
}

export interface AppStatePayload {
  settings: AppSettings;
  prefs: Record<string, DevicePrefs>;
  snapshot: DeviceSnapshot;
  history: HistoryBundle;
  pollerPath: string | null;
  demoFallback: boolean;
}

export async function invokeCommand<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(command, args);
}

export async function listenEvent<T>(
  event: string,
  handler: (payload: T) => void,
): Promise<() => void> {
  const { listen } = await import("@tauri-apps/api/event");
  const unlisten = await listen<T>(event, (message) => handler(message.payload));
  return unlisten;
}
