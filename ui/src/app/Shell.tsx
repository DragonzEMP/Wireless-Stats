import { Activity, LayoutGrid, Settings } from "lucide-react";
import { useEffect } from "react";
import { DeviceDetail } from "../components/DeviceDetail";
import { Dashboard } from "../pages/Dashboard";
import { HistoryPage } from "../pages/History";
import { SettingsPage } from "../pages/Settings";
import { ACCENT_HEX, THEME_WINDOW_BG, useAppStore } from "../store/app-store";
import { isTauri } from "../lib/tauri";
import { TitleBar } from "./TitleBar";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "history", label: "History", icon: Activity },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

export function Shell() {
  const { page, setPage, settings, source } = useAppStore();

  useEffect(() => {
    const theme = settings.theme || "obsidian";
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.meter = settings.meterStyle || "ring";
    document.documentElement.style.colorScheme = theme === "light" ? "light" : "dark";
    const accent = ACCENT_HEX[settings.accent];
    document.documentElement.style.setProperty("--accent", accent);
    document.documentElement.style.setProperty("--accent-soft", `${accent}29`);
    if (!isTauri()) return;
    void import("@tauri-apps/api/window").then(({ getCurrentWindow }) => {
      const win = getCurrentWindow();
      void win.setTheme(theme === "light" ? "light" : "dark");
      void win.setBackgroundColor(THEME_WINDOW_BG[theme] ?? THEME_WINDOW_BG.obsidian);
    });
  }, [settings.accent, settings.theme, settings.meterStyle]);

  return (
    <div className="app-shell">
      <TitleBar />
      <div className="workspace">
        <nav className="sidebar">
          <div className="mb-3 px-2 text-[11px] uppercase tracking-[0.16em] text-zinc-500">Monitor</div>
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${page === item.id ? "active" : ""}`}
                onClick={() => setPage(item.id)}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
          <div className="mt-auto px-2 pt-6 text-[11px] leading-5 text-zinc-600">
            {source === "poller"
              ? "Live hardware polling."
              : source === "demo"
                ? "Demo poller is running."
                : "Previewing mock devices."}
          </div>
        </nav>
        <main className="main">
          {page === "dashboard" ? <Dashboard /> : null}
          {page === "history" ? <HistoryPage /> : null}
          {page === "settings" ? <SettingsPage /> : null}
        </main>
      </div>
      <DeviceDetail />
    </div>
  );
}
