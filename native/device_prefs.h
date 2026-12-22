#pragma once
// Sidecar subset of BatteryHub device_prefs. The G435 0ACB driver only needs
// the audio-gate flag; the dashboard owns the rest of per-device settings.
namespace device_prefs {
bool G435ReadDuringAudio();
}
