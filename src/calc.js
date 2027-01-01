// Small arithmetic parser for the search box. No eval.
function calc(src) {
  const s = src.replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!/^[\d.+\-*/^()%]+$/.test(s) || !/\d/.test(s) || !/[+\-*/^%]/.test(s.slice(1))) return null;
  let i = 0;
  const sum = () => { let v = prod(); while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + prod() : v - prod(); return v; };
  const prod = () => { let v = unary(); while (s[i] === '*' || s[i] === '/') v = s[i++] === '*' ? v * unary() : v / unary(); return v; };
  const unary = () => s[i] === '-' ? (i++, -unary()) : s[i] === '+' ? (i++, unary()) : pow();
  const pow = () => { const b = atom(); return s[i] === '^' ? (i++, b ** unary()) : b; };
  const atom = () => {
    let v;
    if (s[i] === '(') { i++; v = sum(); if (s[i++] !== ')') throw 0; }
    else { const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; v = +m[0]; }
    while (s[i] === '%') { i++; v /= 100; }
    return v;
  };
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? +v.toPrecision(12) : null; } catch { return null; }
}
module.exports = { calc };
