// Drives the running app, checks each screen drew, and saves a picture of it.
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process'), { nativeImage } = require('electron');
const sleep = ms => new Promise(r => setTimeout(r, ms));
exports.run = async ({ app, wins, toggle, H, helper, st, S }) => {
  const out = path.resolve(process.env.MENISCUS_SHOTS), bad = [], log = (...a) => { console.log(...a); fs.appendFileSync(path.join(out, 'log.txt'), a.join(' ') + '\n'); }; fs.mkdirSync(out, { recursive: true });
  const check = (n, v) => { log(v ? 'ok  ' : 'FAIL', n); if (!v) bad.push(n); }, js = (w, c) => wins[w].webContents.executeJavaScript(c);
  const snap = async n => { const f = path.join(out, n + '.png'); if (process.platform === 'win32') execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type -A System.Windows.Forms,System.Drawing;$b=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object Drawing.Bitmap $b.Width,$b.Height;[Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size);$i.Save('${f}')`]); else execFileSync('import', ['-window', 'root', f]);
    if (process.env.CI) fs.appendFileSync(path.join(out, 'b64.txt'), `IMG ${n} ${nativeImage.createFromPath(f).resize({ width: 1280 }).toJPEG(62).toString('base64')}\n`); };
  const watch = c => c.on('console-message', e => { if (e.level === 'error') { log('console', e.message); bad.push('console'); } }); for (const n in wins) watch(wins[n].webContents); app.on('web-contents-created', (_e, c) => watch(c));
  try {
    for (let i = 0; i < 40 && !st.apps.length; i++) await sleep(500); await sleep(3500);
    for (const w of st.windows) await helper.call('minimize', { hwnd: w.hwnd }); await sleep(1200);
    check('apps listed: ' + st.apps.length, st.apps.length > 3); check('wallpaper read', st.wall); check('dock drew items', await js('dock', 'document.querySelectorAll(".it img").length') > 0); check('widgets drew', await js('widgets', 'document.querySelectorAll(".w").length') === 5); await snap('1-desktop');
    for (const [n, q] of [['control', '.tile'], ['menu', 'button'], ['settings', '.card']]) { await toggle(n, true); await sleep(900); check(n + ' drew', await js(n, `document.querySelectorAll(${JSON.stringify(q)}).length`) > 0); await snap('2-' + n); H.hide(n); }
    await toggle('search', true); await sleep(300); await js('search', 'document.querySelector("input").value=' + JSON.stringify(process.platform === 'win32' ? 'note' : 'disc') + ';document.querySelector("input").dispatchEvent(new Event("input"))'); await sleep(1500); check('search found apps', await js('search', 'document.querySelectorAll(".res>div").length') > 1); await snap('3-search'); H.hide('search');
    await toggle('launchpad', true); await sleep(2500); check('launchpad drew', await js('launchpad', 'document.querySelectorAll(".grid button").length') > 3); await snap('4-launchpad'); H.hide('launchpad');
    await sleep(2200); check('closed panels are released: ' + Object.keys(wins), !wins.control && !wins.launchpad && wins.search); log('info processes', app.getAppMetrics().map(p => p.type).join(',')); await toggle('control'); await sleep(900); check('released panel opens again', await js('control', 'document.querySelectorAll(".tile").length') > 0 && wins.control.isVisible()); H.hide('control');
    for (const t of ['pink', 'black', 'blue']) { H.set({ theme: t, tinted: t !== 'blue' }); if (process.platform === 'win32') await H.wallpaper(t); await sleep(process.platform === 'win32' ? 5000 : 900); await snap('5-' + t); if (t === 'black') { const i = nativeImage.createFromPath(path.join(out, '5-black.png')), k = i.getSize().width / wins.widgets.getBounds().width, w = S.widgets.calendar, p = i.crop({ x: Math.round((w.x + 30) * k), y: Math.round((w.y + 34 + 145) * k), width: 8, height: 4 }).resize({ width: 1, height: 1 }).toBitmap(); check('widgets repainted in the new theme: ' + [...p.slice(0, 3)], Math.max(p[0], p[1], p[2]) < 120); } }
    if (process.platform === 'win32') {
      const vis = async () => { const r = []; for (let i = 0; i < 12; i++) { r.push(await helper.call('taskbarVisible')); await sleep(200); } log('info taskbar', r.join(' ')); return r.some(Boolean); };
      check('taskbar hidden', !await vis()); const wa = await helper.call('workarea'); log('info workarea', wa.join(' ')); check('space kept for bar and dock', wa[1] === 34 && wa[3] < require('electron').screen.getPrimaryDisplay().bounds.height - 60); await H.peek(); await sleep(900); check('peek shows taskbar', await vis()); await H.peek(); await sleep(900); check('hidden again', !await vis());
      const np = st.apps.find(a => a.name === 'Notepad') || st.apps.find(a => a.name === 'File Explorer'); H.launch(np.id); await sleep(6000); const open = () => st.windows.length; log('windows', JSON.stringify(st.windows)); check('launched ' + np.name, open() > 0);
      const d = require('../src/apps').dockItems([np.id], st.windows, st.apps)[0]; check('window matched to its app', d.windows.length > 0); await snap('6-window');
      if (d.windows.length) { await helper.call('minimize', { hwnd: d.windows[0].hwnd }); await sleep(1500); check('minimised', st.windows.find(w => w.hwnd === d.windows[0].hwnd)?.min); await helper.call('activate', { hwnd: d.windows[0].hwnd }); await sleep(1500); check('brought back', !st.windows.find(w => w.hwnd === d.windows[0].hwnd)?.min); }
      for (const [c, a] of [['volume', {}], ['brightness', {}], ['radios', {}], ['net', {}], ['dark', {}], ['search', { q: 'windows' }]]) await helper.call(c, a).then(r => log('info', c, JSON.stringify(r)), e => log('info', c, 'error', e.message));
      await H.wallpaper('restore');
      const old = helper.p; old.kill(); await sleep(4000); check('helper restarts after a crash', helper.p !== old && await helper.call('ping') === 'pong');
    }
  } catch (e) { log('threw', e.stack); bad.push('threw'); }
  log(bad.length ? 'FAILED ' + bad.join(', ') : 'ALL OK'); process.exitCode = bad.length ? 1 : 0; app.quit();
};
