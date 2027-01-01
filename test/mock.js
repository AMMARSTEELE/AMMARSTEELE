// Stand-in for the native helper, used only when previewing the UI off Windows.
const { EventEmitter } = require('node:events'), fs = require('node:fs');
const names = ['File Explorer', 'Microsoft Edge', 'Google Chrome', 'Spotify', 'Discord', 'Steam', 'Photos', 'Calculator', 'Notepad', 'Settings', 'Paint', 'Clock', 'Camera', 'Maps', 'Terminal', 'Blender', 'Figma', 'OBS Studio', 'VLC', 'Word', 'Excel', 'Mail', 'Xbox', 'Roblox Studio', 'Snipping Tool'];
exports.make = () => Object.assign(new EventEmitter(), {
  start() { setTimeout(() => { this.emit('windows', { list: [{ hwnd: 1, title: 'Documents', exe: 'C:\\x.exe', aumid: 'app.0' }, { hwnd: 2, title: 'Home', exe: 'C:\\y.exe', aumid: 'app.4' }, { hwnd: 3, title: 'Render', exe: 'C:\\b.exe', aumid: 'app.15' }], fg: 1, full: false }); this.emit('media', { media: { title: 'Low Tide', artist: 'Preview Artist', playing: true, art: null } }); }, 900); }, stop: async () => {},
  async call(c, a = {}) {
    if (c === 'apps') return names.map((n, i) => ({ id: 'app.' + i, name: n, target: '' }));
    if (c === 'icon') { const i = +a.app.split('.').pop(), hue = i * 47 % 360; fs.writeFileSync(a.out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="6" y="6" width="88" height="88" rx="22" fill="hsl(${hue} 75% 55%)"/><text x="50" y="68" font-family="sans-serif" font-size="52" font-weight="700" text-anchor="middle" fill="#fff">${names[i][0]}</text></svg>`); return a.out; }
    return { volume: { level: a.set ?? 62, mute: !!a.mute }, brightness: a.set ?? 70, radios: { WiFi: true, Bluetooth: true }, net: 'wifi', dark: !!a.set, search: [{ name: 'Discord server ideas.docx', path: 'C:\\Users\\me\\Documents\\Discord server ideas.docx' }] }[c] ?? null;
  },
});
