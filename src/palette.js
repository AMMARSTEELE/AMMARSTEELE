// Picks a readable color set from the wallpaper. Pure functions.
const rgb = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// bgra: bytes of a small copy of the wallpaper. Vivid pixels vote for a hue; grey ones only for brightness.
function dominant(bgra) {
  const bins = new Array(24).fill(0); let light = 0, sat = 0; const n = bgra.length / 4;
  for (let i = 0; i < bgra.length; i += 4) {
    const b = bgra[i] / 255, g = bgra[i + 1] / 255, r = bgra[i + 2] / 255, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); light += .299 * r + .587 * g + .114 * b; sat += d;
    if (d < .06) continue; const h = (mx === r ? (g - b) / d + 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6 * 60; bins[Math.floor(h / 15) % 24] += d;
  }
  const score = i => bins[i] + .5 * (bins[(i + 1) % 24] + bins[(i + 23) % 24]); let best = 0; for (let i = 1; i < 24; i++) if (score(i) > score(best)) best = i;
  return { hue: best * 15 + 7.5, grey: sat / n < .04, light: light / n };
}
function palette({ hue, grey, light }) {
  const dark = light < .42, s = grey ? .04 : 1, css = c => `rgb(${c.join(' ')})`, ink = dark ? [246, 246, 248] : rgb(hue, .55 * s, .1), tint = rgb(hue, (dark ? .3 : .6) * s, dark ? .08 : .92);
  const on = dark ? [16, 17, 21] : [255, 255, 255]; let l = dark ? .76 : .46, accent = rgb(hue, .78 * s, l); while (contrast(accent, on) < 4.6 && l > .1 && l < .95) accent = rgb(hue, .78 * s, l += dark ? .02 : -.02);
  const a = (c, v) => `rgb(${c.join(' ')}/${v})`;
  return { dark, vars: { '--ink': css(ink), '--soft': a(ink, .74), '--line': a(ink, dark ? .15 : .12), '--tint': tint.join(' '), '--tile': dark ? '#ffffff1f' : '#ffffff6e', '--accent': css(accent), '--on': css(on), '--rim': dark ? '#ffffff73' : '#ffffffd9', '--icon': css(dark ? [240, 240, 244] : accent),
    '--plate': dark ? `linear-gradient(160deg,${css(rgb(hue, .2 * s, .28))},${css(rgb(hue, .25 * s, .13))} 70%,${css(rgb(hue, .3 * s, .08))})` : `linear-gradient(160deg,#fff,${css(rgb(hue, .7 * s, .94))} 70%,${css(rgb(hue, .65 * s, .86))})` } };
}
module.exports = { dominant, palette, contrast };
