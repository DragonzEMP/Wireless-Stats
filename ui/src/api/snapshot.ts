import { mockSnapshot } from "../mock/devices";
import { invokeCommand, isTauri, type AppStatePayload } from "../lib/tauri";
import type { DeviceSnapshot } from "../types/device";

function emptySnapshot(): DeviceSnapshot {
  return {
    generatedAt: new Date().toISOString(),
    source: "poller",
    pollIntervalSeconds: 60,
    devices: [],
  };
}

export async function loadSnapshot(): Promise<DeviceSnapshot> {
  if (!isTauri()) return import.meta.env.DEV ? mockSnapshot() : emptySnapshot();
  const state = await invokeCommand<AppStatePayload>("get_app_state");
  if (state.snapshot.devices.length) return state.snapshot;
  return import.meta.env.DEV ? mockSnapshot() : emptySnapshot();
}
