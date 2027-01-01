// Talks to MeniscusHelper.exe. Off Windows a small stand-in answers, so the UI can be previewed.
const { spawn, spawnSync } = require('node:child_process'), { EventEmitter } = require('node:events'), readline = require('node:readline');
class Helper extends EventEmitter {
  constructor(exe) { super(); this.exe = exe; this.n = 0; this.wait = new Map(); this.stopping = false; this.fails = 0; }
  start() {
    const began = Date.now();
    const p = this.p = spawn(this.exe, [String(process.pid)], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
    p.stdin.on('error', () => {});
    readline.createInterface({ input: p.stdout }).on('line', l => {
      let m; try { m = JSON.parse(l); } catch { return; }
      if (m.ev) return this.emit(m.ev, m);
      const w = this.wait.get(m.id); if (!w) return;
      this.wait.delete(m.id); clearTimeout(w.t); m.ok ? w.ok(m.r) : w.no(new Error(m.error));
    });
    let gone = false;
    const end = () => {
      if (gone) return; gone = true;
      for (const w of this.wait.values()) { clearTimeout(w.t); w.no(new Error('helper stopped')); } this.wait.clear();
      if (this.stopping) return;
      spawnSync(this.exe, ['--restore'], { timeout: 5000, windowsHide: true }); // never leave the PC without a taskbar
      this.fails = Date.now() - began > 60000 ? 0 : this.fails + 1;
      if (this.fails < 4) setTimeout(() => { this.start(); this.emit('restarted'); }, 800);
    };
    p.on('exit', end); p.on('error', end);
  }
  call(cmd, args = {}, ms = 8000) {
    return new Promise((ok, no) => {
      const id = ++this.n, t = setTimeout(() => { this.wait.delete(id); no(new Error(cmd + ' timed out')); }, ms);
      this.wait.set(id, { ok, no, t }); this.p.stdin.write(JSON.stringify({ ...args, id, cmd }) + '\n');
    });
  }
  stop() { return new Promise(r => { this.stopping = true; if (!this.p || this.p.exitCode !== null) return r(); this.p.once('exit', r); this.p.stdin.end(); setTimeout(r, 4000); }); }
}
module.exports = { Helper };
