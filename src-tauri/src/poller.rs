use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{self, Receiver};
use std::thread;

use crate::models::DeviceSnapshot;

pub struct PollerHandle {
    child: Child,
    stdin: Option<ChildStdin>,
}

impl PollerHandle {
    pub fn refresh(&mut self) {
        self.write_cmd("refresh");
    }

    pub fn set_interval(&mut self, seconds: u32) {
        self.write_cmd(&format!("interval {seconds}"));
    }

    pub fn stop(&mut self) {
        self.write_cmd("quit");
        let _ = self.child.kill();
        let _ = self.child.wait();
        self.stdin = None;
    }

    fn write_cmd(&mut self, cmd: &str) {
        if let Some(stdin) = self.stdin.as_mut() {
            let _ = writeln!(stdin, "{cmd}");
            let _ = stdin.flush();
        }
    }
}

impl Drop for PollerHandle {
    fn drop(&mut self) {
        self.stop();
    }
}

pub fn find_poller() -> Option<PathBuf> {
    let mut candidates = Vec::new();
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            candidates.push(dir.join("battery-poller.exe"));
            candidates.push(dir.join("native").join("battery-poller.exe"));
            candidates.push(dir.join("binaries").join("battery-poller.exe"));
            candidates.push(
                dir.join("binaries")
                    .join("battery-poller-x86_64-pc-windows-msvc.exe"),
            );
        }
    }
    candidates.push(
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join("native")
            .join("build")
            .join("bin")
            .join("battery-poller.exe"),
    );
    candidates.push(
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("binaries")
            .join("battery-poller-x86_64-pc-windows-msvc.exe"),
    );
    candidates.into_iter().find(|path| path.is_file())
}

pub fn spawn_poller(
    exe: &Path,
    interval: u32,
    demo: bool,
) -> Result<(PollerHandle, Receiver<DeviceSnapshot>), String> {
    let mut cmd = Command::new(exe);
    cmd.arg("--interval")
        .arg(interval.max(15).to_string())
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    if demo {
        cmd.arg("--demo");
    }

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }

    let mut child = cmd
        .spawn()
        .map_err(|err| format!("failed to start battery-poller: {err}"))?;
    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| "battery-poller stdout was not piped".to_string())?;
    let stdin = child.stdin.take();
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let reader = BufReader::new(stdout);
        for line in reader.lines() {
            let Ok(line) = line else { break };
            let trimmed = line.trim();
            if trimmed.is_empty() {
                continue;
            }
            if let Ok(snapshot) = serde_json::from_str::<DeviceSnapshot>(trimmed) {
                if tx.send(snapshot).is_err() {
                    break;
                }
            }
        }
    });

    Ok((
        PollerHandle {
            child,
            stdin,
        },
        rx,
    ))
}
