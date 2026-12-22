#include "json_out.h"

#include "platform_compat.h"

#include <chrono>
#include <cstdio>
#include <ctime>
#include <sstream>

namespace {

std::string JsonEscape(const std::string& in) {
    std::string out;
    out.reserve(in.size() + 8);
    for (unsigned char ch : in) {
        switch (ch) {
        case '"': out += "\\\""; break;
        case '\\': out += "\\\\"; break;
        case '\b': out += "\\b"; break;
        case '\f': out += "\\f"; break;
        case '\n': out += "\\n"; break;
        case '\r': out += "\\r"; break;
        case '\t': out += "\\t"; break;
        default:
            if (ch < 0x20) {
                char buf[8];
                std::snprintf(buf, sizeof(buf), "\\u%04x", ch);
                out += buf;
            } else {
                out.push_back(static_cast<char>(ch));
            }
        }
    }
    return out;
}

std::string Q(const std::wstring& w) {
    return std::string("\"") + JsonEscape(WideToUtf8(w)) + "\"";
}

std::string Q(const char* s) {
    return std::string("\"") + JsonEscape(s) + "\"";
}

const char* KindName(DeviceKind kind) {
    switch (kind) {
    case DeviceKind::Mouse: return "mouse";
    case DeviceKind::Headset: return "headset";
    case DeviceKind::Keyboard: return "keyboard";
    case DeviceKind::Gamepad: return "gamepad";
    case DeviceKind::Phone: return "phone";
    case DeviceKind::Microphone: return "microphone";
    case DeviceKind::Speaker: return "speaker";
    case DeviceKind::Touchpad: return "touchpad";
    default: return "other";
    }
}

const char* BandName(BatteryBand band) {
    switch (band) {
    case BatteryBand::Normal: return "normal";
    case BatteryBand::Low: return "low";
    case BatteryBand::Critical: return "critical";
    default: return "unreported";
    }
}

const char* OutcomeName(BatteryOutcome outcome) {
    switch (outcome) {
    case BatteryOutcome::Reported: return "reported";
    case BatteryOutcome::Cached: return "cached";
    case BatteryOutcome::SleepReported: return "sleepReported";
    case BatteryOutcome::NoResponse: return "noResponse";
    case BatteryOutcome::Unavailable: return "unavailable";
    case BatteryOutcome::QueryFailed: return "queryFailed";
    case BatteryOutcome::InvalidResponse: return "invalidResponse";
    case BatteryOutcome::NotYetRead: return "notYetRead";
    case BatteryOutcome::Disconnected: return "disconnected";
    default: return "unspecified";
    }
}

std::string Lower(std::wstring text) {
    for (auto& ch : text) ch = static_cast<wchar_t>(towlower(ch));
    return WideToUtf8(text);
}

const char* TransportName(const DeviceStatus& s) {
    const std::string via = Lower(s.via);
    if (via.find("2.4") != std::string::npos || via.find("receiver") != std::string::npos ||
        via.find("dongle") != std::string::npos || via.find("lightspeed") != std::string::npos)
        return "2.4ghz";
    if (via.find("bluetooth") != std::string::npos) return "bluetooth";
    if (via.find("usb") != std::string::npos || via.find("cable") != std::string::npos) return "usb";
    if (via.find("xbox") != std::string::npos) return "usb";
    return "unknown";
}

const char* ReadingState(const DeviceStatus& s) {
    if (!s.connected || s.outcome == BatteryOutcome::Disconnected) return "disconnected";
    if (s.percent >= 0 && !s.asleep) return "current";
    if (s.asleep) return "last_known";
    return "unknown";
}

const char* BrandName(unsigned short vid) {
    switch (vid) {
    case 0x046D: return "Logitech";
    case 0x1532: return "Razer";
    case 0x045E: return "Xbox";
    case 0x054C: return "Sony";
    case 0x057E: return "Nintendo";
    case 0x1038: return "SteelSeries";
    case 0x1B1C: return "Corsair";
    case 0x0B05: return "ASUS";
    case 0x03F0: return "HyperX";
    case 0x0951: return "HyperX";
    case 0x373B: return "ATK";
    case 0x1D57: return "Xenta";
    default: return "";
    }
}

std::string NowIso() {
    const auto now = std::chrono::system_clock::now();
    const std::time_t t = std::chrono::system_clock::to_time_t(now);
    std::tm utc{};
    gmtime_s(&utc, &t);
    char buf[32]{};
    std::strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &utc);
    return buf;
}

void WriteDevice(std::ostringstream& out, const DeviceStatus& s) {
    out << "{";
    out << "\"key\":" << Q(s.key) << ",";
    out << "\"name\":" << Q(s.name) << ",";
    out << "\"via\":" << Q(s.via) << ",";
    out << "\"transport\":" << Q(TransportName(s)) << ",";
    out << "\"kind\":" << Q(KindName(s.kind)) << ",";
    out << "\"percent\":" << s.percent << ",";
    if (!s.detail.empty()) out << "\"detail\":" << Q(s.detail) << ",";
    if (!s.levelText.empty()) out << "\"levelText\":" << Q(s.levelText) << ",";
    if (!s.note.empty()) out << "\"note\":" << Q(s.note) << ",";
    out << "\"charging\":" << (s.charging ? "true" : "false") << ",";
    out << "\"full\":" << (s.full ? "true" : "false") << ",";
    out << "\"asleep\":" << (s.asleep ? "true" : "false") << ",";
    out << "\"connected\":" << (s.connected ? "true" : "false") << ",";
    if (s.millivolts) out << "\"millivolts\":" << s.millivolts << ",";
    out << "\"vid\":" << s.vid << ",";
    out << "\"pid\":" << s.pid << ",";
    out << "\"unsupported\":" << (s.unsupported ? "true" : "false") << ",";
    if (!s.batteries.empty()) {
        out << "\"batteries\":[";
        for (size_t i = 0; i < s.batteries.size(); ++i) {
            const auto& b = s.batteries[i];
            if (i) out << ",";
            out << "{\"name\":" << Q(b.name) << ",\"percent\":" << b.percent
                << ",\"charging\":" << (b.charging ? "true" : "false")
                << ",\"full\":" << (b.full ? "true" : "false") << "}";
        }
        out << "],";
    }
    out << "\"hasCapacity\":" << (s.hasCapacity ? "true" : "false") << ",";
    if (s.hasCapacity) {
        out << "\"designCapacityMwh\":" << s.designCapacityMwh << ",";
        out << "\"fullChargeCapacityMwh\":" << s.fullChargeCapacityMwh << ",";
    }
    out << "\"batteryBand\":" << Q(BandName(s.batteryBand)) << ",";
    out << "\"chargeKnown\":" << (s.chargeKnown ? "true" : "false") << ",";
    out << "\"outcome\":" << Q(OutcomeName(s.outcome == BatteryOutcome::Unspecified && s.percent >= 0
                                               ? BatteryOutcome::Reported
                                               : s.outcome))
        << ",";
    out << "\"readingState\":" << Q(ReadingState(s)) << ",";
    out << "\"lastSeenAt\":" << (s.percent >= 0 ? Q(NowIso().c_str()) : "null") << ",";
    out << "\"etaMinutes\":null,";
    out << "\"etaKind\":null,";
    out << "\"drainPercentPerHour\":null,";
    out << "\"brand\":" << Q(BrandName(s.vid));
    out << "}";
}

}  // namespace

std::string SnapshotToJson(const DevicePollSnapshot& snapshot, const char* source, int pollIntervalSeconds) {
    std::ostringstream out;
    out << "{\"generatedAt\":" << Q(NowIso().c_str()) << ",\"source\":" << Q(source)
        << ",\"pollIntervalSeconds\":" << pollIntervalSeconds << ",\"devices\":[";
    for (size_t i = 0; i < snapshot.devices.size(); ++i) {
        if (i) out << ",";
        WriteDevice(out, snapshot.devices[i]);
    }
    out << "]}";
    return out.str();
}

std::string DemoSnapshotJson(int pollIntervalSeconds) {
    DevicePollSnapshot snapshot;
    auto add = [&](DeviceStatus s) { snapshot.devices.push_back(std::move(s)); };

    DeviceStatus mouse;
    mouse.key = L"mouse-gpx2";
    mouse.name = L"G Pro X Superlight 2";
    mouse.via = L"2.4 GHz receiver";
    mouse.kind = DeviceKind::Mouse;
    mouse.percent = 86;
    mouse.charging = true;
    mouse.connected = true;
    mouse.chargeKnown = true;
    mouse.vid = 0x046D;
    mouse.pid = 0xC54F;
    mouse.outcome = BatteryOutcome::Reported;
    add(mouse);

    DeviceStatus headset;
    headset.key = L"headset-xm5";
    headset.name = L"WH-1000XM5";
    headset.via = L"Bluetooth";
    headset.kind = DeviceKind::Headset;
    headset.percent = 74;
    headset.connected = true;
    headset.chargeKnown = true;
    headset.vid = 0x054C;
    headset.outcome = BatteryOutcome::Reported;
    add(headset);

    DeviceStatus buds;
    buds.key = L"buds-galaxy";
    buds.name = L"Galaxy Buds3 Pro";
    buds.via = L"Bluetooth";
    buds.kind = DeviceKind::Headset;
    buds.percent = 61;
    buds.detail = L"L 64%, R 61%, case 88%";
    buds.batteries = {{L"Left", 64, false, false}, {L"Right", 61, false, false}, {L"Case", 88, false, false}};
    buds.connected = true;
    buds.chargeKnown = true;
    buds.outcome = BatteryOutcome::Reported;
    add(buds);

    DeviceStatus keyboard;
    keyboard.key = L"keyboard-k2he";
    keyboard.name = L"Keychron K2 HE";
    keyboard.via = L"2.4 GHz receiver";
    keyboard.kind = DeviceKind::Keyboard;
    keyboard.percent = 14;
    keyboard.connected = true;
    keyboard.chargeKnown = true;
    keyboard.batteryBand = BatteryBand::Critical;
    keyboard.outcome = BatteryOutcome::Reported;
    add(keyboard);

    DeviceStatus xbox;
    xbox.key = L"pad-xbox";
    xbox.name = L"Xbox Wireless Controller";
    xbox.via = L"Bluetooth";
    xbox.kind = DeviceKind::Gamepad;
    xbox.percent = 41;
    xbox.connected = false;
    xbox.outcome = BatteryOutcome::Disconnected;
    add(xbox);

    return SnapshotToJson(snapshot, "mock", pollIntervalSeconds);
}
