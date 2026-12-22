#pragma once

#ifdef __cplusplus
extern "C" {
#endif

enum {
    WM_WIDGET_EVENT_MENU = 0,
    WM_WIDGET_EVENT_OPEN = 1,
    WM_WIDGET_EVENT_HOVER = 2,
    WM_WIDGET_EVENT_REFRESH = 3,
    WM_WIDGET_EVENT_TOGGLE_STRIP = 4,
    WM_WIDGET_EVENT_QUIT = 5,
};

typedef void (*WmWidgetCallback)(int event, int item);

typedef struct WmWidgetItem {
    int kind;
    int percent;
    int charging;
    int full;
    int dim;
    int low;
    int bluetooth;
    int wireless_link;
    int link;
    int bud_left;
    int bud_right;
    int bud_case;
    unsigned short vid;
    const wchar_t* key;
    const wchar_t* name;
    const wchar_t* status;
    const wchar_t* via;
    const wchar_t* detail;
    const long long* trend_ago;
    const int* trend_pct;
    int trend_len;
} WmWidgetItem;

void wm_widget_start(WmWidgetCallback callback);
void wm_widget_stop(void);
void wm_widget_apply(int visible, int strip_on, const WmWidgetItem* items, int count, const wchar_t* tooltip);

#ifdef __cplusplus
}
#endif
