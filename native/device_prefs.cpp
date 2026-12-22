// Poller-side stand-in for BatteryHub's per-device registry prefs.
// The G435 0ACB driver only asks whether battery reads may run during audio.
// The redesign keeps that choice in the Tauri store, so the sidecar uses the
// original default: quiet reads, never during playback.
#include "device_prefs.h"

namespace device_prefs {

bool G435ReadDuringAudio() { return false; }

}  // namespace device_prefs
