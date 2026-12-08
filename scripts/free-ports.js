const { execSync } = require('child_process');

const rawArgs = process.argv.slice(2);
const PORTS = rawArgs.length > 0
  ? rawArgs.map(Number).filter((p) => Number.isInteger(p) && p > 0)
  : [3000, 5000];

for (const port of PORTS) {
  try {
    if (process.platform === 'win32') {
      const output = execSync(
        `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess"`,
        { stdio: ['ignore', 'pipe', 'ignore'] }
      )
        .toString()
        .trim();

      if (output) {
        const pids = [...new Set(output.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))];
        for (const pid of pids) {
          if (pid && pid !== '0' && pid !== String(process.pid)) {
            try {
              execSync(`taskkill /F /T /PID ${pid}`, { stdio: 'ignore' });
              console.log(`🧹 Freed port ${port} (stopped stale PID ${pid})`);
            } catch {
              // Ignore if already exited
            }
          }
        }
      }
    } else {
      const output = execSync(`lsof -ti:${port}`, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim();

      if (output) {
        const pids = [...new Set(output.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))];
        for (const pid of pids) {
          if (pid && pid !== String(process.pid)) {
            try {
              process.kill(Number(pid), 'SIGKILL');
              console.log(`🧹 Freed port ${port} (stopped stale PID ${pid})`);
            } catch {
              // Ignore if already exited
            }
          }
        }
      }
    }
  } catch {
    // No listener on this port or helper unavailable
  }
}
