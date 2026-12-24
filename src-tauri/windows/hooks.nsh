; Close Wireless Monitor and its poller before files are copied so an existing
; install can be overwritten in place. NSIS_HOOK_PREINSTALL runs before Tauri's
; CheckIfAppIsRunning, so a silent upgrade does not stall on locked binaries.

!macro NSIS_HOOK_PREINSTALL
  DetailPrint "Closing Wireless Monitor before install..."
  nsExec::ExecToLog 'taskkill /F /IM wireless-monitor.exe /T'
  Pop $0
  nsExec::ExecToLog 'taskkill /F /IM battery-poller.exe /T'
  Pop $0
  Sleep 800
  SetOverwrite on
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::ExecToLog 'taskkill /F /IM wireless-monitor.exe /T'
  Pop $0
  nsExec::ExecToLog 'taskkill /F /IM battery-poller.exe /T'
  Pop $0
  Sleep 400
!macroend
