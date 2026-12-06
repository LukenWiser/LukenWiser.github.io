// =====================================================================
// PIXEL ART: the Kit method. Each character is a skeleton of capsules
// drawn into a 32×32 grid, shaded by its neighbours, then outlined.
// The world is drawn at 180 pixels tall and scaled up without blur.
// =====================================================================
const INK = '#16131f';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const TAU = Math.PI * 2;
const RGB = new Map(); const h2r = h => { let v = RGB.get(h); if (!v) { const n = parseInt(h.slice(1, 7), 16); v = [n >> 16 & 255, n >> 8 & 255, n & 255]; RGB.set(h, v); } return v; };
const r2h = (r, gg, b) => '#' + [r, gg, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const MIX = new Map(); const mixC = (a, b, t) => { const k = a + b + t; let v = MIX.get(k); if (!v) { const A = h2r(a), B = h2r(b); v = r2h(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); MIX.set(k, v); } return v; };
const lt = (c, t = 0.35) => mixC(c, '#ffffff', t), dk = (c, t = 0.35) => mixC(c, '#1d1530', t);
const M3 = c => [c, dk(c, 0.32), lt(c, 0.3)]; // base, shade, highlight
let g = null;
function useCtx(c) { g = c; g.imageSmoothingEnabled = false; }
const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function mk(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; const old = g; g = x; f(x, w, h); g = old; return c; }
function disc(x, y, r, c) { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); R(c, x - w, y + dy, w * 2 + 1, 1); } }

// ---------- the 32×32 grid
const FW = 32, FH = 32, col = new Array(FW * FH).fill(null), part = new Uint16Array(FW * FH), matOf = [];
let pid = 0;
function clear() { col.fill(null); part.fill(0); matOf.length = 1; pid = 0; }
function capsule(x0, y0, x1, y1, r, m) { pid++; matOf[pid] = m; const minx = Math.floor(Math.min(x0, x1) - r), maxx = Math.ceil(Math.max(x0, x1) + r), miny = Math.floor(Math.min(y0, y1) - r), maxy = Math.ceil(Math.max(y0, y1) + r), dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6;
  for (let y = Math.max(0, miny); y <= Math.min(FH - 1, maxy); y++) for (let x = Math.max(0, minx); x <= Math.min(FW - 1, maxx); x++) { const px = x + 0.5, py = y + 0.5, t = clamp(((px - x0) * dx + (py - y0) * dy) / L, 0, 1), ex = px - x0 - dx * t, ey = py - y0 - dy * t; if (ex * ex + ey * ey <= r * r) { col[y * FW + x] = m[0]; part[y * FW + x] = pid; } } }
const dot = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < FW && y < FH) col[y * FW + x] = c; };
function shade() {
  const out = col.slice();
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const i = y * FW + x, p = part[i]; if (!p || !matOf[p] || !col[i]) continue; const m = matOf[p];
    const dn = y + 1 < FH ? part[i + FW] : 0, rt = x + 1 < FW ? part[i + 1] : 0, up = y > 0 ? part[i - FW] : 0;
    if (dn !== p || (rt !== p && dn !== p)) out[i] = m[1]; else if (up !== p && m[2]) out[i] = m[2]; }
  for (let i = 0; i < out.length; i++) col[i] = out[i];
  const o2 = col.slice();
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const i = y * FW + x; if (col[i]) continue; if ((x > 0 && col[i - 1]) || (x < FW - 1 && col[i + 1]) || (y > 0 && col[i - FW]) || (y < FH - 1 && col[i + FW])) o2[i] = INK; }
  for (let i = 0; i < o2.length; i++) col[i] = o2[i];
}
function toImage(img, flip) { const d = img.data; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const c = col[y * FW + (flip ? FW - 1 - x : x)], o = (y * FW + x) * 4; if (!c) { d[o + 3] = 0; continue; } const v = h2r(c); d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255; } }
function bake(draw) { clear(); draw(); shade(); const c = document.createElement('canvas'); c.width = FW; c.height = FH; const cx = c.getContext('2d'), im = cx.createImageData(FW, FH); toImage(im, false); cx.putImageData(im, 0, 0); return c; }

// ---------- the hero: you pick the look, the shop picks the gear
const LOOK = {
  hair: ['spiky', 'short', 'long', 'ponytail', 'bob', 'curly', 'buns', 'mohawk', 'braid', 'bald'],
  hairName: { spiky: 'Spiky', short: 'Short', long: 'Long', ponytail: 'Ponytail', bob: 'Bob', curly: 'Curly', buns: 'Buns', mohawk: 'Mohawk', braid: 'Braid', bald: 'Bald' },
  hairC: ['#2b1d1a', '#5a3a2e', '#8a5a3c', '#c98a5a', '#f2d27a', '#fff4d6', '#e4572e', '#ff8ac0', '#a67cff', '#3fb6ff', '#5fd35a', '#9aa8c0'],
  skin: ['#ffe0c4', '#f7c9a0', '#e8a878', '#c98a5a', '#a0663c', '#7a4a2a', '#5a3420', '#9de08a'],
  eyes: ['#2b1d1a', '#5a3a2e', '#3a6ea5', '#3fb64a', '#7a8a9a', '#a67cff', '#e4572e', '#ffd23d'],
  cloth: ['#e4202f', '#ff8a3d', '#ffd23d', '#5fd35a', '#2f8a5a', '#3fb6ff', '#2f5e9e', '#46305e', '#a67cff', '#ff5ea8', '#f4f4f4', '#5c6680', '#3a2d50', '#8a5a3c'],
};
const DEF_LOOK = () => ({ name: 'Hero', hair: 'spiky', hairC: '#8a5a3c', skin: '#f7c9a0', eyes: '#3a6ea5', shirt: '#3fb6ff', pants: '#46305e', shoes: '#5a3a2e' });
const CAPES = { none: { n: 'No cape', c: null, price: 0 }, red: { n: 'Hero Cape', c: '#e4202f', price: 150 }, gold: { n: 'Sun Cape', c: '#ffd23d', price: 300 }, leaf: { n: 'Leaf Cape', c: '#5fd35a', price: 300 }, night: { n: 'Night Cape', c: '#46305e', price: 500 }, ice: { n: 'Frost Cape', c: '#7ff3ff', price: 700 }, rainbow: { n: 'Rainbow Scarf', c: 'rainbow', price: 1200 } };
function hairShapes(style, hc, m, t) {
  const [x, y] = hc;
  if (style === 'bald') return;
  if (style === 'curly') { for (const [ox, oy, r] of [[-1.8, -2.6, 2.6], [0.8, -3.2, 2.4], [-3.4, -0.6, 2.3], [-2.6, 1.8, 1.8], [2.4, -2.4, 1.6]]) capsule(x + ox, y + oy, x + ox, y + oy, r, m); return; }
  if (style === 'mohawk') { capsule(x - 3, y - 3.6, x + 1.6, y - 4.6, 1.2, m); capsule(x - 1, y - 5, x - 1.6, y - 7, 0.9, m); capsule(x + 1, y - 5, x + 1.4, y - 6.8, 0.9, m); capsule(x - 3, y - 4, x - 4.2, y - 5.6, 0.9, m); return; }
  capsule(x - 1.6, y - 2.3, x + 0.8, y - 2.9, 2.5, m); capsule(x - 2.6, y - 1.0, x - 2.8, y + 1.4, 1.9, m);
  if (style === 'spiky') { capsule(x + 1.2, y - 3.0, x + 3.1, y - 1.6, 1.0, m); capsule(x - 3.4, y - 2.4, x - 6.2, y - 1.2 + Math.sin(t * 5) * 0.4, 1.0, m); capsule(x - 3.6, y - 0.2, x - 5.6, y + 1.4, 0.9, m); capsule(x - 0.6, y - 4.6, x - 1.8, y - 6.2, 0.8, m); }
  if (style === 'short') capsule(x + 1.4, y - 3.0, x + 3, y - 2.2, 0.9, m);
  if (style === 'long') { capsule(x - 3, y - 0.6, x - 3.4, y + 6 + Math.sin(t * 3) * 0.3, 1.9, m); capsule(x + 1.4, y - 3, x + 3.2, y - 1.8, 1, m); }
  if (style === 'ponytail') { capsule(x + 1.4, y - 3, x + 3, y - 2.2, 0.9, m); const w = Math.sin(t * 6) * 0.7; capsule(x - 3.4, y - 2.6, x - 6.4, y - 0.6 + w, 1.3, m); capsule(x - 6.4, y - 0.6 + w, x - 7.2, y + 2.4 + w, 1.0, m); }
  if (style === 'bob') { capsule(x - 3, y - 1.4, x - 2.6, y + 2.6, 2.1, m); capsule(x + 2.2, y - 2.8, x + 3.2, y + 0.4, 0.9, m); }
  if (style === 'buns') { capsule(x + 1.4, y - 3, x + 3, y - 2.2, 0.9, m); capsule(x - 2, y - 5.4, x - 2, y - 5.4, 1.7, m); capsule(x - 4.8, y - 3.6, x - 4.8, y - 3.6, 1.7, m); }
  if (style === 'braid') { capsule(x + 1.4, y - 3, x + 3, y - 2.2, 0.9, m); const w = Math.sin(t * 4) * 0.5; for (let k = 0; k < 4; k++) capsule(x - 3.4 - k * 0.5 + w * k * 0.3, y + 0.2 + k * 1.8, x - 3.4 - k * 0.5 + w * k * 0.3, y + 0.2 + k * 1.8, 1.05 - k * 0.1, m); }
}
// the weapon along angle a (0 = straight down, positive = forward) from the hand
function weaponShapes(kind, hand, a, len) {
  const sx = Math.sin(a), sy = Math.cos(a), at = d => [hand[0] + sx * d, hand[1] + sy * d], perp = (d, o) => [hand[0] + sx * d - sy * o, hand[1] + sy * d + sx * o];
  const L = (d0, d1, r, m) => { const p = at(d0), q = at(d1); capsule(p[0], p[1], q[0], q[1], r, m); };
  const WOOD = ['#8a5a3c', '#5a3a2e', '#c98a5a'];
  if (kind === 'twig') { L(-1.6, len, 0.8, WOOD); const p = perp(len * 0.55, 1.6); capsule(p[0], p[1], p[0], p[1], 0.9, ['#5fd35a', '#2f8a5a', '#b6f07a']); return; }
  if (kind === 'reed') { L(-2, len - 2, 0.6, ['#c9a45a', '#8a6a3a', '#f2d27a']); L(len - 2.5, len + 1, 1.0, ['#c9d2e0', '#7a8aa0', '#ffffff']); return; }
  if (kind === 'sling') { L(-1, 3, 0.8, WOOD); for (const o of [-1.6, 1.6]) { const p = at(3), q = perp(6, o); capsule(p[0], p[1], q[0], q[1], 0.6, WOOD); } return; }
  if (kind === 'pepper') { L(-1.6, len - 2, 0.7, WOOD); const p = perp(len - 1, 1.4); capsule(p[0], p[1], p[0] + sx * 1.5, p[1] + sy * 1.5, 1.9, ['#ff3d3d', '#b81f2a', '#ff9a8a']); const s2 = perp(len + 1.4, 1.4); dot(s2[0], s2[1], '#5fd35a'); return; }
  if (kind === 'wand') { L(-1.6, len - 2.4, 0.6, ['#a67cff', '#6a4fd6', '#d6c2ff']); const c = at(len); for (let k = 0; k < 10; k++) dot(c[0] + Math.cos(k / 10 * TAU) * 2.2, c[1] + Math.sin(k / 10 * TAU) * 2.2, '#ffd23d'); dot(c[0], c[1], '#bff4ff'); return; }
  if (kind === 'dragon') { L(-1.6, 0.6, 0.75, ['#3a2d50', '#16131f', '#5c6680']); const g1 = perp(1.3, -2.6), g2 = perp(1.3, 2.6); capsule(g1[0], g1[1], g2[0], g2[1], 0.7, ['#7ff3ff', '#3fb6ff', '#ffffff']); L(2.2, len, 0.95, ['#bff4ff', '#3fb6ff', '#ffffff']); return; }
}
// one frame of the hero into the grid. returns the hand and neck positions
function heroFrame(anim, f, cape, t, look, gr) {
  clear(); const p = pose(anim, f), lk = look || DEF_LOOK(), G = gr || {};
  const SKIN = M3(lk.skin), SHIRT = G.body === 'leaf' ? ['#4fc85a', '#2f8a3a', '#9de08a'] : G.body === 'shell' ? ['#e8a64a', '#9a5a2a', '#ffd08a'] : M3(lk.shirt), PANTS = M3(lk.pants), BOOT = M3(G.feet === 'spring' ? '#ff8a3d' : G.feet === 'slippers' ? '#4fc8ff' : lk.shoes), HAIR = M3(lk.hairC);
  const dark = m => [m[1], dk(m[1], 0.2), null];
  const hx = 15.5, hy = 20.5 + p.hy, LT = 5, LS = 5.2, UA = 4, FA = 4;
  const P = (a, l) => [Math.sin(a) * l, Math.cos(a) * l];
  const nk = [hx + Math.sin(p.lean) * 7, hy - Math.cos(p.lean) * 7];
  const limb = (o, a, l1, l2, r, mm, foot, mm2) => { const k = [o[0] + P(a[0], l1)[0], o[1] + P(a[0], l1)[1]], e = [k[0] + P(a[1], l2)[0], k[1] + P(a[1], l2)[1]]; capsule(o[0], o[1], k[0], k[1], r, mm); capsule(k[0], k[1], e[0], e[1], r * 0.92, mm2 || mm); if (foot) capsule(e[0] - 0.2, e[1], e[0] + 2.2, e[1] + 0.3, 1.15, foot); return e; };
  const sh = [nk[0] + Math.sin(p.lean) * -1.2, nk[1] + 1.4];
  limb(sh, p.armB, UA, FA, 1.15, dark(SHIRT), null, dark(SKIN));
  limb([hx - 0.6, hy], p.legB, LT, LS, 1.45, dark(PANTS), dark(BOOT));
  // cape behind the body
  if (cape && G.cape) { const rb = G.cape === 'rainbow', CM = rb ? null : M3(G.cape), RB = ['#e4202f', '#ff8a3d', '#ffd23d', '#5fd35a', '#3fb6ff', '#a67cff'];
    for (let i = 0; i < cape.length - 1; i++) capsule(nk[0] + cape[i][0], nk[1] + cape[i][1], nk[0] + cape[i + 1][0], nk[1] + cape[i + 1][1], rb ? 1.0 - i * 0.04 : 1.55 - i * 0.18, rb ? M3(RB[i % 6]) : CM); }
  capsule(hx, hy, nk[0], nk[1] + 1, 2.6, SHIRT);
  { const bx = hx + Math.sin(p.lean) * 1.6, by = hy - Math.cos(p.lean) * 1.6; capsule(bx - 2.2, by, bx + 2.2, by, 0.6, ['#5a3a2e', '#2b1d1a', '#8a5a3c']); dot(bx + 0.6, by, G.charm === 'jar' ? '#fffbc2' : '#ffd23d'); }
  capsule(hx - 2.6, hy + 1.2, hx + 2.4, hy + 1.2, 1.1, SHIRT);
  limb([hx + 0.6, hy + 0.5], p.legF, LT, LS, 1.5, PANTS, BOOT);
  const hc = [nk[0] + Math.sin(p.lean) * 3.6 + 0.4, nk[1] - Math.cos(p.lean) * 3.6 - 0.6];
  capsule(hc[0], hc[1], hc[0] + 0.3, hc[1] + 0.4, 4.1, SKIN);
  if (G.head === 'acorn') { capsule(hc[0] - 1.6, hc[1] - 2.4, hc[0] + 1.2, hc[1] - 2.8, 2.9, ['#b9773f', '#7a4f2a', '#e8a64a']); capsule(hc[0] - 0.2, hc[1] - 5.4, hc[0] + 0.6, hc[1] - 6.6, 0.6, ['#5a3a2e', '#2b1d1a', null]); if (lk.hair === 'long' || lk.hair === 'ponytail' || lk.hair === 'braid' || lk.hair === 'bob') hairShapes(lk.hair === 'bob' ? 'bob' : lk.hair, hc, HAIR, t); }
  else hairShapes(lk.hair, hc, HAIR, t);
  if (G.head === 'crown') { const C = ['#ffd23d', '#e0a020', '#fff27a']; capsule(hc[0] - 2.4, hc[1] - 4.4, hc[0] + 2, hc[1] - 4.6, 0.8, C); for (const o of [-2.2, 0, 2]) capsule(hc[0] + o, hc[1] - 5, hc[0] + o * 1.1, hc[1] - 6.6, 0.55, C); }
  if (G.body === 'shell') { const bx = (hx + nk[0]) / 2, by = (hy + nk[1]) / 2; dot(bx, by - 1, '#9a5a2a'); dot(bx + 1, by + 1, '#9a5a2a'); dot(bx - 1, by + 1, '#9a5a2a'); }
  const hand = limb(sh, p.armF, UA, FA, 1.25, SHIRT, null, SKIN);
  weaponShapes(G.weapon || 'twig', hand, p.sword, G.len || 10);
  if (p.smear) { pid++; matOf[pid] = ['#ffffff', '#fff4d6', '#ffffff']; const a0 = p.smear === 1 ? 3.1 : 2.2, a1 = p.smear === 1 ? 1.3 : 0.5, rr = 6 + (G.len || 10) * 0.6; for (let a = a0; a > a1; a -= 0.04) for (let r = rr - 5; r < rr + 1; r += 0.5) { const w = Math.sin((a - a1) / (a0 - a1) * Math.PI); if (r > rr + 1 - 5 * w) { const x = Math.round(hand[0] - 0.5 + Math.sin(a) * r), y = Math.round(hand[1] - 0.5 + Math.cos(a) * r); if (x >= 0 && y >= 0 && x < FW && y < FH && !col[y * FW + x]) { col[y * FW + x] = r > rr - 0.5 ? '#ffffff' : '#fff4d6'; part[y * FW + x] = pid; } } } }
  shade();
  const blink = anim === 'idle' && (t % 3.2) < 0.12;
  dot(hc[0] + 2.2, hc[1] + 0.4, INK); if (!blink) { dot(hc[0] + 2.2, hc[1] - 0.6, lk.eyes); } else dot(hc[0] + 2.2, hc[1] - 0.6, dk(lk.skin, 0.3));
  return { hand, nk };
}
const heroCv = document.createElement('canvas'); heroCv.width = FW; heroCv.height = FH; const heroCtx = heroCv.getContext('2d'), heroImg = heroCtx.createImageData(FW, FH);
function heroSprite(anim, f, cape, t, look, gr, flip) { const r = heroFrame(anim, f, cape, t, look, gr); toImage(heroImg, flip); heroCtx.putImageData(heroImg, 0, 0); return r; }

// ---------- foes (made per land colour) and bosses
function shroomFrames(capC) { const CAP = M3(capC), STEM = ['#fff1d6', '#d9bf9a', '#ffffff'];
  return [0, 1, 2, 3].map(f => bake(() => { const sq = [0, 1.2, 2.4, -1.2][f]; capsule(16, 30, 16, 25 + sq * 0.5, 3.4, STEM);
    const w = 7.5 + sq * 0.6, h = 5 - sq * 0.3, top = 22 + sq * 0.5; for (let y = -h; y <= 0; y += 0.5) { const k = Math.sqrt(Math.max(0, 1 - (y / h) ** 2)); capsule(16 - w * k, top + y, 16 + w * k, top + y, 0.7, CAP); }
    dot(12, top - 3, '#ffffff'); dot(13, top - 3, '#ffffff'); dot(18, top - 4, '#ffffff'); dot(20, top - 2, '#ffffff'); dot(15, top - 1, '#ffffff');
    dot(14, 26 + sq * 0.3, INK); dot(18, 26 + sq * 0.3, INK); dot(13, 25 + sq * 0.3, INK); dot(19, 25 + sq * 0.3, INK); dot(15, 28, INK); dot(16, 28, INK); dot(17, 28, INK); })); }
function waspFrames(c) { const B = M3(c), WING = ['#e6f8ff', '#a6c8d8', '#ffffff'];
  return [0, 1].map(f => bake(() => { const wy = f ? -3 : 1; capsule(15, 14, 13 + (f ? -1 : 1), 9 + wy, 1.6, WING); capsule(17, 14, 19, 9 + wy, 1.4, WING);
    capsule(11, 16, 17, 16, 3, B); capsule(8, 17, 9, 17, 0.6, ['#3a2d50', INK, null]); capsule(20, 15, 20, 15, 2.4, B);
    for (const x of [12, 14]) for (let y = 14; y <= 18; y++) dot(x, y, INK); dot(21, 14, INK); dot(21, 13, '#ffffff'); dot(22, 12, INK); dot(20, 11, INK); })); }
function beetleFrames(c) { const S = M3(c), L = ['#3a2d50', INK, '#5c6680'];
  return [0, 1, 2, 3].map(f => bake(() => { const s = Math.sin(f / 4 * TAU); capsule(14, 23, 14 - s * 2, 30, 0.9, L); capsule(18, 23, 18 + s * 2, 30, 0.9, L);
    capsule(16, 13, 16, 21, 4.6, S); capsule(20, 10, 20, 10, 2.4, ['#4a3d66', '#2b1d3a', '#6a5d86']); capsule(21.5, 8.5, 23, 5, 0.8, ['#4a3d66', '#2b1d3a', null]); capsule(19, 16, 23, 15 + s, 0.7, L);
    for (let y = 10; y < 22; y++) dot(15, y, dk(c, 0.45)); dot(13, 12, lt(c, 0.6)); dot(13, 13, lt(c, 0.6)); dot(21, 9, '#ffffff'); dot(21, 10, INK); })); }
const BOSS_PIX = {
  Snapjaw: { sc: 2.2, frames: [0, 1].map(f => bake(() => { const SH = ['#4f9a5a', '#2f6a3a', '#7cc95a'], SK = ['#8edc6a', '#4f9a5a', '#b6f07a']; capsule(8, 27, 7, 30, 2, SK); capsule(20, 27, 21, 30, 2, SK); capsule(24, 19 - f, 27, 18 - f, 3.2, SK); for (let y = -7; y <= 0; y += 0.5) { const k = Math.sqrt(1 - (y / 7) ** 2); capsule(15 - 11 * k, 25 + y, 15 + 10 * k, 25 + y, 0.8, SH); } capsule(4, 26, 25, 26, 1.2, ['#e8d48a', '#b8a060', '#fff4c2']); dot(10, 20, '#2f6a3a'); dot(15, 19, '#2f6a3a'); dot(20, 21, '#2f6a3a'); dot(12, 23, '#2f6a3a'); dot(18, 23, '#2f6a3a'); dot(27, 17 - f, INK); dot(27, 16 - f, '#ffffff'); dot(28, 20 - f, INK); dot(29, 20 - f, INK); })) },
  Rhino: { sc: 2.3, frames: [0, 1].map(f => bake(() => { const SH = ['#7a4fd6', '#4a2f8a', '#a67cff'], L = ['#2b2244', INK, null]; for (let i = 0; i < 3; i++) capsule(8 + i * 6, 23, 7 + i * 6 + (f ^ (i % 2) ? 2 : -2), 30, 0.9, L); capsule(13, 20, 15, 20, 7.5, SH); capsule(23, 22, 24, 22, 3.6, ['#4a3d66', '#2b1d3a', '#6a5d86']); capsule(26, 21, 30, 13, 1.1, ['#fff4d6', '#c9b07a', '#ffffff']); capsule(29, 13, 29, 11, 0.7, ['#fff4d6', '#c9b07a', null]); for (let x = 9; x < 21; x++) dot(x, 14, '#4a2f8a'); dot(10, 16, '#d6c2ff'); dot(11, 16, '#d6c2ff'); dot(25, 21, '#ff5a5a'); })) },
  Gumdrop: { sc: 2.2, frames: [0, 1].map(f => bake(() => { const G = ['#ff5ea8', '#c2307a', '#ffb3dd']; for (let y = 0; y < 22; y++) { const w = 1.5 + 10.5 * Math.sqrt(Math.max(0, 1 - Math.pow(y / 22.5, 2.2))) + (f ? 0.4 : 0); capsule(16 - w, 30 - y, 16 + w, 30 - y, 0.6, G); } capsule(5, 20, 2, 15 - f * 3, 1.4, G); capsule(27, 20, 30, 15 - f * 3, 1.4, G); for (let i = 0; i < 14; i++) dot(8 + hash(i) * 16, 12 + hash(i + 3) * 16, i % 3 ? '#ffffff' : '#fff27a'); dot(13, 18, INK); dot(13, 17, INK); dot(19, 18, INK); dot(19, 17, INK); dot(12, 16, INK); dot(20, 16, INK); for (let x = 14; x < 19; x++) dot(x, 22, INK); dot(11, 13, '#ffffff'); dot(11, 14, '#ffffff'); })) },
  Moth: { sc: 2.4, frames: [0, 1].map(f => bake(() => { const W = ['#5ad8e6', '#2f8a9a', '#bff4ff'], W2 = ['#a67cff', '#6a4fd6', '#d6c2ff'], B = ['#f0e6ff', '#b9a6e0', '#ffffff']; const u = f ? -3 : 0; capsule(10, 13 + u, 3, 8 + u * 1.5, 3.2, W); capsule(22, 13 + u, 29, 8 + u * 1.5, 3.2, W); capsule(11, 18, 6, 23 - u, 2.4, W2); capsule(21, 18, 26, 23 - u, 2.4, W2); capsule(16, 12, 16, 22, 2.4, B); capsule(16, 10, 16, 10, 2.2, B); capsule(15, 8, 12, 4, 0.5, [INK, INK, null]); capsule(17, 8, 20, 4, 0.5, [INK, INK, null]); dot(15, 10, '#ff5a5a'); dot(17, 10, '#ff5a5a'); dot(5, 8 + u, '#ffffff'); dot(27, 8 + u, '#ffffff'); })) },
  'Storm Knight': { sc: 2.1, frames: [0, 1].map(f => bake(() => { const A = ['#7d84ad', '#4a4d78', '#b9c0e0'], C = ['#6a4fd6', '#3a2a7a', '#a67cff']; capsule(10, 12, 7, 27, 2.4, C); capsule(14, 22, 13, 30, 1.7, A); capsule(18, 22, 19, 30, 1.7, A); capsule(16, 13, 16, 21, 4.4, A); capsule(16, 7, 16, 8, 3.8, A); capsule(13, 7, 19, 7, 0.8, [INK, INK, null]); dot(17, 7, '#7ff3ff'); dot(18, 7, '#7ff3ff'); capsule(16, 3, 14, 0, 0.8, ['#ffd23d', '#e0a020', null]); capsule(21, 14, 24, 19 - f * 4, 1.4, A); capsule(24, 19 - f * 4, 30, 5 - f * 6, 0.9, ['#fffbc2', '#ffd23d', '#ffffff']); dot(16, 15, '#ffd23d'); })) },
};

// ---------- the five lands
const LANDS = [
  { name: 'Lily Pond', icon: '🪷', sky: [[0, '#4fa8e8'], [0.45, '#7ccaf2'], [0.8, '#bfe8ff'], [1, '#e8f8ff']], far: '#8ac8b8', mid: '#4f9a5a', near: '#2f6a3a', top: ['#7ee05a', '#4fb83f', '#b6f07a'], dirt: '#8a5a3c', speck: ['#6a4a2e', '#c98a5a'], plat: 'log', pit: 'water', thorn: ['#3f8a3a', '#7ee05a'], foe: ['shroom', 'shroom', 'wasp', 'beetle'], tint: { shroom: '#e4202f', wasp: '#ffd23d', beetle: '#2f5e9e' }, boss: 'Snapjaw', bossName: 'Snapjaw the Turtle', sun: '#fff27a', clouds: '#ffffff', motes: ['#fff27a', '#ffffff'], music: 0 },
  { name: 'Mushroom Woods', icon: '🍄', sky: [[0, '#2b2160'], [0.4, '#5a46b0'], [0.75, '#c27bd6'], [1, '#f6a6c8']], far: '#6a56b4', mid: '#4b3a8a', near: '#2f2560', top: ['#5fe0a0', '#2f9a6a', '#b6f7d0'], dirt: '#5a3a4a', speck: ['#3a2438', '#8a5a6a'], plat: 'cap', pit: 'dark', thorn: ['#6a4fd6', '#a67cff'], foe: ['shroom', 'beetle', 'shroom', 'wasp'], tint: { shroom: '#ff8a3d', wasp: '#7ff3ff', beetle: '#7ee05a' }, boss: 'Rhino', bossName: 'Rhino Beetle', moon: '#ffd6ee', motes: ['#7ff3ff', '#ffd6ee'], spores: true, music: 1 },
  { name: 'Candy Dunes', icon: '🍭', sky: [[0, '#ff86b8'], [0.4, '#ffb3d1'], [0.75, '#ffd8c2'], [1, '#fff1c2']], far: '#ffc8e0', mid: '#ffa070', near: '#ff6ea8', top: ['#fff6e0', '#f2d8b8', '#ffffff'], dirt: '#e8b07a', speck: ['#c98a5a', '#ff86b8'], plat: 'wafer', pit: 'syrup', thorn: ['#ff5ea8', '#ffffff'], foe: ['shroom', 'wasp', 'beetle', 'beetle'], tint: { shroom: '#5ad8e6', wasp: '#ff86b8', beetle: '#e4202f' }, boss: 'Gumdrop', bossName: 'Gumdrop Giant', sun: '#fff7b0', clouds: '#fff6fb', motes: ['#ffffff', '#ffd23d'], music: 2 },
  { name: 'Crystal Caves', icon: '💎', sky: [[0, '#08061a'], [0.5, '#141040'], [1, '#2a2266']], far: '#1c1650', mid: '#2a2270', near: '#120e3a', top: ['#8ea0e0', '#5a6ab0', '#d6e0ff'], dirt: '#2e2a66', speck: ['#1c1848', '#5ad8e6'], plat: 'crystal', pit: 'dark', thorn: ['#5ad8e6', '#bff4ff'], foe: ['wasp', 'wasp', 'shroom', 'beetle'], tint: { shroom: '#a67cff', wasp: '#5ad8e6', beetle: '#ff86b8' }, boss: 'Moth', bossName: 'Crystal Moth', dark: true, motes: ['#5ad8e6', '#a67cff'], music: 3 },
  { name: 'Thunder Castle', icon: '🏰', sky: [[0, '#1c1d3a'], [0.45, '#2e3158'], [0.8, '#5a5a8a'], [1, '#8a7fb0']], far: '#3e4170', mid: '#2e3058', near: '#1c1d3a', top: ['#a3a7c4', '#6a6e94', '#d6d9ec'], dirt: '#4a4d70', speck: ['#2e3058', '#8a8fb0'], plat: 'brick', pit: 'dark', thorn: ['#ffd23d', '#fff7b0'], foe: ['beetle', 'beetle', 'wasp', 'shroom'], tint: { shroom: '#5c6680', wasp: '#ffd23d', beetle: '#d64f4f' }, boss: 'Storm Knight', bossName: 'The Storm Knight', storm: true, clouds: '#3e4170', motes: ['#fffbc2', '#a3a7c4'], music: 4 },
];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function skyArt(stops, W, H) { return mk(W, H, () => { for (let y = 0; y < H; y++) { const v = y / (H * 0.85); let i = 0; while (i < stops.length - 1 && v > stops[i + 1][0]) i++; const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)], k = b[0] > a[0] ? clamp((v - a[0]) / (b[0] - a[0]), 0, 1) : 0; for (let x = 0; x < W; x++) R(k * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? b[1] : a[1], x, y, 1, 1); } }); }
function ridgeH(x, base, amp, seed, sharp) { const oct = [[1, 1], [2, 0.5], [5, 0.22], [11, 0.1]]; return base - amp * Math.pow(oct.reduce((s, [f, a], k) => s + a * (0.5 + 0.5 * Math.sin(x / 640 * TAU * f + hash(seed + k) * 9)), 0) / 1.82, sharp || 1); }
function ridge(base, amp, seed, c, deco, sharp) { return mk(640, 180, () => { for (let x = 0; x < 640; x++) { const y0 = Math.round(ridgeH(x, base, amp, seed, sharp)); R(c, x, y0, 1, 180 - y0); if (x % 2 === 0 && hash(x * 0.37 + seed) > 0.7) R(lt(c, 0.12), x, y0, 1, 1); } if (deco) for (let i = 0; i < deco.n; i++) { const x = Math.round(hash(i * 3.7 + seed) * 640); deco.f(x, Math.round(ridgeH(x, base, amp, seed, sharp)) + 2, i, hash(i * 1.9 + seed)); } }); }
// mid layer decorations, one style per land
const MIDDECO = {
  log: { n: 16, f: (x, y, i, r) => { const h = 16 + r * 14 | 0, c = ['#3f8a4a', '#2f6a3a', '#5fae5a']; R('#5a3a2e', x - 1, y - h, 3, h); for (const ox of [0, 640, -640]) { disc(x + ox, y - h - 2, 7 + (r * 3 | 0), c[1]); disc(x + ox - 1, y - h - 3, 6 + (r * 3 | 0), c[0]); disc(x + ox - 3, y - h - 5, 2, c[2]); } } },
  cap: { n: 14, f: (x, y, i, r) => { const h = 22 + r * 22 | 0, cc = i % 3 ? '#c2406a' : '#e0703a'; R('#e8d8c0', x - 1, y - h, 3, h); for (const ox of [0, 640, -640]) { for (let k = 0; k < 7; k++) R(cc, x + ox - 12 + k, y - h - k, 25 - k * 2, 1); R('#ffffff', x + ox - 5, y - h - 4, 2, 1); R('#ffffff', x + ox + 3, y - h - 3, 2, 1); } } },
  wafer: { n: 16, f: (x, y, i, r) => { const h = 18 + r * 16 | 0, cc = ['#ff5ea8', '#5ad8e6', '#ffd23d'][i % 3]; R('#ffffff', x, y - h, 1, h); for (const ox of [0, 640, -640]) { disc(x + ox, y - h - 4, 5, cc); for (let a = 0; a < 7; a += 0.6) R('#ffffff', x + ox + Math.cos(a) * a * 0.6, y - h - 4 + Math.sin(a) * a * 0.6, 1, 1); } } },
  crystal: { n: 20, f: (x, y, i, r) => { const h = 12 + r * 22 | 0, cc = i % 2 ? ['#5ad8e6', '#bff4ff'] : ['#a67cff', '#d6c2ff']; for (const ox of [0, 640, -640]) for (let k = 0; k < h; k++) { const w = Math.max(1, Math.round((k / h) * 4)); R(cc[0], x + ox - w, y - h + k, w * 2 + 1, 1); R(cc[1], x + ox - w + 1, y - h + k, 1, 1); } } },
  brick: { n: 9, f: (x, y, i, r) => { const h = 46 + r * 40 | 0; for (const ox of [0, 640, -640]) { R('#25264a', x + ox - 8, y - h, 16, h + 4); for (let k = 0; k < 3; k++) R('#25264a', x + ox - 8 + k * 6, y - h - 4, 4, 4); for (let k = 0; k < 9; k++) R('#3a2a6a', x + ox - 10 + k, y - h - 4 - k * 2, 21 - k * 2, 2); R('#ffd23d', x + ox - 1, y - h + 10, 3, 5); } } },
};
function nearArt(kind, c) { return mk(640, 180, () => { const Rw = (cc, x, y, w, h) => { for (const ox of [0, 640, -640]) R(cc, x + ox, y, w, h); };
  Rw(c, 0, 146, 640, 34);
  if (kind === 'log') for (let i = 0; i < 46; i++) { const x = hash(i * 3.1) * 640 | 0, h = 8 + hash(i * 7.7) * 12 | 0; for (const o of [-2, 0, 2]) Rw(c, x + o, 146 - h + Math.abs(o), 1, h); Rw('#6a4a2e', x, 146 - h - 3, 1, 3); if (i % 3 === 0) { Rw(c, x - 6, 143, 13, 4); Rw(lt(c, 0.15), x - 4, 142, 8, 1); } }
  if (kind === 'cap') for (let i = 0; i < 40; i++) { const x = hash(i * 4.4) * 640 | 0, h = 4 + hash(i * 6.1) * 6 | 0; Rw('#d8c8b0', x, 146 - h, 2, h); Rw(i % 2 ? '#ff8a3d' : '#ff5ea8', x - 3, 146 - h - 2, 8, 2); Rw(i % 2 ? '#ff8a3d' : '#ff5ea8', x - 2, 146 - h - 3, 6, 1); }
  if (kind === 'wafer') for (let i = 0; i < 20; i++) { const x = hash(i * 5.1) * 640 | 0, h = 12 + hash(i * 2.7) * 10 | 0; for (let y = 0; y < h; y++) Rw(y % 4 < 2 ? '#ffffff' : '#ff3d6e', x, 146 - h + y, 2, 1); Rw('#ffffff', x + 2, 146 - h - 2, 3, 2); Rw('#ff3d6e', x + 4, 146 - h, 2, 3); }
  if (kind === 'crystal') for (let i = 0; i < 40; i++) { const x = hash(i * 3.7) * 640 | 0, h = 10 + hash(i * 1.9) * 26 | 0; for (let y = 0; y < h; y++) Rw('#0c0a28', x - Math.round((1 - y / h) * 3), y, Math.round((1 - y / h) * 6) + 1, 1); const h2 = 5 + hash(i * 8.1) * 9 | 0; for (let y = 0; y < h2; y++) Rw(i % 3 ? '#3a7ab0' : '#6a4fd6', x + 9 - Math.round((y / h2) * 2), 146 - h2 + y, Math.round((y / h2) * 4) + 1, 1); }
  if (kind === 'brick') { for (let i = 0; i < 10; i++) { const x = i * 64 + 8; Rw('#16172e', x, 112, 40, 34); for (let k = 0; k < 6; k++) Rw('#16172e', x - 2 + k * 8, 106, 5, 6); Rw('#ffd23d', x + 18, 122, 3, 4); } }
}); }
function tiles(L) { const [t0, t1, t2] = L.top, d = L.dirt, sp = L.speck; return {
  top: mk(16, 16, () => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = hash(x * 13 + y * 7 + h2r(t0)[0]); let c = y < 3 ? t0 : y < 5 ? (n > 0.45 ? t1 : t0) : n > 0.96 ? sp[1] : n > 0.86 ? sp[0] : d; if (y === 0) c = (x % 5 === 2) ? t2 : t0; if (y === 5 && n > 0.5) c = t1; R(c, x, y, 1, 1); } }),
  dirt: mk(16, 16, () => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = hash(x * 5.3 + y * 11.1 + h2r(d)[1]); R(n > 0.97 ? sp[1] : n > 0.87 ? sp[0] : n < 0.04 ? INK : d, x, y, 1, 1); } }),
  plat: mk(16, 8, () => { const k = L.plat;
    if (k === 'log') { R('#8a5a3c', 0, 0, 16, 7); R('#c98a5a', 0, 0, 16, 2); R('#5a3a2e', 0, 5, 16, 2); R('#5a3a2e', 5, 3, 4, 1); R('#7ee05a', 10, 0, 3, 1); }
    else if (k === 'cap') { R('#ff8a3d', 0, 0, 16, 6); R('#ffb27a', 0, 0, 16, 2); R('#c25a2a', 0, 5, 16, 1); R('#fff1d6', 3, 2, 2, 2); R('#fff1d6', 11, 1, 2, 2); }
    else if (k === 'wafer') { R('#e8b07a', 0, 0, 16, 7); R('#ff86b8', 0, 3, 16, 2); R('#f2d0a0', 0, 0, 16, 1); for (let x = 1; x < 16; x += 3) R('#c98a5a', x, 1, 1, 1); }
    else if (k === 'crystal') { R('#5a7ae0', 0, 0, 16, 7); R('#bff4ff', 0, 0, 16, 2); R('#3a4aa0', 0, 5, 16, 2); R('#ffffff', 3, 0, 3, 1); }
    else { R('#8c8fa8', 0, 0, 16, 7); R('#b9bdd6', 0, 0, 16, 1); R('#55587a', 0, 3, 16, 1); R('#55587a', 7, 0, 1, 3); R('#55587a', 3, 4, 1, 3); R('#55587a', 12, 4, 1, 3); }
    R(INK, 0, 7, 16, 1); }),
  thorn: mk(16, 9, () => { const [a, b] = L.thorn; for (let k = 0; k < 3; k++) { const x = k * 5 + 1; R(INK, x - 1, 6, 7, 3); R(INK, x, 3, 5, 3); R(INK, x + 1, 0, 3, 3); R(a, x, 6, 5, 2); R(a, x + 1, 3, 3, 3); R(b, x + 2, 1, 1, 2); R(b, x + 2, 4, 1, 1); } }),
}; }
const LANDART = []; let artW = 0;
function landArt(i, W) { if (!LANDART[i] || artW < W) { const L = LANDS[i]; LANDART[i] = { sky: skyArt(L.sky, Math.max(W, 420), 200), far: ridge(112, 60, i * 7 + 1, L.far, null, i === 4 ? 1.4 : 1), mid: ridge(130, 42, i * 5 + 5, L.mid, MIDDECO[L.plat]), near: nearArt(L.plat, L.near), t: tiles(L) }; artW = Math.max(artW, W); } return LANDART[i]; }
const FOE_ART = {}; function foeArt(i) { if (!FOE_ART[i]) { const T = LANDS[i].tint; FOE_ART[i] = { shroom: shroomFrames(T.shroom), wasp: waspFrames(T.wasp), beetle: beetleFrames(T.beetle) }; } return FOE_ART[i]; }
const coinSpr = [0, 1, 2, 3].map(f => mk(8, 8, () => { const w = [3, 2, 1, 2][f]; R(INK, 4 - w - 1, 0, w * 2 + 2, 8); R(INK, 4 - w - 2, 1, w * 2 + 4, 6); R('#e0a020', 4 - w, 1, w * 2, 6); R('#e0a020', 4 - w - 1, 2, w * 2 + 2, 4); R('#ffd23d', 4 - w, 1, Math.max(1, w * 2 - 1), 5); if (w > 1) R('#ffffff', 4 - w + 1, 2, 1, 2); }));
const heartSpr = mk(7, 6, () => { R(INK, 0, 1, 7, 3); R(INK, 1, 0, 2, 5); R(INK, 4, 0, 2, 5); R(INK, 2, 4, 3, 2); R('#ff3d6e', 1, 1, 5, 2); R('#ff3d6e', 2, 3, 3, 1); R('#ffffff', 1, 1, 1, 1); });
const juiceSpr = mk(7, 9, () => { R(INK, 0, 1, 7, 8); R('#ff5ea8', 1, 3, 5, 5); R('#fff6e0', 1, 2, 5, 1); R('#ffffff', 2, 4, 1, 2); R('#5ad8e6', 4, 0, 1, 2); R('#5ad8e6', 5, 0, 2, 1); });
// ---------- tiny 3×5 pixel font (from Kit), with a few extra signs
const GL = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001011001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', '+': '000010111010000', '-': '000000111000000', '!': '010010010000010', ':': '000010000010000', '×': '000101010101000', '.': '000000000000010', ',': '000000000010100', "'": '010010000000000', '?': '111001011000010', '/': '001001010100100', '(': '010100100100010', ')': '010001001001010', '%': '101001010100101', ' ': '000000000000000' };
function text(s, x, y, c = '#ffffff', sc = 1, shadow = INK) { s = String(s).toUpperCase(); for (const pass of shadow ? [0, 1] : [1]) { let cx = x; g.fillStyle = pass ? c : shadow; for (const ch of s) { const gl = GL[ch] || GL[' ']; for (let i = 0; i < 15; i++) if (gl[i] === '1') g.fillRect(cx + (i % 3) * sc + (pass ? 0 : sc), y + ((i / 3) | 0) * sc + (pass ? 0 : sc), sc, sc); cx += 4 * sc; } } }
const textW = (s, sc = 1) => String(s).length * 4 * sc - sc;
function textC(s, x, y, c, sc = 1) { text(s, Math.round(x - textW(s, sc) / 2), Math.round(y), c, sc); }
// ---------- small world props
function drawFlag(x, top, t, c = '#5fd35a') { R(INK, x - 1, top - 58, 3, 58); R('#f4f4f4', x, top - 58, 1, 58); R('#ffd23d', x - 2, top - 61, 5, 4); for (let k = 0; k < 14; k++) { const w = Math.round(Math.sin(t * 6 - k * 0.5) * 1.5); R(INK, x + 2 + k, top - 57 + w, 1, 11); R(k % 4 < 2 ? c : lt(c, 0.4), x + 2 + k, top - 56 + w, 1, 9); } }
function drawGate(x, top, up) { const h = Math.round(60 * up); if (h < 2) return; R(INK, x - 3, top - h, 6, h); R('#8c8fa8', x - 2, top - h, 4, h); for (let y = top - h; y < top; y += 8) R('#55587a', x - 2, y, 4, 1); R('#ffd23d', x - 2, top - h - 2, 4, 2); }
function drawShot(s, cx) { const x = Math.round(s.x - cx), y = Math.round(s.y);
  const ball = (a, b, r = 3) => { R(INK, x - r, y - r + 1, r * 2 + 1, r * 2 - 1); R(INK, x - r + 1, y - r, r * 2 - 1, r * 2 + 1); R(a, x - r + 1, y - r + 1, r * 2 - 1, r * 2 - 1); R(b, x - 1, y - 1, 2, 2); };
  if (s.kind === 'pebble') ball('#a8b0c8', '#ffffff', 2);
  else if (s.kind === 'bubble') { const r = 4; for (let a = 0; a < TAU; a += 0.35) R('#bff4ff', x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 1); R('#ffffff', x - 2, y - 2, 2, 1); }
  else if (s.kind === 'wave') { const d = Math.sign(s.vx); for (let k = -8; k <= 8; k++) R(k % 3 ? '#7ff3ff' : '#ffffff', x + Math.round(Math.abs(k) * 0.4 * -d), y + k, 2, 1); }
  else if (s.kind === 'gumball') ball(['#ff5ea8', '#5ad8e6', '#ffd23d', '#7ee05a'][s.c || 0], '#ffffff');
  else if (s.kind === 'shard') { const k = Math.floor(s.t * 10) % 2; R(INK, x - 2, y - 4, 5, 9); R('#bff4ff', x - 1, y - 3, 3, 7); R(k ? '#5ad8e6' : '#ffffff', x, y - 2, 1, 4); }
  else if (s.kind === 'orb') { ball('#fffbc2', '#ffd23d', 3); if (Math.floor(s.t * 20) % 2) { R('#fff7b0', x - 5, y, 2, 1); R('#fff7b0', x + 4, y - 1, 2, 1); } }
}
