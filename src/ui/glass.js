// Glass that really bends what is behind it. The wallpaper is redrawn inside each pane, lined up
// with the screen, softened, then pushed through a displacement map shaped like a rounded bevel.
const Glass = (() => {
  const PAD = 40, NS = 'http://www.w3.org/2000/svg', panes = new Map(); let n = 0, env = null;
  function map(w, h, r) {
    const k = Math.min(1, 320 / Math.max(w, h)), W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k)), R = Math.min(r * k, W / 2, H / 2), B = Math.min(22 * k, W / 2, H / 2);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const px = i + .5 - W / 2, py = j + .5 - H / 2, qx = Math.abs(px) - (W / 2 - R), qy = Math.abs(py) - (H / 2 - R);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy), dist = R - (len + Math.min(Math.max(qx, qy), 0));
      let nx = 0, ny = 0; if (len > 0) { nx = ox / len * Math.sign(px); ny = oy / len * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
      const m = dist >= B ? 0 : (1 - Math.max(0, dist) / B) ** 2, o = (j * W + i) * 4;
      d[o] = 128 - nx * m * 127; d[o + 1] = 128 - ny * m * 127; d[o + 2] = 128; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c.toDataURL();
  }
  const el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  function add(host) {
    if (panes.has(host)) return host;
    const box = document.createElement('div'), back = document.createElement('div'); box.className = 'gl'; back.className = 'gb'; box.append(back); host.prepend(box); host.classList.add('glass');
    const id = 'g' + ++n, f = el('filter', { id, x: 0, y: 0, width: 1, height: 1, primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    const img = el('feImage', { x: PAD, y: PAD, preserveAspectRatio: 'none', result: 'm' });
    f.append(el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: host.dataset.blur || 5, result: 'b' }), img, el('feDisplacementMap', { in: 'b', in2: 'm', scale: host.dataset.bend || 46, xChannelSelector: 'R', yChannelSelector: 'G' }));
    document.getElementById('defs').append(f); back.style.filter = `url(#${id})`;
    const p = { back, img, f, w: 0, h: 0, t: 0, drawn: '' }; panes.set(host, p);
    p.ro = new ResizeObserver(() => sync(host)); p.ro.observe(host); sync(host); return host;
  }
  function sync(host) {
    const p = panes.get(host); if (!p) return; if (!host.isConnected && p.seen) { p.ro.disconnect(); p.f.remove(); panes.delete(host); return; }
    const w = host.offsetWidth, h = host.offsetHeight; if (!w || !env) return; p.seen = true; const r = host.getBoundingClientRect();
    const up = +host.dataset.rise || 0; // how far the pane reaches above its box
    p.back.style.backgroundPosition = `${-(r.left + env.x - PAD)}px ${-(r.top - up + env.y - PAD)}px`;
    if (w !== p.w || h !== p.h) {
      p.w = w; p.h = h; p.img.setAttribute('width', w); p.img.setAttribute('height', h); p.img.setAttribute('y', PAD + up);
      clearTimeout(p.t); p.t = setTimeout(() => { const key = w + 'x' + h; if (p.drawn === key) return; p.drawn = key; p.img.setAttribute('href', map(w, h, parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0)); }, p.drawn ? 120 : 0);
    }
  }
  function setEnv(s) {
    const e = { x: s.win.x - s.screen.x, y: s.win.y - s.screen.y, w: s.screen.width, h: s.screen.height, wall: s.wall }, k = JSON.stringify(e); if (env && env.k === k) return; env = { ...e, k };
    const d = document.documentElement.style; d.setProperty('--wall', s.wall ? `url("${s.wall}")` : 'var(--fallback)'); d.setProperty('--sw', e.w + 'px'); d.setProperty('--sh', e.h + 'px'); all();
  }
  addEventListener('animationend', () => all()); // positions measured mid-animation are slightly off
  const all = () => { for (const h of panes.keys()) sync(h); };
  return { add, sync, all, setEnv };
})();
