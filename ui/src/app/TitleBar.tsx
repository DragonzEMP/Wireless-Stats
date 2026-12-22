import { BatteryCharging, Minus, Square, X } from "lucide-react";
import { windowAction } from "../lib/tauri";
import { useAppStore } from "../store/app-store";

export function TitleBar() {
  const { source } = useAppStore();
  const badge = source === "poller" ? "Live" : source === "demo" ? "Demo" : "Mock";
  return (
    <header
      className="titlebar"
      onMouseDown={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        void windowAction("startDragging");
      }}
    >
      <div className="flex items-center gap-2 text-sm font-medium tracking-tight">
        <span className="grid h-6 w-6 place-items-center rounded-lg bg-white/6 text-[var(--accent)]">
          <BatteryCharging size={14} />
        </span>
        Wireless Monitor
        <span className="rounded-full border border-white/8 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-500">
          {badge}
        </span>
      </div>
      <div className="flex items-center">
        <button type="button" className="win-btn" onClick={() => void windowAction("minimize")} aria-label="Minimize">
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="win-btn"
          onClick={() => void windowAction("toggleMaximize")}
          aria-label="Maximize"
        >
          <Square size={12} />
        </button>
        <button type="button" className="win-btn close" onClick={() => void windowAction("close")} aria-label="Close">
          <X size={14} />
        </button>
      </div>
    </header>
  );
}
