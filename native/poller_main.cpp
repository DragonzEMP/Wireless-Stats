// Standalone battery poller sidecar. stdout is NDJSON snapshots only.
#include "devices.h"
#include "json_out.h"
#include "platform_compat.h"

#include <algorithm>
#include <atomic>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <iostream>
#include <string>
#include <thread>

namespace {

std::atomic<bool> g_refresh{false};
std::atomic<bool> g_quit{false};
std::atomic<int> g_interval{60};

void Log(const char* message) {
    std::fputs(message, stderr);
    std::fputc('\n', stderr);
}

void PrintHelp() {
    Log("battery-poller [--once] [--interval <sec>] [--demo] [--dump] [--help]");
    Log("  --once           emit one snapshot and exit");
    Log("  --interval <sec> loop interval, default 60, minimum 15");
    Log("  --demo           emit mock JSON without touching hardware");
    Log("  --dump           write HID inventory to stderr and exit");
    Log("stdin commands while looping: refresh | interval <sec> | quit");
}

bool ParseArgs(int argc, char** argv, bool& once, bool& demo, bool& dump, int& interval) {
    once = false;
    demo = false;
    dump = false;
    interval = 60;
    for (int i = 1; i < argc; ++i) {
        if (std::strcmp(argv[i], "--once") == 0) {
            once = true;
        } else if (std::strcmp(argv[i], "--demo") == 0) {
            demo = true;
        } else if (std::strcmp(argv[i], "--dump") == 0) {
            dump = true;
        } else if (std::strcmp(argv[i], "--help") == 0 || std::strcmp(argv[i], "-h") == 0) {
            PrintHelp();
            return false;
        } else if (std::strcmp(argv[i], "--interval") == 0) {
            if (i + 1 >= argc) {
                Log("missing value for --interval");
                return false;
            }
            interval = std::atoi(argv[++i]);
            if (interval < 15) interval = 15;
        } else {
            Log("unknown argument");
            PrintHelp();
            return false;
        }
    }
    return true;
}

void Emit(const std::string& json) {
    std::fwrite(json.data(), 1, json.size(), stdout);
    std::fputc('\n', stdout);
    std::fflush(stdout);
}

void StdinLoop() {
    std::string line;
    while (std::getline(std::cin, line)) {
        if (line == "refresh") {
            g_refresh = true;
        } else if (line == "quit") {
            g_quit = true;
            g_refresh = true;
            break;
        } else if (line.rfind("interval ", 0) == 0) {
            int next = std::atoi(line.c_str() + 9);
            if (next < 15) next = 15;
            g_interval = next;
            g_refresh = true;
        }
    }
    g_quit = true;
    g_refresh = true;
}

void WaitForNextPoll() {
    g_refresh = false;
    const int slices = (std::max)(1, g_interval.load() * 5);
    for (int i = 0; i < slices; ++i) {
        if (g_quit.load() || g_refresh.load()) return;
        PlatSleep(200);
    }
}

}  // namespace

int main(int argc, char** argv) {
    bool once = false;
    bool demo = false;
    bool dump = false;
    int interval = 60;
    if (!ParseArgs(argc, argv, once, demo, dump, interval)) {
        return argc > 1 && (std::strcmp(argv[1], "--help") == 0 || std::strcmp(argv[1], "-h") == 0) ? 0 : 2;
    }

    if (dump) {
        const std::wstring text = DumpHidCollections();
        const std::string utf8 = WideToUtf8(text);
        std::fwrite(utf8.data(), 1, utf8.size(), stderr);
        return 0;
    }

    g_interval = interval;
    if (!once) {
        std::thread(StdinLoop).detach();
    }

    for (;;) {
        const int currentInterval = g_interval.load();
        if (demo) {
            Emit(DemoSnapshotJson(currentInterval));
        } else {
            DevicePollSnapshot snapshot = PollDevicesSnapshot();
            Emit(SnapshotToJson(snapshot, "poller", currentInterval));
        }
        if (once || g_quit.load()) break;
        WaitForNextPoll();
        if (g_quit.load()) break;
    }

    if (!demo) ShutdownDevices();
    return 0;
}
