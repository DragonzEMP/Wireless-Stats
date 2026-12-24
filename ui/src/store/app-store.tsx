import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CHARGING_SESSIONS, HISTORY } from "../mock/history";
import { mockSnapshot } from "../mock/devices";
import {
  invokeCommand,
  isTauri,
  listenEvent,
  type AppStatePayload,
  type HistoryBundle,
} from "../lib/tauri";
import type {
  AccentId,
  AppSettings,
  ThemeId,
  ChargingSession,
  DeviceKind,
  DevicePrefs,
  DeviceSnapshot,
  DeviceStatus,
  HistoryPoint,
  HistoryRange,
} from "../types/device";

const PREVIEW = import.meta.env.DEV;

function emptySnapshot(): DeviceSnapshot {
  return {
    generatedAt: new Date().toISOString(),
    source: "poller",
    pollIntervalSeconds: 60,
    devices: [],
  };
}

const SETTINGS_KEY = "wireless-monitor.settings";
const PREFS_KEY = "wireless-monitor.prefs";

const DEFAULT_SETTINGS: AppSettings = {
  pollIntervalSeconds: 60,
  defaultAlertThreshold: 20,
  defaultWarnLevel: 15,
  chargedAlert: true,
  launchAtStartup: false,
  accent: "ice",
  useDemoPoller: false,
  showTaskbarStrip: true,
  theme: "obsidian",
  meterStyle: "ring",
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

function defaultPrefs(): DevicePrefs {
  return {
    nickname: "",
    hidden: false,
    alertThreshold: 0,
    warnLevel: 0,
    iconOverride: "default",
    showOnStrip: true,
  };
}

type PageId = "dashboard" | "history" | "settings";
type FilterId = "all" | "connected" | "low" | "charging";
type DataSource = "mock" | "poller" | "demo";

interface AppStore {
  page: PageId;
  setPage: (page: PageId) => void;
  filter: FilterId;
  setFilter: (filter: FilterId) => void;
  devices: DeviceStatus[];
  selectedKey: string | null;
  setSelectedKey: (key: string | null) => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  prefsFor: (key: string) => DevicePrefs;
  updatePrefs: (key: string, patch: Partial<DevicePrefs>) => void;
  visibleDevices: DeviceStatus[];
  historyFor: (key: string, range: HistoryRange) => HistoryPoint[];
  history: Record<string, Record<HistoryRange, HistoryPoint[]>>;
  sessions: ChargingSession[];
  source: DataSource;
  refreshNow: () => Promise<void>;
}

const StoreContext = createContext<AppStore | null>(null);

function sourceFromSnapshot(snapshot: DeviceSnapshot, demo: boolean): DataSource {
  if (demo || snapshot.source === "mock") return isTauri() ? "demo" : "mock";
  return "poller";
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const native = isTauri();
  const boot = useMemo(() => (PREVIEW ? mockSnapshot() : emptySnapshot()), []);
  const [page, setPage] = useState<PageId>("dashboard");
  const [filter, setFilter] = useState<FilterId>("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(() =>
    native ? DEFAULT_SETTINGS : loadJson(SETTINGS_KEY, DEFAULT_SETTINGS),
  );
  const [prefs, setPrefs] = useState<Record<string, DevicePrefs>>(() =>
    native ? {} : loadJson(PREFS_KEY, {}),
  );
  const [devices, setDevices] = useState<DeviceStatus[]>(native || !PREVIEW ? [] : boot.devices);
  const [history, setHistory] = useState<Record<string, Record<HistoryRange, HistoryPoint[]>>>(
    native || !PREVIEW ? {} : HISTORY,
  );
  const [sessions, setSessions] = useState<ChargingSession[]>(
    native || !PREVIEW ? [] : CHARGING_SESSIONS,
  );
  const [source, setSource] = useState<DataSource>(native || !PREVIEW ? "poller" : "mock");

  const applyHistory = useCallback((bundle: HistoryBundle) => {
    setHistory(bundle.history ?? {});
    setSessions(bundle.sessions ?? []);
  }, []);

  useEffect(() => {
    if (!native) return;
    let unlisten: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      const state = await invokeCommand<AppStatePayload>("get_app_state");
      if (cancelled) return;
      setSettings({ ...DEFAULT_SETTINGS, ...state.settings });
      setPrefs(state.prefs ?? {});
      if (state.snapshot?.devices) setDevices(state.snapshot.devices);
      applyHistory(state.history ?? { history: {}, sessions: [] });
      setSource(sourceFromSnapshot(state.snapshot, state.demoFallback || state.settings.useDemoPoller));

      unlisten = await listenEvent<DeviceSnapshot>("snapshot", (snapshot) => {
        setDevices(snapshot.devices ?? []);
        setSource(sourceFromSnapshot(snapshot, snapshot.source === "mock"));
        void invokeCommand<HistoryBundle>("get_history").then(applyHistory).catch(() => undefined);
      });
      const stopSettings = await listenEvent<AppSettings>("settings", (next) => {
        setSettings({ ...DEFAULT_SETTINGS, ...next });
      });
      const stopOpen = await listenEvent("open-dashboard", () => {
        setPage("dashboard");
      });
      const stopPrefs = await listenEvent<Record<string, DevicePrefs>>("prefs", (next) => {
        setPrefs(next ?? {});
      });
      const previous = unlisten;
      unlisten = () => {
        previous?.();
        stopSettings();
        stopPrefs();
        stopOpen();
      };
    })().catch(() => {
      if (!PREVIEW) return;
      setDevices(boot.devices);
      setHistory(HISTORY);
      setSessions(CHARGING_SESSIONS);
      setSource("mock");
    });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [applyHistory, boot.devices, native]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (native) {
          void invokeCommand("save_settings", { settings: next });
        } else {
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
        }
        return next;
      });
    },
    [native],
  );

  const prefsFor = useCallback(
    (key: string) => ({ ...defaultPrefs(), ...prefs[key] }),
    [prefs],
  );

  const updatePrefs = useCallback(
    (key: string, patch: Partial<DevicePrefs>) => {
      setPrefs((prev) => {
        const next = { ...prev, [key]: { ...defaultPrefs(), ...prev[key], ...patch } };
        if (native) {
          void invokeCommand("save_prefs", { prefs: next });
        } else {
          localStorage.setItem(PREFS_KEY, JSON.stringify(next));
        }
        return next;
      });
    },
    [native],
  );

  const refreshNow = useCallback(async () => {
    if (!native) {
      if (PREVIEW) setDevices(mockSnapshot().devices);
      return;
    }
    await invokeCommand("refresh_now");
  }, [native]);

  const visibleDevices = useMemo(() => {
    return devices.filter((device) => {
      const pref = { ...defaultPrefs(), ...prefs[device.key] };
      if (pref.hidden) return false;
      const warn = pref.warnLevel || settings.defaultWarnLevel;
      if (filter === "connected") return device.connected;
      if (filter === "charging") return device.connected && device.charging;
      if (filter === "low") {
        return device.connected && device.percent >= 0 && device.percent <= warn && !device.charging;
      }
      return true;
    });
  }, [devices, filter, prefs, settings.defaultWarnLevel]);

  const historyFor = useCallback(
    (key: string, range: HistoryRange) => history[key]?.[range] ?? [],
    [history],
  );

  const value = useMemo<AppStore>(
    () => ({
      page,
      setPage,
      filter,
      setFilter,
      devices,
      selectedKey,
      setSelectedKey,
      settings,
      updateSettings,
      prefsFor,
      updatePrefs,
      visibleDevices,
      historyFor,
      history,
      sessions,
      source,
      refreshNow,
    }),
    [
      page,
      filter,
      devices,
      selectedKey,
      settings,
      updateSettings,
      prefsFor,
      updatePrefs,
      visibleDevices,
      historyFor,
      history,
      sessions,
      source,
      refreshNow,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore(): AppStore {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useAppStore must be used within AppStoreProvider");
  return ctx;
}

export function resolvedKind(device: DeviceStatus, prefs: DevicePrefs): DeviceKind {
  return prefs.iconOverride === "default" ? device.kind : prefs.iconOverride;
}

export const ACCENT_HEX: Record<AccentId, string> = {
  ice: "#7dd3fc",
  mint: "#5eead4",
  amber: "#fbbf24",
  violet: "#c4b5fd",
};

export const THEME_WINDOW_BG: Record<ThemeId, string> = {
  obsidian: "#07080a",
  midnight: "#07111f",
  nord: "#2e3440",
  light: "#f4f6f8",
};
