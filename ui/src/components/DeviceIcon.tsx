import {
  Gamepad2,
  Headphones,
  Keyboard,
  Mouse,
  Smartphone,
  Speaker,
  Mic,
  Tablet,
  BatteryMedium,
} from "lucide-react";
import type { DeviceKind } from "../types/device";

export function DeviceIcon({ kind, size = 18 }: { kind: DeviceKind; size?: number }) {
  const props = { size, strokeWidth: 1.7 };
  switch (kind) {
    case "mouse":
      return <Mouse {...props} />;
    case "headset":
      return <Headphones {...props} />;
    case "keyboard":
      return <Keyboard {...props} />;
    case "gamepad":
      return <Gamepad2 {...props} />;
    case "phone":
      return <Smartphone {...props} />;
    case "speaker":
      return <Speaker {...props} />;
    case "microphone":
      return <Mic {...props} />;
    case "touchpad":
      return <Tablet {...props} />;
    default:
      return <BatteryMedium {...props} />;
  }
}
