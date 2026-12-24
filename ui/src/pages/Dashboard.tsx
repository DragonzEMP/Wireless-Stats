import { motion } from "framer-motion";
import { DeviceCard } from "../components/DeviceCard";
import { useAppStore } from "../store/app-store";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "connected", label: "Connected" },
  { id: "low", label: "Low" },
  { id: "charging", label: "Charging" },
] as const;

export function Dashboard() {
  const { devices, visibleDevices, filter, setFilter, settings, prefsFor, refreshNow } = useAppStore();
  const meter = settings.meterStyle || "ring";
  const connected = devices.filter((d) => d.connected).length;
  const charging = devices.filter((d) => d.connected && d.charging).length;
  const low = devices.filter((d) => {
    const warn = prefsFor(d.key).warnLevel || settings.defaultWarnLevel;
    return d.connected && !d.charging && d.percent >= 0 && d.percent <= warn;
  }).length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Overview</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Device batteries</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Summary label="Connected" value={connected} />
          <Summary label="Low" value={low} tone="low" />
          <Summary label="Charging" value={charging} tone="charge" />
          <button type="button" className="pill" onClick={() => void refreshNow()}>
            Refresh now
          </button>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`pill ${filter === item.id ? "active" : ""}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <motion.div
        layout
        className={
          meter === "minimal"
            ? "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4"
            : "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        }
      >
        {visibleDevices.map((device) => (
          <DeviceCard key={device.key} device={device} />
        ))}
      </motion.div>
      {visibleDevices.length === 0 ? (
        <div className="card mt-4 text-sm text-zinc-400">No devices match this filter.</div>
      ) : null}
    </div>
  );
}

function Summary({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "low" | "charge";
}) {
  const color = tone === "low" ? "text-rose-300" : tone === "charge" ? "text-sky-300" : "text-main";
  return (
    <div className="card min-w-[108px] px-4 py-3">
      <div className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</div>
      <div className={`tabular mt-1 text-2xl font-semibold ${color}`}>{value}</div>
    </div>
  );
}
