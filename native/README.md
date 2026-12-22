# battery-poller

Standalone C++17 sidecar that polls wireless device batteries and writes one JSON
snapshot per line to stdout. Debug text goes to stderr.

## Build

MSVC and CMake from Visual Studio 2022 Build Tools:

```bat
native\build.bat
```

The executable is `native\build\bin\battery-poller.exe`. Release builds use
MSVC size flags (`/O1`, `/GL`, `/LTCG`, `/OPT:REF`, `/OPT:ICF`) and omit PDBs.

## Test

```bat
native\build\bin\battery-poller.exe --demo --once
native\build\bin\battery-poller.exe --once
native\build\bin\battery-poller.exe --dump
native\build\bin\battery-poller.exe --interval 60
```

`--demo` does not touch hardware. `--once` runs a real poll of the full original
driver chain: vendor HID, BLE advertisements, Fast Pair, RFCOMM earbuds,
autodetect, generic Bluetooth/HID, and XInput.

While looping, stdin accepts `refresh`, `interval <sec>`, and `quit`.
