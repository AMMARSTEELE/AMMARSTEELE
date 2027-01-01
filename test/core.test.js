const test = require('node:test'), assert = require('node:assert');
const { calc } = require('../src/calc'), { dockItems, rank, appFor, defaultPins } = require('../src/apps');
test('calculator', () => {
  for (const [q, v] of [['2+3*4', 14], ['(1+2)^2', 9], ['-2^2', -4], ['2^3^2', 512], ['20%*50', 10], ['1,200/4', 300], ['0.1+0.2', 0.3], ['2*-3', -6]]) assert.equal(calc(q), v, q);
  for (const q of ['discord', '42', '1/0', '2+', '(1+2', 'process.exit()', '']) assert.equal(calc(q), null, q);
});
const apps = [{ id: 'Chrome', name: 'Google Chrome', target: 'C:\\P\\chrome.exe' }, { id: '{X}\\Note\\note.exe', name: 'Note', target: '' }, { id: 'Microsoft.Windows.Explorer', name: 'File Explorer', target: '' }];
test('windows match apps by id, then path, then file name', () => {
  assert.equal(appFor({ aumid: 'microsoft.windows.explorer', exe: 'C:\\W\\explorer.exe' }, apps).name, 'File Explorer');
  assert.equal(appFor({ aumid: '', exe: 'c:\\p\\CHROME.exe' }, apps).name, 'Google Chrome');
  assert.equal(appFor({ aumid: '', exe: 'D:\\Note\\note.exe' }, apps).name, 'Note');
  assert.equal(appFor({ aumid: 'u', exe: 'C:\\W\\ApplicationFrameHost.exe' }, apps), null);
});
test('dock keeps pins in order, groups windows, appends unpinned', () => {
  const d = dockItems(['Microsoft.Windows.Explorer', 'gone', 'Chrome'], [{ hwnd: 1, exe: 'C:\\P\\chrome.exe' }, { hwnd: 2, exe: 'C:\\P\\chrome.exe' }, { hwnd: 3, exe: 'C:\\g\\Game.exe' }], apps);
  assert.deepEqual(d.map(x => [x.name, x.pinned, x.windows.length]), [['File Explorer', true, 0], ['Google Chrome', true, 2], ['game', false, 1]]);
});
test('a known app gets its own icon, not that of the process hosting it', () => {
  const d = dockItems([], [{ hwnd: 1, aumid: 'Chrome', exe: 'C:\\W\\ApplicationFrameHost.exe' }, { hwnd: 2, exe: 'C:\\g\\Game.exe' }], apps);
  assert.equal(d[0].exe, undefined); assert.equal(d[1].exe, 'C:\\g\\Game.exe');
});
test('ranking and default pins', () => {
  assert.equal(rank('chr', apps)[0].name, 'Google Chrome'); assert.deepEqual(rank('zzz', apps), []); assert.deepEqual(rank(' ', apps), []);
  assert.deepEqual(defaultPins(apps), ['Microsoft.Windows.Explorer', 'Chrome']);
});
test('wallpaper colors stay readable whatever the picture', () => {
  const { dominant, palette, contrast } = require('../src/palette'), nums = c => c.match(/[\d.]+/g).slice(0, 3).map(Number);
  for (let hue = 0; hue < 360; hue += 15) for (const light of [.1, .41, .43, .9]) for (const grey of [true, false]) {
    const p = palette({ hue, grey, light }), v = p.vars; assert.ok(contrast(nums(v['--accent']), nums(v['--on'])) >= 4.5, `button ${hue} ${light} ${grey}`); assert.ok(contrast(nums(v['--ink']), nums(v['--tint'])) >= 7, `text ${hue} ${light}`);
  }
  const fill = (b, g, r) => Buffer.from(Array.from({ length: 64 }, () => [b, g, r, 255]).flat());
  assert.ok(Math.abs(dominant(fill(20, 20, 220)).hue - 0) < 16); assert.ok(Math.abs(dominant(fill(220, 60, 20)).hue - 228) < 16); assert.equal(dominant(fill(90, 90, 90)).grey, true);
});
