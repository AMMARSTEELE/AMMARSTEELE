// Prints processor and memory use of the running app: idle, with music showing, and with a maximised window on top.
const { app } = require('electron'), sleep = ms => new Promise(r => setTimeout(r, ms));
exports.run = async ({ helper, st, H }) => {
  const cpu = async secs => { app.getAppMetrics(); const a = app.getAppMetrics().reduce((n, p) => n + (p.cpu.cumulativeCPUUsage || 0), 0); await sleep(secs * 1000); return ((app.getAppMetrics().reduce((n, p) => n + (p.cpu.cumulativeCPUUsage || 0), 0) - a) / secs * 100).toFixed(1); };
  const win = { hwnd: 1, title: 'A', exe: 'C:\\a.exe', aumid: 'app.0', min: false }, base = { list: [win], fg: 1, fgOwn: false, full: false, covered: false };
  const media = playing => helper.emit('media', { media: { title: 'Low Tide', artist: 'Preview', playing, art: null } });
  await sleep(6000); helper.emit('windows', base); helper.emit('media', { media: null }); await sleep(2000);
  const m = app.getAppMetrics(); console.log('usage processes', m.length, m.map(p => p.type).join(','), 'resident MB', Math.round(m.reduce((n, p) => n + p.memory.workingSetSize, 0) / 1024));
  console.log('usage idle, % of one core', await cpu(10)); media(true); await sleep(1000); console.log('usage music playing', await cpu(10));
  helper.emit('windows', { ...base, covered: true }); await sleep(1000); console.log('usage music playing, maximised window on top', await cpu(10));
  helper.emit('windows', base); H.mode('gaming'); await sleep(4000); const g = app.getAppMetrics(); console.log('usage gaming mode, music playing', await cpu(8), 'resident MB', Math.round(g.reduce((n, p) => n + p.memory.workingSetSize, 0) / 1024)); app.quit();
};
