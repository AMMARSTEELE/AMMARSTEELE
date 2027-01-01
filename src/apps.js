// Matching open windows to installed apps, and ranking search results. Pure functions.
const base = p => (p || '').split(/[\\/]/).pop().toLowerCase();
const DEFAULTS = ['File Explorer', 'Microsoft Edge', 'Google Chrome', 'Firefox', 'Spotify', 'Discord', 'Steam', 'Photos', 'Microsoft Store', 'Calculator', 'Notepad', 'Settings'];

function appFor(win, apps) {
  const id = (win.aumid || '').toLowerCase(), exe = base(win.exe);
  return (id && apps.find(a => a.id.toLowerCase() === id))
    || (win.exe && apps.find(a => a.target && a.target.toLowerCase() === win.exe.toLowerCase()))
    || (exe && exe !== 'applicationframehost.exe' && apps.find(a => base(a.target) === exe || base(a.id) === exe))
    || null;
}
function dockItems(pins, windows, apps) {
  const items = pins.map(id => apps.find(a => a.id === id)).filter(Boolean).map(a => ({ id: a.id, name: a.name, pinned: true, windows: [] }));
  for (const w of windows) {
    const a = appFor(w, apps), id = a ? a.id : 'exe:' + w.exe;
    let it = items.find(x => x.id === id);
    if (!it) items.push(it = { id, name: a ? a.name : base(w.exe).replace(/\.exe$/, '') || w.title, exe: a ? undefined : w.exe, pinned: false, windows: [] });
    it.windows.push({ hwnd: w.hwnd, title: w.title, min: w.min });
  }
  return items;
}
function rank(q, apps, n = 6) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const score = name => { const s = name.toLowerCase(); return s === q ? 0 : s.startsWith(q) ? 1 : s.split(/[\s\-_.]+/).some(w => w.startsWith(q)) ? 2 : s.includes(q) ? 3 : 9; };
  return apps.map(a => [score(a.name), a]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, n).map(x => x[1]);
}
const defaultPins = apps => DEFAULTS.map(n => apps.find(a => a.name === n)).filter(Boolean).map(a => a.id).slice(0, 9);
module.exports = { appFor, dockItems, rank, defaultPins, base };
