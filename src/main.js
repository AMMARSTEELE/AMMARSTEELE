const { app, BrowserWindow, ipcMain, screen, globalShortcut, shell, nativeImage, Tray, Menu, net } = require('electron');
const fs = require('node:fs'), path = require('node:path'), osm = require('node:os'), { execFile } = require('node:child_process'), { pathToFileURL } = require('node:url'), crypto = require('node:crypto');
const { Helper } = require('./helper'), { calc } = require('./calc'), { dockItems, rank, defaultPins } = require('./apps'), { dominant, palette } = require('./palette');

const WIN = process.platform === 'win32', ROOT = path.join(__dirname, '..');
if (process.env.MENISCUS_DATA) app.setPath('userData', process.env.MENISCUS_DATA);
if (!app.requestSingleInstanceLock()) app.exit();
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion'); // otherwise widgets freeze after the launcher has covered them
const DATA = app.getPath('userData'), ICONS = path.join(DATA, 'icons'), CFG = path.join(DATA, 'settings.json');
fs.mkdirSync(ICONS, { recursive: true });

const DEFAULT = {
  theme: 'silver', tinted: false, dockSize: 56, magnify: true, autohide: false, replaceTaskbar: true, island: true, h24: false, city: null, units: 'c',
  pins: null, originalWallpaper: null, notes: '', mode: null, focusMins: 25, autoSaver: true,
  widgets: { clock: { on: true, x: 32, y: 32 }, weather: { on: true, x: 216, y: 32 }, calendar: { on: true, x: 32, y: 216 }, music: { on: true, x: 32, y: 400 }, system: { on: true, x: 216, y: 216 }, battery: { on: false, x: 400, y: 32 }, notes: { on: false, x: 400, y: 216 }, timer: { on: true, x: 400, y: 400 } },
};
const THEMES = ['silver', 'blue', 'pink', 'black'];
const MODES = {
  focus: { name: 'Focus', icon: 'timer', autohide: true, widgets: ['clock', 'timer'] },
  gaming: { name: 'Gaming', icon: 'gamepad-2', autohide: true, light: true, widgets: [] },
  saver: { name: 'Battery saver', icon: 'leaf', light: true },
};
const unplaced = new Set();
const S = (() => { let j = {}; try { j = JSON.parse(fs.readFileSync(CFG, 'utf8')); } catch {} const w = { ...DEFAULT.widgets }; for (const k in w) if (!(j.widgets || {})[k]) unplaced.add(k); if (j.mode === 'focus') j.mode = null; for (const k in w) w[k] = { ...w[k], ...(j.widgets || {})[k] }; return { ...DEFAULT, ...j, widgets: w }; })();
let saveT; const writeCfg = () => { fs.writeFileSync(CFG + '.tmp', JSON.stringify(S, null, 2)); fs.renameSync(CFG + '.tmp', CFG); };
const save = () => { clearTimeout(saveT); saveT = setTimeout(writeCfg, 300); };

const helper = WIN ? new Helper(app.isPackaged ? path.join(process.resourcesPath, 'bin/MeniscusHelper.exe') : path.join(ROOT, 'build/bin/MeniscusHelper.exe')) : require('../test/mock').make();
const st = { apps: [], windows: [], fg: 0, full: false, covered: false, media: null, wall: null, volume: null, peek: false, icons: {}, net: 'off', weather: null, sys: null };
const wins = {}; let quitting = false, files = new Set(), lastFg = 0;

// ---------- modes ----------
// What is actually in force: the person's settings, adjusted by the current mode.
const fx = () => { const m = MODES[S.mode] || {}; return { mode: S.mode, name: m.name || null, icon: m.icon || null, autohide: S.autohide || !!m.autohide, magnify: S.magnify && !m.light, light: !!m.light, widgets: m.widgets || null }; };
let toastT, timerT, toasts = 0;
function toast(text, icon, ms = 2600) { st.toast = { text, icon, n: ++toasts }; clearTimeout(toastT); toastT = setTimeout(() => { st.toast = null; push(); }, ms); push(); }
function armTimer() {
  clearTimeout(timerT); const t = st.timer; if (!t || t.paused) return;
  timerT = setTimeout(() => { if (st.timer !== t) return; if (Date.now() < t.end - 500) return armTimer(); setMode(null, true); toast(`Focus done. ${Math.round(t.total / 60000)} minutes.`, 'timer', 7000); }, Math.max(0, t.end - Date.now()));
}
function setMode(m, quiet) {
  m = m && Object.hasOwn(MODES, m) ? m : null; const was = S.mode; if (m === was) return; S.mode = m; st.autoSaver = false;
  if (m === 'focus') { const total = S.focusMins * 60000; st.timer = { total, end: Date.now() + total, left: total, paused: false }; } else st.timer = null;
  armTimer(); save(); if (!quiet) toast(MODES[m || was].name + (m ? ' on' : ' off'), MODES[m || was].icon);
  const w = wins.widgets, want = wanted('widgets'); // Gaming lets the widget window go completely
  if (!want && w && !w.isDestroyed()) w.destroy(); else if (want && (!w || w.isDestroyed())) overlay('widgets');
  helper.call('pace', { ms: fx().light ? 1800 : 600 }).catch(() => {}); layout();
}

// ---------- state ----------
const disp = () => screen.getPrimaryDisplay();
const view = () => ({
  settings: { ...S, login: WIN && app.isPackaged ? app.getLoginItemSettings().openAtLogin : false }, media: st.media, wall: st.wall, lum: st.lum ?? .8, volume: st.volume, peek: st.peek, full: st.full, covered: st.covered, net: st.net, weather: st.weather, sys: st.sys,
  fx: fx(), timer: st.timer, toast: st.toast, auto: st.auto, screen: disp().bounds, dock: dockItems(S.pins || [], st.windows, st.apps).map(d => ({ ...d, icon: st.icons[d.id] || null, front: d.windows.some(w => w.hwnd === st.fg) })),
  front: (dockItems([], st.windows.filter(w => w.hwnd === st.fg), st.apps)[0] || {}).name || 'Desktop', shortcut: st.shortcut,
});
let pushT; const push = () => { if (!pushT) pushT = setTimeout(() => { pushT = 0; const v = view();
  for (const [n, w] of Object.entries(wins)) { // only wake a window when something it shows has changed
    if (w.isDestroyed()) continue; const s = { ...v, sys: n === 'widgets' ? v.sys : null, win: w.getBounds() }, k = JSON.stringify(s); if (w.sent !== k) { w.sent = k; w.webContents.send('state', s); }
  } }, 16); };

// ---------- windows ----------
const BAR = 34, dockPad = () => fx().autohide ? 0 : S.dockSize + 30;
function bounds(name) {
  const { x, y, width: w, height: h } = disp().bounds, c = (ww, hh, yy) => ({ x: Math.round(x + (w - ww) / 2), y: yy, width: ww, height: hh });
  return { bar: { x, y, width: w, height: 220 }, dock: { x, y: y + h - 380, width: w, height: 380 }, widgets: { x, y: y + BAR, width: w, height: h - BAR - (S.dockSize + 30) },
    control: { x: x + w - 372, y: y + BAR + 4, width: 364, height: Math.min(600, h - 60) }, menu: { x: x + 4, y: y + BAR + 2, width: 268, height: 372 },
    search: c(700, 500, y + Math.round(h * .17)), launchpad: { x, y, width: w, height: h }, settings: c(860, Math.min(660, h - 80), y + 60) }[name];
}
// The search window is always loaded, so it opens the others with window.open. That way they all
// live in its process; separate BrowserWindows would cost one process each.
const options = name => ({
    ...bounds(name), show: false, frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true, hasShadow: false, roundedCorners: false, title: 'Meniscus ' + name,
    icon: path.join(ROOT, 'assets/icon.png'), focusable: !['bar', 'dock', 'widgets'].includes(name), webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, backgroundThrottling: !['bar', 'dock', 'widgets', 'search'].includes(name) },
});
const PAGE = path.join(__dirname, 'ui/index.html'), opening = {};
async function make(name) {
  if (name === 'search') { const w = new BrowserWindow(options(name)); setup(name, w); await w.loadFile(PAGE, { query: { view: name } }); return w; }
  return new Promise((ok, no) => { opening[name] = ok; wins.search.webContents.executeJavaScript(`void window.open(${JSON.stringify(pathToFileURL(PAGE).href + '?view=' + name)}, ${JSON.stringify(name)})`, true).catch(no); });
}
function setup(name, w) {
  wins[name] = w;
  w.webContents.setWindowOpenHandler(({ frameName: n }) => name === 'search' && opening[n] ? { action: 'allow', outlivesOpener: true, overrideBrowserWindowOptions: options(n) } : { action: 'deny' });
  if (name === 'search') w.webContents.on('did-create-window', (c, { frameName: n }) => { const ok = opening[n]; delete opening[n]; setup(n, c); ok(c); });
  w.webContents.on('will-navigate', e => { if (w.webContents.getURL() || e.url !== pathToFileURL(PAGE).href + '?view=' + name) e.preventDefault(); }); // its own page once, then nowhere
  w.webContents.on('did-finish-load', () => { w.sent = null; push(); });
  w.webContents.on('render-process-gone', () => { if (!quitting && !w.isDestroyed()) w.webContents.reload(); });
}
const loaded = w => new Promise(r => { if (!w.webContents.isLoading() && w.webContents.getURL().includes('view=')) return r(); w.webContents.once('did-finish-load', r); w.once('closed', r); });
const wanted = name => name !== 'widgets' || !fx().widgets || fx().widgets.length > 0;
async function overlay(name) { // always there, clicks fall through the empty parts
  const w = await make(name);
  w.setIgnoreMouseEvents(true, { forward: true });
  if (name !== 'widgets') w.setAlwaysOnTop(true, 'pop-up-menu');
  w.on('closed', () => { if (wins[name] === w) delete wins[name]; if (!quitting) setTimeout(() => { if (!wins[name] && wanted(name)) overlay(name); }, 1500); }); // Explorer restarting takes desktop-owned windows with it
  await loaded(w); if (w.isDestroyed()) return; if (name === 'widgets' || !st.full) w.showInactive(); if (name === 'widgets') pinWidgets();
}
const pinWidgets = () => { const w = wins.widgets; if (WIN && w && !w.isDestroyed()) helper.call('desktop', { hwnd: Number(w.getNativeWindowHandle().readBigInt64LE()) }).catch(() => {}); };
const hiddenAt = {};
async function panel(name) {
  const w = await make(name); if (name !== 'settings') w.setAlwaysOnTop(true, 'pop-up-menu');
  w.on('blur', () => { if (name !== 'settings' && !process.env.MENISCUS_SHOTS) hide(name); });
  w.on('close', e => { if (!quitting) { e.preventDefault(); hide(name); } });
  w.on('closed', () => { if (wins[name] === w) delete wins[name]; });
  return w;
}
const IDLE = +process.env.MENISCUS_IDLE || 60000, idle = {};
const shown = n => !!wins[n] && !wins[n].isDestroyed() && wins[n].isVisible();
const hide = n => {
  if (!shown(n)) return; hiddenAt[n] = Date.now(); wins[n].hide(); clearTimeout(idle[n]);
  if (n !== 'search') idle[n] = setTimeout(() => { if (wins[n] && !shown(n)) wins[n].destroy(); }, IDLE); // search stays ready so no keystroke is lost
};
async function toggle(n, only) {
  if (shown(n) && !only) return hide(n);
  if (!only && Date.now() - (hiddenAt[n] || 0) < 250) return; // the same click that blurred it
  for (const o of ['control', 'menu', 'search', 'launchpad']) if (o !== n) hide(o);
  clearTimeout(idle[n]); let w = wins[n];
  if (!w || w.isDestroyed()) { if (opening[n]) return; w = await panel(n); await loaded(w); if (w.isDestroyed()) return; }
  w.setBounds(bounds(n)); w.sent = null; w.webContents.send('state', { ...view(), win: bounds(n), opened: n }); w.show(); w.focus(); if (n === 'control') volume({}).catch(() => {});
}
function layout() { for (const n in wins) if (!wins[n].isDestroyed()) wins[n].setBounds(bounds(n)); taskbar(); push(); }
function taskbar() { const k = disp().scaleFactor; return helper.call('taskbar', { hide: S.replaceTaskbar, peek: st.peek, top: Math.round(BAR * k), bottom: Math.round(dockPad() * k) }).catch(() => {}); }

// ---------- data ----------
async function loadWall() {
  try {
    const cands = WIN ? [path.join(process.env.APPDATA, 'Microsoft/Windows/Themes/TranscodedWallpaper'), await helper.call('wallpaper')] : [path.join(ROOT, 'assets/walls', (S.theme === 'auto' ? 'blue' : S.theme) + '.jpg')];
    for (const f of cands) {
      if (!f || !fs.existsSync(f)) continue;
      let img = nativeImage.createFromBuffer(fs.readFileSync(f)); if (img.isEmpty()) continue;
      const { width: w, height: h } = disp().bounds, s = img.getSize(), k = Math.max(w / s.width, h / s.height); // cover, like Windows "Fill"
      img = img.resize({ width: Math.ceil(s.width * k), height: Math.ceil(s.height * k) }); const r = img.getSize();
      img = img.crop({ x: (r.width - w) >> 1, y: (r.height - h) >> 1, width: w, height: h });
      st.auto = palette(dominant(img.resize({ width: 48, height: 27 }).toBitmap()));
      const c = img.resize({ width: 1, height: 1, quality: 'best' }).toBitmap(); st.lum = (c[2] * .299 + c[1] * .587 + c[0] * .114) / 255; // text stays readable on any wallpaper
      const out = path.join(DATA, 'wall.jpg'); fs.writeFileSync(out, img.toJPEG(88)); st.wall = pathToFileURL(out).href + '?' + Date.now(); return push();
    }
  } catch {}
  st.wall = null; push();
}
const iconJobs = new Map();
function icon(id, exe) {
  if (st.icons[id]) return Promise.resolve(st.icons[id]); if (iconJobs.has(id)) return iconJobs.get(id);
  const f = path.join(ICONS, crypto.createHash('sha1').update(id).digest('hex') + (WIN ? '.png' : '.svg'));
  const job = (async () => {
    if (!fs.existsSync(f)) await helper.call('icon', { app: exe || 'shell:AppsFolder\\' + id, out: f, size: 128 }, 15000);
    return st.icons[id] = pathToFileURL(f).href;
  })().catch(() => null).then(r => { if (!r) setTimeout(() => iconJobs.delete(id), 30000); return r; });
  iconJobs.set(id, job); return job;
}
async function dockIcons() { for (const d of dockItems(S.pins || [], st.windows, st.apps)) if (!st.icons[d.id] && !iconJobs.has(d.id)) icon(d.id, d.exe).then(push); }
async function loadApps() {
  const a = await helper.call('apps', {}, 30000); const seen = new Set();
  st.apps = a.filter(x => x.id && x.name && !/uninstall/i.test(x.name) && !seen.has(x.id) && seen.add(x.id)).sort((p, q) => p.name.localeCompare(q.name));
  if (!S.pins) { S.pins = defaultPins(st.apps); save(); }
  dockIcons(); push();
}
const api = async u => { const r = await net.fetch(u, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error('weather service said ' + r.status); return r.json(); };
async function loadWeather() {
  if (!S.city) { st.weather = null; return push(); }
  try {
    const j = await api(`https://api.open-meteo.com/v1/forecast?latitude=${S.city.lat}&longitude=${S.city.lon}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1&temperature_unit=${S.units === 'f' ? 'fahrenheit' : 'celsius'}`);
    st.weather = { temp: j.current.temperature_2m, code: j.current.weather_code, day: !!j.current.is_day, hi: j.daily.temperature_2m_max[0], lo: j.daily.temperature_2m_min[0] };
  } catch { st.weather = { error: true }; }
  push();
}
let cpu0; function sys() {
  const t = osm.cpus().reduce((a, c) => { const s = Object.values(c.times).reduce((x, y) => x + y); return [a[0] + c.times.idle, a[1] + s]; }, [0, 0]);
  if (cpu0 && t[1] > cpu0[1]) st.sys = { cpu: Math.round(100 * (1 - (t[0] - cpu0[0]) / (t[1] - cpu0[1]))), mem: Math.round(100 * (1 - osm.freemem() / osm.totalmem())) };
  cpu0 = t; if (S.widgets.system.on) push();
}
const volume = async a => { st.volume = await helper.call('volume', a); push(); return st.volume; };
const launch = id => {
  if (!st.apps.some(a => a.id === id)) return;
  if (WIN) execFile('explorer.exe', ['shell:AppsFolder\\' + id], () => {});
};
const uri = u => WIN && execFile('explorer.exe', [u], () => {});
const LINKS = { wifi: 'ms-settings:network-wifi', bluetooth: 'ms-settings:bluetooth', display: 'ms-settings:display', sound: 'ms-settings:sound', focus: 'ms-settings:quiethours', screenshot: 'ms-screenclip:', project: 'ms-settings-connectabledevices:devicediscovery', settings: 'ms-settings:', bin: 'shell:RecycleBinFolder', about: 'ms-settings:about' };
const ACTIONS = [['Lock screen', 'lock'], ['Sleep', 'sleep'], ['Switch light or dark mode', 'dark'], ['Take a screenshot', 'link:screenshot'], ['Windows Settings', 'link:settings'], ['Recycle Bin', 'link:bin'], ['Meniscus Settings', 'open:settings'], ['Show or hide the Windows taskbar', 'peek'], ['Focus mode', 'mode:focus'], ['Gaming mode', 'mode:gaming'], ['Battery saver mode', 'mode:saver'], ['Quit Meniscus', 'quit']];

// ---------- calls the UI may make ----------
const H = {
  ready: () => {},
  open: n => ['control', 'menu', 'search', 'launchpad', 'settings'].includes(n) && toggle(n, n === 'settings'),
  hide: n => hide(n),
  link: k => { if (LINKS[k]) uri(LINKS[k]); },
  launch: id => { hide('launchpad'); hide('search'); launch(id); },
  async dock(id) { // click: launch, bring forward, or minimise when already in front
    const d = dockItems(S.pins || [], st.windows, st.apps).find(x => x.id === id); if (!d) return;
    if (!d.windows.length) return launch(id);
    const front = d.windows.find(w => w.hwnd === st.fg);
    if (front && d.windows.length === 1) return helper.call('minimize', { hwnd: front.hwnd });
    return helper.call('activate', { hwnd: front ? d.windows[d.windows.length - 1].hwnd : d.windows[0].hwnd }); // several windows: step through them
  },
  activate: hwnd => st.windows.some(w => w.hwnd === hwnd) && helper.call('activate', { hwnd }),
  closeApp: id => { const d = dockItems(S.pins || [], st.windows, st.apps).find(x => x.id === id); for (const w of d ? d.windows : []) helper.call('close', { hwnd: w.hwnd }).catch(() => {}); },
  pin: id => { if (st.apps.some(a => a.id === id) && !S.pins.includes(id)) { S.pins.push(id); save(); dockIcons(); push(); } },
  unpin: id => { S.pins = S.pins.filter(x => x !== id); save(); push(); },
  reorder: ids => { if (Array.isArray(ids) && ids.length === S.pins.length && ids.every(i => S.pins.includes(i))) { S.pins = ids; save(); push(); } },
  apps: () => st.apps.map(a => ({ id: a.id, name: a.name })),
  icon: id => st.apps.some(a => a.id === id) ? icon(id) : null,
  async search(q) {
    q = String(q).slice(0, 200); const out = [], c = calc(q);
    if (c !== null) out.push({ kind: 'calc', name: c.toLocaleString('en-US', { maximumFractionDigits: 10 }), sub: q.trim(), value: String(c) });
    for (const a of rank(q, st.apps)) out.push({ kind: 'app', id: a.id, name: a.name, sub: 'App', icon: st.icons[a.id] || null });
    for (const a of rank(q, ACTIONS.map(x => ({ name: x[0], id: x[1] })), 3)) out.push({ kind: 'action', id: a.id, name: a.name, sub: 'Action' });
    return out;
  },
  async files(q) { const r = await helper.call('search', { q: String(q).slice(0, 100) }, 5000); files = new Set(r.map(f => f.path)); return r.filter(f => f.path).map(f => ({ kind: 'file', name: f.name, sub: f.path, id: f.path })); },
  openFile: p => { if (files.has(p)) { hide('search'); return shell.openPath(p); } },
  web: q => { hide('search'); return shell.openExternal('https://www.google.com/search?q=' + encodeURIComponent(String(q))); },
  copy: t => { require('electron').clipboard.writeText(String(t)); hide('search'); },
  act: k => { hide('search'); hide('menu'); if (k.startsWith('link:')) return H.link(k.slice(5)); if (k.startsWith('mode:')) return H.mode(k.slice(5)); if (k.startsWith('open:')) return H.open(k.slice(5)); return { lock: () => helper.call('lock'), sleep: () => helper.call('sleep'), dark: () => H.dark(true), peek: () => H.peek(), quit: () => app.quit() }[k]?.(); },
  mode: m => setMode(S.mode === m ? null : m), // choosing the current mode again turns it off
  timer: k => {
    const t = st.timer; if (k === 'start') return setMode('focus'); if (!t) return; if (k === 'stop') return setMode(null);
    st.timer = t.paused ? { ...t, paused: false, end: Date.now() + t.left } : { ...t, paused: true, left: Math.max(0, t.end - Date.now()) }; armTimer(); push();
  },
  battery: ({ level, charging } = {}) => {
    if (!S.autoSaver) return; if (!charging && level <= .2 && !S.mode) { setMode('saver'); st.autoSaver = true; } else if (charging && S.mode === 'saver' && st.autoSaver) setMode(null);
  },
  power: k => { const a = { restart: '/r', shutdown: '/s', signout: '/l' }[k]; if (a && WIN) execFile('shutdown.exe', k === 'signout' ? [a] : [a, '/t', '0'], () => {}); },
  quit: () => app.quit(),
  peek: () => { st.peek = !st.peek; push(); return taskbar(); },
  volume: v => volume({ set: Math.max(0, Math.min(100, +v || 0)) }), mute: m => volume({ mute: !!m }),
  brightness: v => helper.call('brightness', v == null ? {} : { set: Math.round(Math.max(0, Math.min(100, +v || 0))) }),
  media: k => { const vk = { play: 0xB3, next: 0xB0, prev: 0xB1 }[k]; return vk && helper.call('key', { vk }); },
  radios: a => helper.call('radios', a && ['WiFi', 'Bluetooth'].includes(a.kind) ? { kind: a.kind, on: !!a.on } : {}),
  async dark(flip) { const d = await helper.call('dark'); return flip ? helper.call('dark', { set: !d }) : d; },
  set(p) {
    const ok = { theme: v => v === 'auto' || THEMES.includes(v), autoSaver: 'boolean', focusMins: v => Number.isInteger(v) && v >= 5 && v <= 90, tinted: 'boolean', dockSize: v => v >= 40 && v <= 80, magnify: 'boolean', autohide: 'boolean', replaceTaskbar: 'boolean', island: 'boolean', h24: 'boolean', units: v => v === 'c' || v === 'f', notes: v => typeof v === 'string' && v.length < 20000 };
    for (const k in p) if (ok[k] && (typeof ok[k] === 'string' ? typeof p[k] === ok[k] : ok[k](p[k]))) S[k] = p[k];
    save(); if ('dockSize' in p || 'autohide' in p || 'replaceTaskbar' in p) layout(); if ('units' in p) loadWeather(); if (!WIN && 'theme' in p) loadWall(); push();
  },
  login: on => { if (WIN && app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!on }); push(); },
  widget: ({ id, on, x, y }) => { const w = S.widgets[id]; if (!w) return; if (typeof on === 'boolean') w.on = on; if (Number.isFinite(x) && Number.isFinite(y)) { w.x = Math.max(0, Math.round(x)); w.y = Math.max(0, Math.round(y)); } save(); push(); },
  typing: on => { const w = wins.widgets; w.setFocusable(!!on); if (on) w.focus(); else pinWidgets(); },
  async city(q) {
    if (!q) { S.city = null; } else {
      const j = await api('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(String(q).slice(0, 80))); const c = (j.results || [])[0]; if (!c) return null;
      S.city = { name: c.name, lat: c.latitude, lon: c.longitude };
    }
    save(); await loadWeather(); return S.city;
  },
  async wallpaper(t) {
    if (t === 'restore') { if (S.originalWallpaper) await helper.call('wallpaper', { set: S.originalWallpaper }); S.originalWallpaper = null; }
    else if (THEMES.includes(t)) {
      if (!S.originalWallpaper) S.originalWallpaper = (await helper.call('wallpaper')) || null;
      const f = path.join(DATA, `wallpaper-${t}.jpg`); fs.writeFileSync(f, fs.readFileSync(path.join(ROOT, 'assets/walls', t + '.jpg'))); // out of the asar, where Windows can read it
      await helper.call('wallpaper', { set: f });
    }
    save(); setTimeout(loadWall, 1500);
  },
};
ipcMain.handle('call', async (e, cmd, arg) => {
  if (!Object.values(wins).some(w => !w.isDestroyed() && w.webContents === e.sender) || !Object.hasOwn(H, cmd)) throw new Error('not allowed');
  return H[cmd](arg);
});
ipcMain.on('hit', (e, v) => { const w = BrowserWindow.fromWebContents(e.sender); if (w && [wins.bar, wins.dock, wins.widgets].includes(w)) w.setIgnoreMouseEvents(!v, { forward: true }); });

helper.on('windows', m => {
  st.windows = m.list; if (!m.fgOwn) st.fg = m.fg; dockIcons();
  st.covered = !!(m.covered || m.full);
  if (m.full !== st.full) { st.full = m.full; for (const n of ['bar', 'dock']) if (wins[n] && !wins[n].isDestroyed()) m.full ? wins[n].hide() : (wins[n].showInactive(), wins[n].setAlwaysOnTop(true, 'pop-up-menu')); }
  push();
});
helper.on('media', m => { // artwork goes to a file once, rather than through every window on every update
  const a = m.media && m.media.art; if (a && a !== st.artRaw) { const f = path.join(DATA, 'art'); fs.writeFileSync(f, Buffer.from(a, 'base64')); st.art = pathToFileURL(f).href + '?' + Date.now(); }
  st.artRaw = a || null; st.media = m.media && { ...m.media, art: a ? st.art : null }; push();
});
helper.on('restarted', () => { taskbar(); pinWidgets(); });
app.on('second-instance', () => toggle('settings', true));
app.on('window-all-closed', () => {});
app.on('before-quit', async e => {
  if (quitting === 'done') return; e.preventDefault(); if (quitting) return; quitting = true;
  clearTimeout(saveT); try { writeCfg(); } catch {} globalShortcut.unregisterAll(); await helper.stop(); quitting = 'done'; app.quit();
});
app.whenReady().then(async () => {
  for (const k of unplaced) { const w = S.widgets[k]; w.x = disp().bounds.width - 32 - 352 - 32 + w.x - (w.x >= 400 ? 552 : 0); } // right side, clear of the desktop icons
  helper.start(); await taskbar(); await loadWall();
  await panel('search'); for (const n of ['widgets', 'dock', 'bar']) if (wanted(n)) overlay(n);
  if (S.mode) helper.call('pace', { ms: 1800 }).catch(() => {});
  // the others are made when first opened and let go a minute after closing
  st.shortcut = ['Alt+Space', 'Control+Space', 'Control+Alt+Space'].find(k => { try { return globalShortcut.register(k, () => toggle('search')); } catch { return false; } }) || null;
  globalShortcut.register('Control+Alt+T', () => H.peek()); globalShortcut.register('Control+Alt+M', () => { const k = [null, ...Object.keys(MODES)]; setMode(k[(k.indexOf(S.mode) + 1) % k.length]); }); globalShortcut.register('Control+Alt+Q', () => app.quit());
  const tray = global.tray = new Tray(nativeImage.createFromPath(path.join(ROOT, 'assets/icon.png')).resize({ width: 32, height: 32 })); tray.setToolTip('Meniscus');
  tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Settings', click: () => toggle('settings', true) }, { label: 'Quit and restore taskbar', click: () => app.quit() }]));
  screen.on('display-metrics-changed', () => { layout(); loadWall(); }); screen.on('display-added', layout); screen.on('display-removed', layout);
  loadApps().catch(() => setTimeout(() => loadApps().catch(() => {}), 5000)); setInterval(() => loadApps().catch(() => {}), 5 * 60000);
  const network = () => helper.call('net').then(n => { st.net = n; push(); }, () => {}); network(); setInterval(network, 15000);
  setInterval(() => { if (shown('control')) volume({}).catch(() => {}); }, 3000);
  sys(); setInterval(() => { if (!st.covered && S.widgets.system.on) sys(); }, 3000); loadWeather(); setInterval(loadWeather, 20 * 60000);
  if (WIN) fs.watchFile(path.join(process.env.APPDATA, 'Microsoft/Windows/Themes/TranscodedWallpaper'), { interval: 3000 }, loadWall);
  if (process.env.MENISCUS_USAGE && !app.isPackaged) require('../test/usage').run({ helper, st, H });
  if (process.env.MENISCUS_SHOTS && !app.isPackaged) require('../test/shots').run({ app, wins, toggle, H, helper, st, S });
});
