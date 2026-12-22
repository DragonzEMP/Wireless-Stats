#include "widget_host.h"

#include "brands.h"
#include "widget.h"

#include <windows.h>
#include <objbase.h>

#include <string>
#include <vector>

namespace {

constexpr UINT WM_WIDGET_CLICK = WM_APP + 3;
constexpr UINT WM_WIDGET_HOVER = WM_APP + 7;
constexpr UINT WM_HOST_APPLY = WM_APP + 20;
constexpr UINT WM_HOST_STOP = WM_APP + 21;
constexpr UINT_PTR kTickTimer = 1;
constexpr UINT kMenuShow = 100;
constexpr UINT kMenuRefresh = 101;
constexpr UINT kMenuStrip = 102;
constexpr UINT kMenuQuit = 103;

const wchar_t* kHostClass = L"WirelessMonitorWidgetHost";

WmWidgetCallback g_callback = nullptr;
HANDLE g_thread = nullptr;
HANDLE g_ready = nullptr;
HWND g_host = nullptr;
DWORD g_threadId = 0;
bool g_wantVisible = false;
bool g_stripOn = true;
std::vector<WidgetItem> g_pendingItems;
std::wstring g_pendingTip;
CRITICAL_SECTION g_lock;
bool g_lockReady = false;

std::wstring CopyText(const wchar_t* text) { return text ? text : L""; }

DeviceKind KindFromInt(int kind) {
    switch (kind) {
        case 1: return DeviceKind::Mouse;
        case 2: return DeviceKind::Headset;
        case 3: return DeviceKind::Keyboard;
        case 4: return DeviceKind::Gamepad;
        case 5: return DeviceKind::Phone;
        case 6: return DeviceKind::Microphone;
        case 7: return DeviceKind::Speaker;
        case 8: return DeviceKind::Touchpad;
        default: return DeviceKind::Other;
    }
}

bool LightTaskbar() {
    DWORD v = 0, sz = sizeof(v);
    if (RegGetValueW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize",
                     L"SystemUsesLightTheme", RRF_RT_REG_DWORD, nullptr, &v, &sz) == ERROR_SUCCESS)
        return v != 0;
    return false;
}

void Emit(int event, int item) {
    if (g_callback) g_callback(event, item);
}

void ShowNativeMenu() {
    POINT pt{};
    GetCursorPos(&pt);
    HMENU menu = CreatePopupMenu();
    if (!menu) return;
    AppendMenuW(menu, MF_STRING, kMenuShow, L"Open Dashboard");
    AppendMenuW(menu, MF_STRING, kMenuRefresh, L"Refresh Now");
    AppendMenuW(menu, MF_STRING | (g_stripOn ? MF_CHECKED : 0), kMenuStrip, L"Show Taskbar Strip");
    AppendMenuW(menu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(menu, MF_STRING, kMenuQuit, L"Quit");
    SetForegroundWindow(g_host);
    UINT cmd = TrackPopupMenu(menu, TPM_RETURNCMD | TPM_RIGHTBUTTON | TPM_NONOTIFY, pt.x, pt.y, 0, g_host, nullptr);
    DestroyMenu(menu);
    PostMessageW(g_host, WM_NULL, 0, 0);
    if (cmd == kMenuShow) Emit(WM_WIDGET_EVENT_OPEN, -1);
    else if (cmd == kMenuRefresh) Emit(WM_WIDGET_EVENT_REFRESH, -1);
    else if (cmd == kMenuStrip) Emit(WM_WIDGET_EVENT_TOGGLE_STRIP, -1);
    else if (cmd == kMenuQuit) Emit(WM_WIDGET_EVENT_QUIT, -1);
}

void ApplyPending() {
    std::vector<WidgetItem> items;
    std::wstring tip;
    bool visible = false;
    EnterCriticalSection(&g_lock);
    visible = g_wantVisible;
    items = g_pendingItems;
    tip = g_pendingTip;
    LeaveCriticalSection(&g_lock);

    if (!visible) {
        if (widget::Alive()) widget::Destroy();
        return;
    }
    if (!widget::Alive()) {
        HINSTANCE inst = GetModuleHandleW(nullptr);
        if (!widget::Create(inst, g_host, WM_WIDGET_CLICK, WM_WIDGET_HOVER, LightTaskbar())) return;
    } else {
        widget::SetLightTheme(LightTaskbar());
        widget::Reposition();
    }
    widget::SetItems(items, tip);
}

LRESULT CALLBACK HostProc(HWND h, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
        case WM_HOST_APPLY:
            ApplyPending();
            return 0;
        case WM_HOST_STOP:
            widget::Destroy();
            DestroyWindow(h);
            return 0;
        case WM_TIMER:
            if (wp == kTickTimer) ApplyPending();
            return 0;
        case WM_WIDGET_CLICK:
            if (wp == 0) ShowNativeMenu();
            else Emit(WM_WIDGET_EVENT_OPEN, (int)wp - 1);
            return 0;
        case WM_WIDGET_HOVER:
            Emit(WM_WIDGET_EVENT_HOVER, -1);
            return 0;
        case WM_SETTINGCHANGE:
            widget::SetLightTheme(LightTaskbar());
            widget::RefreshAccent();
            return 0;
        case WM_DESTROY:
            KillTimer(h, kTickTimer);
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(h, msg, wp, lp);
}

DWORD WINAPI HostThread(LPVOID) {
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    WNDCLASSEXW wc{ sizeof(wc) };
    wc.lpfnWndProc = HostProc;
    wc.hInstance = GetModuleHandleW(nullptr);
    wc.lpszClassName = kHostClass;
    RegisterClassExW(&wc);
    g_host = CreateWindowExW(WS_EX_TOOLWINDOW, kHostClass, L"Wireless Monitor Widget Host", WS_POPUP, 0, 0, 0, 0,
                             nullptr, nullptr, wc.hInstance, nullptr);
    if (g_host) SetTimer(g_host, kTickTimer, 1000, nullptr);
    if (g_ready) SetEvent(g_ready);
    MSG msg{};
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
    widget::Destroy();
    g_host = nullptr;
    CoUninitialize();
    return 0;
}

}  // namespace

extern "C" void wm_widget_start(WmWidgetCallback callback) {
    if (!g_lockReady) {
        InitializeCriticalSection(&g_lock);
        g_lockReady = true;
    }
    g_callback = callback;
    if (g_thread) return;
    g_ready = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    g_thread = CreateThread(nullptr, 0, HostThread, nullptr, 0, &g_threadId);
    if (g_ready) WaitForSingleObject(g_ready, 5000);
}

extern "C" void wm_widget_stop(void) {
    if (g_host) PostMessageW(g_host, WM_HOST_STOP, 0, 0);
    if (g_thread) {
        WaitForSingleObject(g_thread, 4000);
        CloseHandle(g_thread);
        g_thread = nullptr;
    }
    if (g_ready) {
        CloseHandle(g_ready);
        g_ready = nullptr;
    }
    g_callback = nullptr;
}

extern "C" void wm_widget_apply(int visible, int strip_on, const WmWidgetItem* items, int count, const wchar_t* tooltip) {
    if (!g_lockReady) return;
    std::vector<WidgetItem> next;
    next.reserve(count > 0 ? (size_t)count : 0);
    for (int i = 0; i < count; i++) {
        const WmWidgetItem& src = items[i];
        WidgetItem it;
        it.kind = KindFromInt(src.kind);
        it.percent = src.percent;
        it.charging = src.charging != 0;
        it.full = src.full != 0;
        it.dim = src.dim != 0;
        it.low = src.low != 0;
        it.bluetooth = src.bluetooth != 0;
        it.wirelessLink = src.wireless_link != 0;
        it.link = src.link;
        it.budLeft = src.bud_left;
        it.budRight = src.bud_right;
        it.budCase = src.bud_case;
        it.name = CopyText(src.name);
        it.status = CopyText(src.status);
        if (src.detail && src.detail[0]) it.info.push_back(src.detail);
        if (src.via && src.via[0]) it.info.push_back(src.via);
        if (src.trend_ago && src.trend_pct) {
            for (int t = 0; t < src.trend_len; t++) it.trend.push_back({ src.trend_ago[t], src.trend_pct[t] });
        }
        DeviceStatus st;
        st.key = CopyText(src.key);
        st.name = it.name;
        st.kind = it.kind;
        st.vid = src.vid;
        it.accent = BrandOf(st);
        next.push_back(std::move(it));
    }
    EnterCriticalSection(&g_lock);
    g_wantVisible = visible != 0;
    g_stripOn = strip_on != 0;
    g_pendingItems = std::move(next);
    g_pendingTip = CopyText(tooltip);
    LeaveCriticalSection(&g_lock);
    if (g_host) PostMessageW(g_host, WM_HOST_APPLY, 0, 0);
}
