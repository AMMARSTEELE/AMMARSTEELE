const VIEW = new URLSearchParams(location.search).get('view'), root = document.getElementById('root'), call = (c, a) => os.call(c, a).catch(() => null);
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in props) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') for (const s in v) e.style.setProperty(s, v[s]); else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
}
const svg = (inner, attrs) => { const t = document.createElement('template'); t.innerHTML = `<svg ${attrs}>${inner}</svg>`; return t.content.firstChild; }; // only ever given our own markup
const ic = n => svg(ICONS[n] || '', 'class="i" viewBox="0 0 24 24" aria-hidden="true"');
const btn = (label, icon, fn, cls) => h('button', { 'aria-label': label, title: label, class: cls, onclick: fn }, ic(icon));
const put = (el, ...kids) => el.replaceChildren(...kids.flat().filter(Boolean));
const text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const artSrc = (el, m) => { const a = m && m.art; if (el._a !== a) { el._a = a; el.style.backgroundImage = a ? `url("${a}")` : ''; } };
const plate = (src, name) => { const p = h('div', { class: 'plate' }); if (src) p.append(h('img', { src, alt: '' })); else p.append(h('span', {}, (name || '?')[0].toUpperCase())); return p; };
const mediaCtl = () => { const pl = btn('Play or pause', 'play', () => call('media', 'play')); const c = h('div', { class: 'ctl' }, btn('Previous', 'skip-back', () => call('media', 'prev')), pl, btn('Next', 'skip-forward', () => call('media', 'next'))); c.sync = p => { if (c._p !== p) { c._p = p; put(pl, ic(p ? 'pause' : 'play')); } }; return c; };
let S, batt = null; const now = () => new Date();
const time = () => now().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: !S.settings.h24 });
const mains = b => b.charging && b.level === 1 && b.chargingTime === 0; // what a PC with no battery reports

const still = () => S.fx.light || matchMedia('(prefers-reduced-motion:reduce)').matches;
const SPRING = 'linear(0,.28 9%,.78 20%,1.06 30%,1.12 37%,1.04 50%,.985 62%,1 78%,1)'; // one small overshoot, then rest
const anim = (el, frames, o) => { if (!still()) el.animate(frames, { easing: SPRING, duration: 560, fill: 'backwards', ...o }).finished.then(() => Glass.all(), () => {}); };
// A glass of liquid. The surface climbs the walls the way water does; it only moves when the level changes.
let tanks = 0;
function tank(w, ht, label) {
  const id = 't' + ++tanks, r = Math.min(w, ht) * .28, g = svg(`<clipPath id="${id}"><rect x="1" y="1" width="${w - 2}" height="${ht - 2}" rx="${r}"/></clipPath><rect class="wall" x="1" y="1" width="${w - 2}" height="${ht - 2}" rx="${r}"/><g clip-path="url(#${id})"><g class="liq"><path class="fill" d="M0-6Q2 1 ${w * .28} 1L${w * .72} 1Q${w - 2} 1 ${w}-6V${ht + 12}H0Z"/><path class="skin" d="M0-6Q2 1 ${w * .28} 1L${w * .72} 1Q${w - 2} 1 ${w}-6"/></g><rect x="${w * .12}" y="${ht * .14}" width="${Math.max(2, w * .07)}" height="${ht * .5}" rx="3" fill="#fff" opacity=".4"/></g><rect class="rim" x="1" y="1" width="${w - 2}" height="${ht - 2}" rx="${r}"/>`, `class="tank" viewBox="0 0 ${w} ${ht}" width="${w}" height="${ht}"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}`);
  const liq = g.querySelector('.liq'); let last = null;
  g.sync = v => { v = Math.max(0, Math.min(100, v)); if (v === last) return; const big = last != null && Math.abs(v - last) >= 12; last = v; liq.style.transform = `translateY(${ht - 1 - (ht - 9) * v / 100}px)`; if (big && !still()) g.querySelector('.fill').animate([{ transform: 'skewY(0)' }, { transform: 'skewY(7deg)' }, { transform: 'skewY(-4deg)' }, { transform: 'skewY(2deg)' }, { transform: 'skewY(0)' }], { duration: 1100, easing: 'ease-in-out' }); };
  g.sync(0); return g;
}
const leftMs = t => t.paused ? t.left : Math.max(0, t.end - Date.now()), mmss = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const timerCtl = () => { const p = btn('Pause or resume', 'pause', () => call('timer', 'pause')), c = h('div', { class: 'ctl tctl' }, p, btn('End focus', 'square', () => call('timer', 'stop'))); c.sync = on => { if (c._p !== on) { c._p = on; put(p, ic(on ? 'pause' : 'play')); } }; return c; };

const V = {
  bar() {
    let b0; const b = h('div', { class: 'bar hit' }), name = h('span', { class: 'app cut' }), netI = h('button', { 'aria-label': 'Network', onclick: () => call('link', 'wifi') }), bat = h('button', { 'aria-label': 'Battery', onclick: () => call('open', 'control') }), clock = h('button', { class: 'num', onclick: () => call('open', 'control') }), tb = h('button', { onclick: () => call('peek') }), md = h('button', { class: 'mode', hidden: true, onclick: () => call('mode', S.fx.mode) });
    b.append(h('button', { 'aria-label': 'Meniscus menu', onclick: () => call('open', 'menu') }, h('i', { class: 'drop' })), name, h('span', { class: 'grow' }), md, tb, netI, bat, btn('Search', 'search', () => call('open', 'search')), btn('Control center', 'sliders-horizontal', () => call('open', 'control')), clock);
    const art = h('div', { class: 'art' }), t = h('b', { class: 'cut' }), a = h('span', { class: 'cut' }), c = mediaCtl(), isl = h('div', { class: 'island hit', hidden: true }, art, h('div', { class: 'meta' }, t, a), c, h('div', { class: 'wave' }, h('i'), h('i'), h('i'), h('i')));
    const lvl = h('i'), cup = h('div', { class: 'art cup' }, lvl), left = h('span', { class: 'left num' }), tc = timerCtl(), say = h('div', { class: 'say' }); isl.append(cup, left, tc, say); let kind = null, said = 0, m0;
    a.style.display = 'block'; root.append(b, isl); Glass.add(b);
    const tick = () => { if (!S) return; const d = now(); if (S.timer) { const l = leftMs(S.timer); text(left, mmss(l)); lvl.style.transform = `scaleY(${1 - l / S.timer.total})`; } if (batt) { const k = batt.level + '|' + batt.charging; if (k !== b0) { b0 = k; if (!mains(batt)) call('battery', { level: batt.level, charging: batt.charging }); } } text(clock, d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + '  ' + time()); if (batt && !mains(batt)) { put(bat, ic(batt.charging ? 'battery-charging' : 'battery-medium'), Math.round(batt.level * 100) + '%'); bat.hidden = false; } else bat.hidden = true; };
    setInterval(tick, 1000); let n0, p0;
    return () => {
      text(name, S.front); if (n0 !== S.net) { n0 = S.net; put(netI, ic({ wifi: 'wifi', ethernet: 'ethernet-port' }[S.net] || 'wifi-off')); }
      if (p0 !== S.peek) { p0 = S.peek; tb.title = S.peek ? 'Hide the Windows taskbar' : 'Show the Windows taskbar and tray icons'; tb.setAttribute('aria-label', tb.title); put(tb, ic(S.peek ? 'panel-bottom-close' : 'panel-bottom-open')); } tb.hidden = !S.settings.replaceTaskbar;
      if (m0 !== S.fx.mode) { m0 = S.fx.mode; md.hidden = !m0; if (m0) { put(md, ic(S.fx.icon), S.fx.name); md.title = S.fx.name + ' is on. Click to turn it off'; } }
      const m = S.media, k = !S.settings.island ? null : S.toast ? 'toast' : S.timer ? 'timer' : m ? 'media' : null;
      if (k !== kind) { if (!kind) { isl.hidden = false; anim(isl, [{ transform: 'translateX(-50%) scale(.35,.6)', opacity: 0 }, { transform: 'translateX(-50%)', opacity: 1 }], { duration: 480 }); } isl.hidden = !k; kind = k; isl.className = 'island hit ' + k; }
      if (S.toast && said !== S.toast.n) { said = S.toast.n; put(say, ic(S.toast.icon), S.toast.text); }
      if (k === 'timer') { text(t, S.timer.paused ? 'Focus paused' : 'Focus'); text(a, Math.round(S.timer.total / 60000) + ' minutes'); tc.sync(!S.timer.paused); } else if (m) { artSrc(art, m); text(t, m.title); text(a, m.artist || ''); c.sync(m.playing); isl.classList.toggle('playing', m.playing); } tick();
    };
  },
  dock() {
    const RISE = 60, d = h('div', { class: 'dock float hit', 'data-rise': RISE }), wrap = h('div', { class: 'dockwrap' }, d), edge = h('div', { class: 'edge hit' }); root.append(wrap, edge); Glass.add(d);
    const gl = d.querySelector('.gl'), line = svg('<path/>', 'class="surf" aria-hidden="true"'), edgeP = line.firstChild; gl.after(line);
    // The Dock's surface is a liquid: it climbs toward the pointer on a spring and ripples when an app is poured out.
    const L = { c: null, a: 0, v: 0, ripX: 0, rip: 0, t: 0, w: 0, h: 0 };
    const surface = target => {
      const w = d.offsetWidth, ht = d.offsetHeight, now = performance.now(), dt = Math.min(.033, (now - L.t) / 1000 || .016); L.t = now;
      if (S.fx.light) { L.a = L.v = L.rip = 0; } else { L.v += ((target - L.a) * 210 - L.v * 13) * dt; L.a += L.v * dt; L.rip *= Math.exp(-3.4 * dt); if (Math.abs(L.a - target) < .15 && Math.abs(L.v) < 2) { L.a = target; L.v = 0; } if (L.rip < .25) L.rip = 0; }
      const moving = L.v !== 0 || L.a !== target || L.rip > 0; if (!moving && !L.a && w === L.w && ht === L.h && L.flat) return false; L.w = w; L.h = ht; L.flat = !moving && !L.a;
      const R = Math.min(24, ht / 2), s = S.settings.dockSize * .95, x0 = R, x1 = w - R, n = L.flat ? 1 : Math.ceil((x1 - x0) / 7), lim = v => Math.max(0, Math.min(1, v)); let p = `M0 ${RISE + R}Q0 ${RISE} ${R} ${RISE}`;
      for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, damp = lim((x - x0) / 34) * lim((x1 - x) / 34), far = Math.abs(x - L.ripX), y = L.a * Math.exp(-(((x - (L.c ?? 0)) / s) ** 2)) + L.rip * Math.cos(far / 17 - now / 62) * Math.exp(-far / 150); p += `L${x.toFixed(1)} ${(RISE - Math.max(-7, Math.min(RISE - 3, y * damp))).toFixed(1)}`; }
      p += `Q${w} ${RISE} ${w} ${RISE + R}V${RISE + ht - R}Q${w} ${RISE + ht} ${w - R} ${RISE + ht}H${R}Q0 ${RISE + ht} 0 ${RISE + ht - R}Z`; gl.style.clipPath = `path('${p}')`; edgeP.setAttribute('d', p); return moving;
    };
    new ResizeObserver(() => S && !raf && surface(0)).observe(d);
    let sig = '', mx = null, raf = 0, ctx = null, away, drag = null; const sizes = new Map();
    const loop = () => {
      raf = 0; const base = S.settings.dockSize; let busy = false;
      for (const el of d.querySelectorAll('.it')) {
        const r = el.getBoundingClientRect(), dist = mx == null || !S.fx.magnify || ctx ? 1e9 : Math.abs(mx - (r.left + r.width / 2)), k = dist < base * 2.6 ? Math.cos(dist / (base * 2.6) * Math.PI / 2) ** 2 : 0;
        const want = base * (1 + .62 * k), cur = sizes.get(el) || base, nx = Math.abs(want - cur) < .3 ? want : cur + (want - cur) * .28; sizes.set(el, nx); if (nx !== want) busy = true; el.style.width = nx + 'px';
      }
      const over = mx != null && S.fx.magnify && !ctx; if (over) { const x = mx - d.getBoundingClientRect().left; L.c = L.c == null || !L.a ? x : L.c + (x - L.c) * .35; if (Math.abs(x - L.c) > .5) busy = true; }
      if (surface(over ? base * .56 : 0)) busy = true; Glass.sync(d); if (busy) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const closeCtx = () => { if (ctx) { ctx.remove(); ctx = null; d.classList.remove('menuopen'); kick(); } };
    const show = v => { clearTimeout(away); if (v) wrap.classList.remove('away'); else if (S.fx.autohide && !ctx) away = setTimeout(() => wrap.classList.add('away'), 500); };
    d.addEventListener('mousemove', e => { mx = e.clientX; kick(); show(true); }); d.addEventListener('mouseleave', () => { mx = null; kick(); show(false); setTimeout(() => ctx && !ctx.matches(':hover') && !d.matches(':hover') && closeCtx(), 700); }); edge.addEventListener('mouseenter', () => show(true));
    const open = (it, el) => {
      closeCtx(); const mi = (t, f) => h('button', { class: 'cut', onclick: () => { closeCtx(); f(); } }, t), k = [];
      for (const w of it.windows.slice(0, 5)) k.push(mi(w.title.length > 36 ? w.title.slice(0, 35) + '…' : w.title, () => call('activate', w.hwnd))); if (k.length) k.push(h('hr'));
      if (it.pinned) k.push(mi('Remove from Dock', () => call('unpin', it.id))); else if (!it.id.startsWith('exe:')) k.push(mi('Keep in Dock', () => call('pin', it.id)));
      if (it.windows.length) k.push(mi(it.windows.length > 1 ? 'Close all windows' : 'Close window', () => call('closeApp', it.id)));
      if (!k.length) return; ctx = h('div', { class: 'ctx float hit' }, k); ctx.addEventListener('mouseleave', () => setTimeout(() => ctx && !ctx.matches(':hover') && closeCtx(), 500)); root.append(ctx); d.classList.add('menuopen');
      const r = el.getBoundingClientRect(); ctx.style.left = Math.max(8, Math.min(innerWidth - ctx.offsetWidth - 8, r.left + r.width / 2 - ctx.offsetWidth / 2)) + 'px'; Glass.add(ctx);
    };
    const item = it => {
      const el = h('div', { class: `it${it.windows.length ? ' run' : ''}${it.front ? ' front' : ''}`, role: 'button', 'aria-label': it.name, 'data-id': it.id }, plate(it.icon, it.name), h('span', { class: 'tip' }, it.name));
      el.addEventListener('contextmenu', e => { e.preventDefault(); open(it, el); });
      el.addEventListener('pointerdown', e => { if (e.button) return; closeCtx(); drag = { el, x: e.clientX, on: false, pinned: it.pinned }; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', e => { if (!drag || drag.el !== el || !drag.pinned) return; if (!drag.on && Math.abs(e.clientX - drag.x) < 9) return; drag.on = true; for (const o of d.querySelectorAll('.it[data-pin]')) { if (o === el) continue; const r = o.getBoundingClientRect(), mid = r.left + r.width / 2, before = el.compareDocumentPosition(o) & 4; if (before && e.clientX > mid) o.after(el); else if (!before && e.clientX < mid) o.before(el); } });
      el.addEventListener('pointerup', () => { const g = drag; drag = null; if (!g) return; if (g.on) return call('reorder', [...d.querySelectorAll('.it[data-pin]')].map(x => x.dataset.id)); const r = el.getBoundingClientRect(); L.ripX = r.left + r.width / 2 - d.getBoundingClientRect().left; L.rip = it.windows.length ? 7 : 13; L.t = performance.now(); kick(); if (!it.windows.length) { el.classList.add('bounce'); setTimeout(() => el.classList.remove('bounce'), 1600); } call('dock', it.id); });
      if (it.pinned) el.dataset.pin = ''; return el;
    };
    const fixed = (name, icon, fn) => h('div', { class: 'it', role: 'button', 'aria-label': name, onclick: fn }, h('div', { class: 'plate' }, ic(icon)), h('span', { class: 'tip' }, name));
    return () => {
      document.documentElement.style.setProperty('--d', S.settings.dockSize + 'px'); edge.hidden = !S.fx.autohide; if (!S.fx.autohide) wrap.classList.remove('away'); else if (mx == null) show(false);
      const s = JSON.stringify([S.dock, S.settings.dockSize, S.fx.light]); if (s === sig || drag?.on) return; sig = s;
      const old = [...d.querySelectorAll('.it')].map(e => [e.getAttribute('aria-label'), sizes.get(e)]), pins = S.dock.filter(x => x.pinned), run = S.dock.filter(x => !x.pinned);
      for (const e of [...d.children]) if (!e.matches('.gl,.surf')) e.remove();
      d.append(fixed('Apps', 'layout-grid', () => call('open', 'launchpad')), ...pins.map(item)); if (run.length) d.append(h('i', { class: 'sep' }), ...run.map(item)); d.append(h('i', { class: 'sep' }), fixed('Recycle Bin', 'trash-2', () => call('link', 'bin')));
      for (const e of d.querySelectorAll('.it')) { const o = old.find(x => x[0] === e.getAttribute('aria-label')); if (o && o[1]) { sizes.set(e, o[1]); e.style.width = o[1] + 'px'; } } kick();
    };
  },
  menu() {
    const armed = {}, mi = (t, i, f) => h('button', { onclick: f }, ic(i), t), act = k => () => call('act', k);
    const danger = (t, i, k) => { const b = h('button', { onclick: () => { if (armed[k]) { call('hide', 'menu'); return call('power', k); } armed[k] = 1; b.lastChild.textContent = 'Click again to ' + t.toLowerCase(); setTimeout(() => { armed[k] = 0; b.lastChild.textContent = t; }, 3000); } }, ic(i), document.createTextNode(t)); return b; };
    root.append(Glass.add(h('div', { class: 'panel list' }, mi('Meniscus Settings', 'settings', act('open:settings')), mi('All Apps', 'layout-grid', act('open:launchpad')), mi('Windows Settings', 'sliders-horizontal', act('link:settings')), h('hr'), mi('Lock Screen', 'lock', act('lock')), mi('Sleep', 'moon', act('sleep')), danger('Restart', 'power', 'restart'), danger('Shut down', 'power', 'shutdown'), h('hr'), mi('Quit and restore taskbar', 'x', act('quit')))));
  },
  control() {
    const radio = (kind, label, icon, link) => { const sub = h('small', { class: 'cut' }, '…'), b = h('div', { class: 'tile wide' }, h('button', { class: 'dot', 'aria-label': 'Turn ' + label + ' on or off', onclick: async () => { const r = b.dataset.has ? await call('radios', { kind, on: !b.classList.contains('on') }) : null; r ? paint(r) : call('link', link); } }, ic(icon)), h('button', { style: { 'text-align': 'left', 'min-width': 0 }, onclick: () => call('link', link) }, h('b', {}, label), sub)); b.style.display = 'flex'; b.paint = r => { const v = r && r[kind]; if (v == null) delete b.dataset.has; else b.dataset.has = 1; b.classList.toggle('on', !!v); text(sub, v == null ? (kind === 'WiFi' && S.net === 'ethernet' ? 'Using cable' : 'Open settings') : v ? 'On' : 'Off'); }; return b; };
    const wifi = radio('WiFi', 'Wi-Fi', 'wifi', 'wifi'), bt = radio('Bluetooth', 'Bluetooth', 'bluetooth', 'bluetooth'), paint = r => { wifi.paint(r); bt.paint(r); };
    const art = h('div', { class: 'art' }), t = h('b', { class: 'cut' }), a = h('small', { class: 'cut' }), c = mediaCtl(), meta = h('div', { style: { 'min-width': 0 } }, t, a); t.style.display = a.style.display = 'block';
    const rnd = (l, i, f) => btn(l, i, f, 'tile round'), dark = rnd('Light or dark mode', 'contrast', async () => dark.classList.toggle('on', !!await call('dark', true))), go = k => () => { call('hide', 'control'); call('link', k); };
    const slider = (label, fn) => { let busy = 0, q; const r = h('input', { type: 'range', min: 0, max: 100, 'aria-label': label, oninput: () => { busy = Date.now(); fill(); clearTimeout(q); q = setTimeout(() => fn(+r.value), 40); } }); const fill = () => r.style.setProperty('--v', r.value + '%'); r.sync = v => { r.disabled = v == null; if (v == null) { r.value = 0; fill(); } if (v != null && Date.now() - busy > 900) { r.value = v; fill(); } }; return r; };
    const bri = slider('Brightness', v => call('brightness', v)), vol = slider('Volume', v => call('volume', v)), mute = btn('Mute', 'volume-2', () => call('mute', !(S.volume && S.volume.mute))), note = h('small', { hidden: true }, 'This screen only changes brightness with its own buttons.');
    const modes = [['focus', 'Focus', 'timer'], ['gaming', 'Gaming', 'gamepad-2'], ['saver', 'Saver', 'leaf']].map(([id, n, i]) => { const b = h('button', { class: 'tile md', 'aria-pressed': 'false', onclick: () => call('mode', id) }, ic(i), n); b.id = 'm-' + id; return b; });
    root.append(Glass.add(h('div', { class: 'panel cc' }, h('div', { class: 'modes' }, modes), wifi, h('div', { class: 'tile now' }, h('div', { class: 'row' }, art), meta, c), bt, dark, rnd('Do not disturb settings', 'bell-off', go('focus')), rnd('Take a screenshot', 'camera', go('screenshot')), rnd('Cast to a screen', 'cast', go('project')),
      h('div', { class: 'tile slide' }, h('b', {}, 'Display'), h('div', { class: 'row' }, ic('sun-dim'), bri, ic('sun')), note), h('div', { class: 'tile slide' }, h('b', {}, 'Sound'), h('div', { class: 'row' }, mute, vol, ic('volume-2'))))));
    const refresh = async () => { paint(await call('radios')); dark.classList.toggle('on', !!await call('dark')); const b = await call('brightness'); bri.sync(b); note.hidden = b != null; };
    return () => { for (const b of modes) { const on = b.id === 'm-' + S.fx.mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } if (S.opened || !wifi._r) { wifi._r = 1; refresh(); } const m = S.media; artSrc(art, m); text(t, m ? m.title : 'Nothing playing'); text(a, m ? m.artist || '' : 'Start music in any app'); c.sync(m && m.playing); vol.sync(S.volume ? S.volume.level : null); const mu = !!(S.volume && S.volume.mute); if (mute._m !== mu) { mute._m = mu; put(mute, ic(mu ? 'volume-x' : 'volume')); } };
  },
  search() {
    const inp = h('input', { placeholder: 'Search apps, files and the web', 'aria-label': 'Search', spellcheck: 'false' }), res = h('div', { class: 'res' }); let rows = [], sel = 0, run = 0;
    root.append(h('div', { class: 'panel' }, Glass.add(h('div', { class: 'search float' }, h('div', { class: 'top' }, ic('search'), inp), res))));
    const go = r => r && ({ app: () => call('launch', r.id), calc: () => call('copy', r.value), action: () => call('act', r.id), file: () => call('openFile', r.id), web: () => call('web', r.q) })[r.kind]();
    const draw = () => { sel = Math.min(sel, Math.max(0, rows.length - 1)); put(res, rows.map((r, i) => { if (r.kind === 'app' && !r.icon && !r.asked) { r.asked = 1; call('icon', r.id).then(u => { if (u && rows.includes(r)) { r.icon = u; draw(); } }); } const p = r.kind === 'app' ? plate(r.icon, r.name) : h('div', { class: 'plate' }, ic({ calc: 'calculator', file: 'file', web: 'globe', action: 'zap' }[r.kind])); return h('div', { class: i === sel ? 'sel' : '', onclick: () => go(r), onmousemove: () => { if (sel !== i) { sel = i; [...res.children].forEach((c, j) => c.classList.toggle('sel', j === i)); } } }, p, h('p', {}, h('b', { class: 'cut' }, r.name), h('small', { class: 'cut' }, r.kind === 'calc' ? 'Press Enter to copy' : r.sub))); })); res.children[sel]?.scrollIntoView({ block: 'nearest' }); };
    const query = async () => { const q = inp.value, me = ++run; if (!q.trim()) { rows = []; return draw(); } sel = 0; const web = { kind: 'web', name: `Search the web for “${q}”`, sub: 'Google', q }, a = await call('search', q) || []; if (me !== run) return; rows = [...a, web]; draw(); await new Promise(r => setTimeout(r, 120)); if (me !== run) return; const f = await call('files', q) || []; if (me !== run) return; rows = [...a, ...f, web]; draw(); };
    inp.addEventListener('input', query); addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length; draw(); } } else if (e.key === 'Enter') go(rows[sel]); });
    return () => { if (S.opened) { inp.value = ''; query(); inp.focus(); anim(root.querySelector('.search'), [{ transform: 'scale(.4,.72)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460 }); } };
  },
  launchpad() {
    const inp = h('input', { placeholder: 'Search', 'aria-label': 'Search apps' }), grid = h('div', { class: 'grid' }), dots = h('div', { class: 'dots' }), box = h('div', { class: 'launch', 'data-blur': 26, 'data-bend': 0, onclick: e => { if ([box, grid, dots].includes(e.target)) call('hide', 'launchpad'); } }, inp, grid, dots); root.append(Glass.add(box));
    let apps = [], page = 0, lock = 0; const icons = new Map();
    const draw = () => {
      const q = inp.value.trim().toLowerCase(), l = apps.filter(a => a.name.toLowerCase().includes(q)), n = Math.max(1, Math.ceil(l.length / 35)); page = Math.max(0, Math.min(page, n - 1));
      put(grid, l.slice(page * 35, page * 35 + 35).map(a => { const p = plate(icons.get(a.id), a.name); if (!icons.has(a.id)) call('icon', a.id).then(u => { if (u) { icons.set(a.id, u); put(p, h('img', { src: u, alt: '' })); } }); return h('button', { onclick: () => call('launch', a.id), title: a.name + ' (right-click to keep in Dock)', oncontextmenu: () => { call('pin', a.id); p.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(18px)' }, { transform: 'translateY(0)' }], 320); } }, p, h('span', { class: 'cut' }, a.name)); }));
      put(dots, n > 1 ? Array.from({ length: n }, (_, i) => h('button', { 'aria-label': 'Page ' + (i + 1), class: i === page ? 'on' : '', onclick: () => { page = i; draw(); } })) : []); grid._l = l;
    };
    inp.addEventListener('input', () => { page = 0; draw(); }); box.addEventListener('wheel', e => { if (Date.now() - lock < 350 || Math.abs(e.deltaY + e.deltaX) < 8) return; lock = Date.now(); page += e.deltaY + e.deltaX > 0 ? 1 : -1; draw(); });
    addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === inp && grid._l[0]) call('launch', grid._l[0].id); if (e.key === 'PageDown') { page++; draw(); } if (e.key === 'PageUp') { page--; draw(); } });
    return async () => { if (S.opened) { inp.value = ''; page = 0; inp.focus(); apps = await call('apps') || []; draw(); [...grid.children].forEach((b, i) => anim(b, [{ transform: 'translateY(26px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 22 * Math.hypot(i % 7 - 3, Math.floor(i / 7) - 2), duration: 520 })); } };
  },
  settings() {
    let tab = 'Look'; const side = h('div', { class: 'side' }), body = h('div', { class: 'body' }); root.append(Glass.add(h('div', { class: 'panel set float', 'data-blur': 22 }, side, body)));
    const set = (k, v) => call('set', { [k]: v }), opt = (t, s, ...c) => h('div', { class: 'opt' }, h('div', {}, t, s && h('small', {}, s)), ...c), sw = (l, v, f) => h('button', { class: 'sw', role: 'switch', 'aria-checked': String(!!v), 'aria-label': l, onclick: () => f(!v) }), tog = (t, s, k) => opt(t, s, sw(t, S.settings[k], v => set(k, v))), b = (t, f) => h('button', { class: 'btn', onclick: f }, t);
    const pages = {
      Look: s => [h('div', { class: 'themes' }, ['auto', 'silver', 'blue', 'pink', 'black'].map(t => h('button', { class: s.theme === t ? 'on' : '', onclick: () => set('theme', t) }, h('i', { style: { 'background-image': t === 'auto' ? `url("${S.wall}")` : `url(../../assets/walls/${t}.jpg)` } }), t === 'auto' ? 'My wallpaper' : t[0].toUpperCase() + t.slice(1)))),
        h('div', { class: 'card' }, (s.theme !== 'auto' || s.originalWallpaper) && opt('Matching wallpaper', s.theme === 'auto' ? 'The colors come from the wallpaper you have now.' : 'Changes your Windows wallpaper to go with this color.', s.theme !== 'auto' && b('Use it', () => call('wallpaper', s.theme)), s.originalWallpaper && b('Put mine back', () => call('wallpaper', 'restore'))), tog('Tinted icons', 'Color every app icon to match the theme.', 'tinted'))],
      Modes: s => [h('div', { class: 'card' }, [['focus', 'Focus', 'Leaves only the clock and a timer, and hides the Dock until you need it.'], ['gaming', 'Gaming', 'Closes the widgets and turns off glass effects and animation.'], ['saver', 'Battery saver', 'Keeps everything on screen without the glass effects and animation.']].map(([id, n, d]) => opt(n, d, sw(n, S.fx.mode === id, () => call('mode', id))))),
        h('div', { class: 'card' }, (() => { const v = h('small', { class: 'num' }, s.focusMins + ' minutes'); return h('div', { class: 'opt' }, h('div', {}, 'Focus length', v), h('input', { type: 'range', min: 5, max: 90, step: 5, value: s.focusMins, 'aria-label': 'Focus length', style: { '--v': (s.focusMins - 5) / .85 + '%' }, oninput: e => { e.target.style.setProperty('--v', (e.target.value - 5) / .85 + '%'); text(v, e.target.value + ' minutes'); }, onchange: e => set('focusMins', +e.target.value) })); })(), tog('Save battery by itself', 'Turns on battery saver at 20%, and off again when you plug in.', 'autoSaver')),
        h('small', {}, 'Ctrl + Alt + M steps through the modes.')],
      Dock: s => [h('div', { class: 'card' }, opt('Size', null, h('input', { type: 'range', min: 40, max: 80, value: s.dockSize, 'aria-label': 'Dock size', style: { '--v': (s.dockSize - 40) / .4 + '%' }, oninput: e => e.target.style.setProperty('--v', (e.target.value - 40) / .4 + '%'), onchange: e => set('dockSize', +e.target.value) })), tog('Magnify icons', 'Icons grow under the pointer.', 'magnify'), tog('Hide until needed', 'Move the pointer to the bottom edge to bring the Dock back.', 'autohide')),
        h('div', { class: 'card' }, tog('Replace the Windows taskbar', 'It comes back whenever you quit Meniscus. Ctrl+Alt+T shows it for a moment.', 'replaceTaskbar'))],
      'Menu bar': () => [h('div', { class: 'card' }, tog('Island', 'Shows what is playing at the top of the screen. Point at it for controls.', 'island'), tog('24-hour clock', null, 'h24'))],
      Widgets: s => [h('div', { class: 'card' }, Object.entries({ clock: 'Clock', calendar: 'Calendar', weather: 'Weather', music: 'Turntable', system: 'Processor and memory', battery: 'Battery', timer: 'Focus timer', notes: 'Notes' }).map(([id, n]) => opt(n, null, sw(n, s.widgets[id].on, on => call('widget', { id, on }))))),
        h('div', { class: 'card' }, (() => { const i = h('input', { class: 'txt', placeholder: 'City', value: s.city ? s.city.name : '', 'aria-label': 'City' }), m = h('small', {}, 'Sent to open-meteo.com to get the forecast.'); return h('div', { class: 'opt' }, h('div', {}, 'Weather city', m), i, b('Save', async () => { const q = i.value.trim(), r = await call('city', q); text(m, !q ? 'Weather is off.' : r ? 'Showing ' + r.name + '.' : 'Could not find that city. Check the spelling and your connection.'); })); })(), opt('Fahrenheit', null, sw('Fahrenheit', s.units === 'f', v => set('units', v ? 'f' : 'c')))), h('small', {}, 'Drag a widget to move it. Right-click one to remove it.')],
      General: s => [h('div', { class: 'card' }, opt('Open when I sign in', null, sw('Open when I sign in', s.login, v => call('login', v))), opt('Search', 'Press ' + (S.shortcut || 'the search button').replace(/\+/g, ' + ').replace('Control', 'Ctrl') + ' from anywhere.'), opt('Quit', 'Ctrl + Alt + Q also works. Your Windows taskbar returns.', b('Quit Meniscus', () => call('quit'))))],
    };
    let sig = ''; const draw = force => { const k = tab + S.fx.mode + JSON.stringify(S.settings); if ((k === sig && !force) || body.contains(document.activeElement) && document.activeElement.matches('.txt')) return; sig = k; const f = body.contains(document.activeElement) && document.activeElement.getAttribute('aria-label'), y = body.scrollTop; put(side, btn('Close', 'x', () => call('hide', 'settings'), 'close'), Object.keys(pages).map(p => h('button', { class: p === tab ? 'on' : '', onclick: () => { tab = p; draw(true); } }, p))); put(body, h('h1', {}, tab), pages[tab](S.settings)); body.scrollTop = y; if (f) [...body.querySelectorAll('[aria-label]')].find(x => x.getAttribute('aria-label') === f)?.focus({ preventScroll: true }); };
    return () => draw();
  },
  widgets() {
    let order = 0; const els = {}, wx = c => c === 0 ? 'sun' : c <= 2 ? 'cloud-sun' : c === 3 ? 'cloud' : c <= 48 ? 'cloud-fog' : c >= 95 ? 'cloud-lightning' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'cloud-snow' : 'cloud-rain', said = c => c === 0 ? 'Clear' : c <= 2 ? 'Partly cloudy' : c === 3 ? 'Cloudy' : c <= 48 ? 'Fog' : c >= 95 ? 'Thunderstorm' : wx(c) === 'cloud-snow' ? 'Snow' : 'Rain';
    const mk = {
      clock(e) { let t = ''; for (let i = 0; i < 60; i++) t += `<line x1="50" y1="${i % 5 ? 5 : 4}" x2="50" y2="${i % 5 ? 7 : 10}" transform="rotate(${i * 6} 50 50)" stroke-width="${i % 5 ? .7 : 1.8}" opacity="${i % 5 ? .45 : 1}"/>`; const s = svg(`<g stroke="currentColor" stroke-linecap="round">${t}<line id="hh" x1="50" y1="50" x2="50" y2="27" stroke-width="4.5"/><line id="mm" x1="50" y1="50" x2="50" y2="14" stroke-width="3.2"/></g><g id="ss"><line x1="50" y1="59" x2="50" y2="11" stroke="var(--accent)" stroke-width="1.2" stroke-linecap="round"/><circle cx="50" cy="50" r="2.6" fill="var(--accent)"/></g>`, 'viewBox="0 0 100 100" role="img" aria-label="Clock"'); e.append(s); const r = (i, a) => s.querySelector(i).setAttribute('transform', `rotate(${a} 50 50)`); return () => { const d = now(), m = d.getMinutes() + d.getSeconds() / 60; r('#hh', (d.getHours() % 12 + m / 60) * 30); r('#mm', m * 6); r('#ss', d.getSeconds() * 6); }; },
      calendar(e) { const c = h('div', { class: 'cal' }), t = h('h3'); e.append(t, c); let k; return () => { const d = now(), key = d.toDateString(); if (k === key) return; k = key; text(t, d.toLocaleDateString([], { month: 'long', year: 'numeric' })); const first = new Date(d.getFullYear(), d.getMonth(), 1).getDay(), n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); put(c, [...'SMTWTFS'].map(x => h('span', { class: 'soft' }, x)), Array.from({ length: first }, () => h('span')), Array.from({ length: n }, (_, i) => h('span', { class: i + 1 === d.getDate() ? 'today' : '' }, String(i + 1)))); }; },
      weather(e) { let k; return () => { const w = S.weather, c = S.settings.city, key = JSON.stringify([w, c]); if (k === key) return; k = key; const gl = e.querySelector('.gl'), rm = e.querySelector('.rm'); if (!c || !w || w.error) return put(e, gl, rm, h('div', { class: 'top' }, 'Weather', ic('cloud-sun')), h('div', { class: 'foot' }, !c ? h('button', { class: 'btn', onclick: () => call('open', 'settings') }, 'Choose a city') : w ? 'Can’t reach the forecast. Trying again soon.' : 'Loading…')); put(e, gl, rm, h('div', { class: 'top' }, h('span', { class: 'cut' }, c.name), ic(!w.day && w.code <= 2 ? (w.code ? 'cloud-moon' : 'moon') : wx(w.code))), h('div', { class: 'big' }, Math.round(w.temp) + '°'), h('div', { class: 'foot' }, said(w.code), h('br'), h('small', {}, `High ${Math.round(w.hi)}°  Low ${Math.round(w.lo)}°`))); }; },
      music(e) { e.classList.add('m'); const art = h('div', { class: 'art' }), t = h('b', { class: 'cut' }), a = h('small', { class: 'cut' }), c = mediaCtl(); a.style.display = 'block'; e.append(h('div', { class: 'deck' }, h('div', { class: 'disc' }, art)), svg('<circle cx="26" cy="16" r="13" fill="#d4d7e0"/><circle cx="26" cy="16" r="8" fill="#8f94a3"/><circle cx="26" cy="16" r="4" fill="#eceef3"/><path d="M26 16V88L17 108" fill="none" stroke="#dfe2ea" stroke-width="4.5" stroke-linejoin="round"/><path d="M19 102l-9 19 9 4 8-19z" fill="#eceef3"/><path d="M11 119l8 4-2 4-8-4z" fill="#f2512b"/>', 'class="arm" viewBox="0 0 40 130"'), h('div', { class: 'song' }, t, a), c); return () => { const m = S.media; e.classList.toggle('playing', !!(m && m.playing)); artSrc(art, m); text(t, m ? m.title : 'Nothing playing'); text(a, m ? m.artist || '' : 'Start music in any app'); c.sync(!!(m && m.playing)); }; },
      system(e) { const one = l => { const k = tank(50, 82, l), n = h('b', { class: 'num' }), x = h('div', { class: 'g' }, h('div', { class: 'cupn' }, k, n), l); x.sync = v => { k.sync(v); text(n, v + '%'); }; return x; }, c = one('CPU'), m = one('Memory'); e.append(h('div', { class: 'top' }, 'This PC'), h('div', { class: 'rings' }, c, m)); return () => { if (S.sys) { c.sync(S.sys.cpu); m.sync(S.sys.mem); } }; },
      battery(e) { const g = tank(136, 62, 'Battery level'), n = h('b', { class: 'num' }), t = h('div', { class: 'foot' }); e.append(h('div', { class: 'top' }, 'Battery'), h('div', { class: 'cupn wide1' }, g, n), t); return () => { if (!batt) return; const v = Math.round(batt.level * 100); g.sync(v); text(n, v + '%'); text(t, mains(batt) ? 'Plugged in' : batt.charging ? 'Charging' : 'On battery'); }; },
      timer(e) { // the glass fills as the session goes on
        const g = tank(46, 102), n = h('div', { class: 'big num' }), s = h('small'), go = h('button', { class: 'btn', onclick: () => call('timer', 'start') }, 'Start'), c = timerCtl(); e.append(h('div', { class: 'top' }, 'Focus'), h('div', { class: 'fill' }, g), h('div', { class: 'side2' }, n, s), h('div', { class: 'foot' }, go, c));
        return () => { const t = S.timer, l = t ? leftMs(t) : S.settings.focusMins * 60000; text(n, t ? mmss(l) : String(S.settings.focusMins)); n.classList.toggle('run', !!t); text(s, t ? (t.paused ? 'Paused' : 'left') : 'minutes'); g.sync(t ? Math.round(1000 * (1 - l / t.total)) / 10 : 0); go.hidden = !!t; c.hidden = !t; if (t) c.sync(!t.paused); };
      },
      notes(e) { const i = h('textarea', { placeholder: 'Write something…', 'aria-label': 'Notes' }); let q; e.append(h('h3', {}, 'Notes'), i); i.addEventListener('pointerdown', () => call('typing', true)); i.addEventListener('input', () => { clearTimeout(q); q = setTimeout(() => call('set', { notes: i.value }), 400); }); addEventListener('blur', () => { i.blur(); call('typing', false); }); return () => { if (document.activeElement !== i) i.value = S.settings.notes; }; },
    };
    const sync = () => {
      if (!S || S.covered) return; // nobody can see the widgets
      for (const id in mk) {
        const cfg = S.settings.widgets[id], on = S.fx.widgets ? S.fx.widgets.includes(id) && (id === 'timer' || cfg.on) : cfg.on; let e = els[id], fresh = false; if (!on) { if (e) { e.remove(); delete els[id]; Glass.all(); } continue; }
        if (!e) {
          e = els[id] = h('section', { class: `w float hit ${id}` }); root.append(e); Glass.add(e); e.append(h('button', { class: 'rm', 'aria-label': 'Remove widget', onclick: () => call('widget', { id, on: false }) }, ic('x'))); e.up = mk[id](e); fresh = true; let g = null;
          e.addEventListener('contextmenu', ev => { ev.preventDefault(); e.classList.toggle('edit'); });
          e.addEventListener('pointerdown', ev => { if (ev.button || ev.target.closest('button,textarea')) return; g = { dx: ev.clientX - e.offsetLeft, dy: ev.clientY - e.offsetTop }; e.setPointerCapture(ev.pointerId); });
          e.addEventListener('pointermove', ev => { if (!g) return; e.classList.add('drag'); const sn = (v, m) => Math.max(0, Math.min(m, Math.round(v / 8) * 8)); e.style.left = sn(ev.clientX - g.dx, innerWidth - e.offsetWidth) + 'px'; e.style.top = sn(ev.clientY - g.dy, innerHeight - e.offsetHeight) + 'px'; Glass.sync(e); });
          e.addEventListener('pointerup', () => { if (!g) return; g = null; if (e.classList.contains('drag')) { e.classList.remove('drag'); call('widget', { id, x: e.offsetLeft, y: e.offsetTop }); } });
        }
        if (!e.classList.contains('drag')) { const l = Math.min(cfg.x, innerWidth - e.offsetWidth) + 'px', t = Math.min(cfg.y, innerHeight - e.offsetHeight) + 'px'; if (e.style.left !== l || e.style.top !== t) { e.style.left = l; e.style.top = t; Glass.sync(e); } }
        e.up(); if (fresh) anim(e, [{ transform: 'translateY(-34px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 55 * (order++ % 8), duration: 640 });
      }
    };
    setInterval(sync, 1000); return sync;
  },
};

const update = V[VIEW]();
os.on(s => { S = s; const d = document.documentElement, auto = s.settings.theme === 'auto' && s.auto; d.dataset.theme = s.settings.theme; const dark = auto ? auto.dark : s.settings.theme === 'black'; d.toggleAttribute('data-dark', dark); d.toggleAttribute('data-light', s.fx.light); const vk = auto ? JSON.stringify(auto.vars) : ''; if (vk !== d._v) { d._v = vk; for (const k of d._k || []) d.style.removeProperty(k); d._k = auto ? Object.keys(auto.vars) : []; for (const k of d._k) d.style.setProperty(k, auto.vars[k]); } d.toggleAttribute('data-tinted', s.settings.tinted); d.style.setProperty('--ta', dark ? (s.lum < .35 ? .42 : .68) : s.lum > .6 ? .52 : .7); d.toggleAttribute('data-paused', s.full || (VIEW === 'widgets' && s.covered)); Glass.setEnv(s); if (s.opened) { const p = root.firstElementChild; p.style.animation = 'none'; p.offsetWidth; p.style.animation = ''; } update && update(); });
if (['bar', 'dock', 'widgets'].includes(VIEW)) { let was = false; const hit = v => { if (v !== was) { was = v; os.hit(v); } }; addEventListener('mousemove', e => hit(e.buttons > 0 || !!document.elementFromPoint(e.clientX, e.clientY)?.closest('.hit'))); document.addEventListener('mouseleave', () => hit(false)); }
else addEventListener('keydown', e => { if (e.key === 'Escape') call('hide', VIEW); });
navigator.getBattery?.().then(b => { batt = b; }).catch(() => {}); call('ready');
