@echo off
setlocal
set "VCVARS=C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
set "CMAKE=C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe"
if not exist "%VCVARS%" (
  echo Visual Studio 2022 Build Tools were not found.
  exit /b 1
)
call "%VCVARS%"
"%CMAKE%" -S "%~dp0." -B "%~dp0build" -G "Visual Studio 17 2022" -A x64
if errorlevel 1 exit /b 1
"%CMAKE%" --build "%~dp0build" --config Release
if errorlevel 1 exit /b 1
if exist "%~dp0build\bin\battery-poller.pdb" del /q "%~dp0build\bin\battery-poller.pdb"
if not exist "%~dp0..\src-tauri\binaries" mkdir "%~dp0..\src-tauri\binaries"
copy /Y "%~dp0build\bin\battery-poller.exe" "%~dp0..\src-tauri\binaries\battery-poller-x86_64-pc-windows-msvc.exe" >nul
if errorlevel 1 exit /b 1
echo Built %~dp0build\bin\battery-poller.exe
