const EventEmitter = require('events');
const { spawn, execFile } = require('child_process');

const PS_WATCHER_SCRIPT = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class Win32FG {
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
"@
$last = ""
while ($true) {
    try {
        $hwnd = [Win32FG]::GetForegroundWindow()
        if ($hwnd -ne [IntPtr]::Zero) {
            [uint32]$procId = 0
            [void][Win32FG]::GetWindowThreadProcessId($hwnd, [ref]$procId)
            if ($procId -gt 0) {
                $p = Get-Process -Id $procId -ErrorAction SilentlyContinue
                if ($p -and $p.ProcessName) {
                    $name = $p.ProcessName + ".exe"
                    if ($name -ne $last) {
                        $last = $name
                        [Console]::Out.WriteLine($name)
                        [Console]::Out.Flush()
                    }
                }
            }
        }
    } catch {}
    Start-Sleep -Milliseconds 1200
}
`;

class ActiveAppMonitor extends EventEmitter {
  constructor() {
    super();
    this.proc = null;
    this.currentApp = null;
  }

  start() {
    if (this.proc) return;
    const encoded = Buffer.from(PS_WATCHER_SCRIPT, 'utf16le').toString('base64');
    this.proc = spawn('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-WindowStyle', 'Hidden',
      '-EncodedCommand', encoded,
    ], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    });

    let buffer = '';
    this.proc.stdout.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) {
        const name = line.trim();
        if (name && name !== this.currentApp) {
          this.currentApp = name;
          this.emit('change', name);
        }
      }
    });

    this.proc.on('exit', () => {
      this.proc = null;
    });
  }

  stop() {
    if (this.proc) {
      try { this.proc.kill(); } catch {}
      this.proc = null;
    }
  }

  listRunningApps() {
    return new Promise((resolve) => {
      const cmd = `Get-Process | Where-Object { $_.MainWindowTitle -ne '' } | Select-Object -ExpandProperty ProcessName -Unique | Sort-Object | ForEach-Object { $_ + '.exe' }`;
      execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], {
        windowsHide: true,
        timeout: 4000,
      }, (err, stdout) => {
        if (err || !stdout) return resolve([]);
        const list = stdout
          .split(/\r?\n/)
          .map(s => s.trim())
          .filter(Boolean);
        resolve(list);
      });
    });
  }
}

module.exports = ActiveAppMonitor;
