// =====================================================================
// RENDER: draw the world into a small pixel canvas, then scale it up
// =====================================================================
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const lo = document.createElement('canvas'), lctx = lo.getContext('2d');
let W = 0, H = 0, touchUI = false, blit = { x: 0, y: 0, w: 0, h: 0 };
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr);
  const aspect = W / H; let vh = 180; VW = Math.round(clamp(180 * aspect, 240, 427)); if (180 * aspect < 240) vh = Math.round(240 / aspect); viewTop = vh - 180;
  lo.width = VW; lo.height = vh; lctx.imageSmoothingEnabled = false;
  const s = Math.min(W / VW, H / vh); blit = { w: Math.round(VW * s), h: Math.round(vh * s) }; blit.x = (W - blit.w) >> 1; blit.y = (H - blit.h) >> 1;
}
addEventListener('resize', resize); resize();
// the parallax backdrop for land L at camera x cx (used by the game and the level builder)
function drawBackdrop(i, cx, vw, top, t) {
  const L = LANDS[i], A = landArt(i, vw);
  g.setTransform(1, 0, 0, 1, 0, 0); R(L.sky[0][1], 0, 0, vw, top + 2); g.drawImage(A.sky, 0, 0, vw, 200, 0, top - 20, vw, 200);
  g.setTransform(1, 0, 0, 1, 0, top);
  if (L.sun) { const x = Math.round(vw * 0.76); disc(x, 30, 13, lt(L.sky[1][1], 0.25)); disc(x, 30, 9, L.sun); R('#ffffff', x - 4, 25, 3, 2); }
  if (L.moon) { const x = Math.round(vw * 0.74); disc(x, 32, 15, lt(L.sky[1][1], 0.12)); disc(x, 32, 11, L.moon); R(dk(L.moon, 0.15), x - 5, 28, 3, 3); R(dk(L.moon, 0.15), x + 3, 35, 2, 2); }
  if (L.dark || L.moon) for (let k = 0; k < 40; k++) { const x = ((hash(k * 5.5) * vw * 1.5 - cx * 0.02) % vw + vw) % vw | 0, y = (hash(k * 8.1) * 80) | 0; if (Math.sin(t * 2 + k * 3) > -0.3) R(k % 7 ? '#c6c0e8' : '#ffffff', x, y, 1, 1); }
  if (L.clouds) for (let k = 0; k < 6; k++) { const span = vw + 80, x = Math.round(((hash(k * 3.3) * span - cx * 0.05 - t * (2 + k)) % span + span) % span - 40), y = 12 + (hash(k * 7.1) * 40 | 0), w = 16 + (hash(k) * 18 | 0); R(L.clouds, x + 3, y - 3, w - 6, 3); R(L.clouds, x, y, w, 5); R(L.clouds, x + 6, y - 6, w * 0.4, 3); R(dk(L.clouds, 0.08), x + 2, y + 4, w - 4, 1); }
  const lay = (img, k) => { const o = ((-cx * k) % 640 + 640) % 640; g.drawImage(img, Math.round(o - 640), 0); g.drawImage(img, Math.round(o), 0); if (o + 640 < vw) g.drawImage(img, Math.round(o + 640), 0); };
  lay(A.far, 0.12); lay(A.mid, 0.28); lay(A.near, 0.5);
}
// the ground, pits and platforms in world coordinates (call with the camera transform set)
function drawGroundRow(i, x0, x1, pitFn, lim, t) {
  const L = LANDS[i], T = landArt(i, VW).t, vh = 180;
  for (let k = Math.floor(x0 / 16); k <= Math.ceil(x1 / 16); k++) { const x = k * 16;
    if (pitFn(k)) { if (L.pit === 'water' || L.pit === 'syrup') { const c = L.pit === 'water' ? ['#3fa8f0', '#1f6fb8', '#bff4ff'] : ['#ff6ea8', '#b8306a', '#ffd6e8']; R(c[0], x, GROUND + 8, 16, 6); R(c[1], x, GROUND + 14, 16, vh - GROUND); for (let q = 0; q < 16; q += 4) R(c[2], x + q + (Math.floor(t * 4 + k) % 2) * 2, GROUND + 8 + (q % 8 ? 1 : 0), 2, 1); } else { R('#0a0818', x, GROUND, 16, vh - GROUND); R('#16122e', x, GROUND, 16, 3); }
      if (!pitFn(k - 1)) R(INK, x, GROUND, 1, vh - GROUND); if (!pitFn(k + 1)) R(INK, x + 15, GROUND, 1, vh - GROUND); continue; }
    g.drawImage(T.top, x, GROUND); for (let y = GROUND + 16; y < vh; y += 16) g.drawImage(T.dirt, x, y);
    if (lim != null && x >= lim) { g.fillStyle = 'rgba(10,8,24,.55)'; g.fillRect(x, 0, 16, vh); } }
}
function drawPlatform(i, p) { const T = landArt(i, VW).t; for (let x = 0; x < p.w; x += 16) g.drawImage(T.plat, 0, 0, Math.min(16, p.w - x), 8, p.x + x, p.y, Math.min(16, p.w - x), 8); R(INK, p.x - 1, p.y, 1, 8); R(INK, p.x + p.w, p.y, 1, 8); }
function drawFoeSprite(i, f, t) { const A = foeArt(i); let img; if (f.kind === 'shroom') img = A.shroom[f.ground ? Math.floor(t * 6) % 2 : 2 + (f.vy < 0 ? 0 : 1)]; else if (f.kind === 'wasp') img = A.wasp[Math.floor(t * 12 + f.x) % 2]; else img = A.beetle[Math.floor(t * 7) % 4];
  g.save(); g.translate(Math.round(f.x), Math.round(f.y)); if (f.face < 0) g.scale(-1, 1); if (f.flash > 0) g.filter = 'brightness(3)'; g.drawImage(img, -16, f.kind === 'wasp' ? -17 : -31); g.restore(); }
const BOSS_AY = { Snapjaw: 31, Rhino: 31, Gumdrop: 31, Moth: 24, 'Storm Knight': 31 };
function drawBossSprite(b, t) { const P = BOSS_PIX[b.name], sc = P.sc, img = P.frames[Math.floor(t * (b.st === 'charge' ? 12 : 4)) % P.frames.length];
  g.save(); g.translate(Math.round(b.x), Math.round(b.y)); if (b.face < 0) g.scale(-1, 1); if (b.flash > 0) g.filter = 'brightness(2.5)'; if (b.st === 'wind') g.translate(Math.random() < 0.5 ? -1 : 1, 0); g.drawImage(img, Math.round(-16 * sc), Math.round(-BOSS_AY[b.name] * sc), Math.round(32 * sc), Math.round(32 * sc)); g.restore(); }
function drawHeroAt(x, y, face, anim, fi, capePts, t, look, gr, blink) { const r = heroSprite(anim, fi, capePts, t, look, gr, face < 0); g.drawImage(heroCv, Math.round(x - 16), Math.round(y - 31)); return r; }
function render() {
  useCtx(lctx); const L = LANDS[land], sh = shake > 0 ? Math.round((Math.random() - 0.5) * 8 * shake) : 0, cx = Math.round(camX) + sh, top = viewTop;
  drawBackdrop(land, cx, VW, top, time);
  // motes: fireflies, spores, sparkles
  for (let k = 0; k < 18; k++) { const x = Math.round(((hash(k) * 600 - cx * 0.7 + Math.sin(time * 0.6 + k) * 20) % 640 + 640) % 640 - 120), y = Math.round(50 + hash(k + 9) * 90 + Math.sin(time * 0.9 + k * 2) * 8), on = Math.sin(time * 2.2 + k * 5) > 0; if (x < -2 || x > VW + 2) continue; if (on) { R(L.motes[0], x - 1, y, 3, 1); R(L.motes[0], x, y - 1, 1, 3); } R(on ? L.motes[1] : L.motes[0], x, y, 1, 1); }
  g.setTransform(1, 0, 0, 1, -cx, top);
  const x0 = cx - 20, x1 = cx + VW + 20, lim = LV ? LV.len * 16 : BLEN;
  drawGroundRow(land, x0, x1, k => pits.has(k), null, time);
  if (!LV && CHECK > x0 && CHECK < x1) drawFlag(CHECK, GROUND, time * (run.check ? 1 : 0.2), run.check ? '#5fd35a' : '#9aa8c0');
  for (const p of plats) if (p.x + p.w > x0 && p.x < x1) drawPlatform(land, p);
  const T = landArt(land, VW).t; for (const th of thorns) if (th.x > x0 - 16 && th.x < x1) g.drawImage(T.thorn, th.x, th.y - 9);
  if (LV) LVL.draw(x0, x1);
  for (const k in arenas) { const a = arenas[k]; if (bossDone[k]) continue; const up = boss && boss.a === a ? 1 : 0.35; for (const gx of [a.x0, a.x1]) if (gx > x0 && gx < x1) drawGate(gx, GROUND, up); }
  for (const c of coins) { if (c.got > 0 || c.x < x0 || c.x > x1) continue; g.drawImage(coinSpr[Math.floor(time * 8 + c.x * 0.05) % 4], Math.round(c.x - 4), Math.round(c.y - 4 + (c.loose ? 0 : Math.sin(time * 3 + c.x) * 1.5))); }
  for (const f of foes) { if (f.x < x0 - 20 || f.x > x1 + 20) continue; drawFoeSprite(land, f, time + (f.t || 0) * 0.1); if (f.hp < f.max) { const F = FOE[f.kind], y = Math.round(f.y - F.h - 10); R(INK, f.x - 7, y, 14, 3); R('#ff3d6e', f.x - 6, y + 1, Math.max(0, 12 * f.hp / f.max) | 0, 1); } }
  if (boss) drawBossSprite(boss, time);
  for (const s of shots) drawShot(s, 0);
  // the hero
  if (!((pl.inv > 0 && Math.floor(time * 20) % 2) || (pl.dead > 0 && Math.floor(time * 10) % 2))) {
    g.fillStyle = 'rgba(22,19,31,.35)'; g.fillRect(Math.round(pl.x - 6), Math.round(Math.min(pl.y, GROUND)), 12, 1);
    const capePts = pl.cape.map(s => [(s.x - pl.cape[0].x) * pl.face, s.y - pl.cape[0].y]);
    const r = drawHeroAt(pl.x, pl.y, pl.face, pl.anim, frameIndex(), capePts, time, SV.look, gear);
    pl.neck = [pl.x + (r.nk[0] - 15.5) * pl.face, pl.y - 31 + r.nk[1]];
  }
  for (const q of parts) { g.fillStyle = q.c; const s = q.t < q.life * 0.5 ? 2 : 1; g.fillRect(Math.round(q.x), Math.round(q.y), s, s); }
  for (const p of pops) { const k = p.t / 0.9, y = p.y - 18 * (1 - Math.pow(1 - k, 3)), sc = p.sc > 1.2 ? 2 : 1; if (k > 0.75 && Math.floor(p.t * 30) % 2) continue; textC(p.s, p.x, y, p.c, sc); }
  // light and weather (screen space)
  g.setTransform(1, 0, 0, 1, 0, top);
  if (L.dark) { const px = pl.x - cx, py = pl.y - 16, r = gear.light ? 170 : 120, lg = g.createRadialGradient(px, py, r * 0.25, px, py, r); lg.addColorStop(0, 'rgba(8,6,24,0)'); lg.addColorStop(1, 'rgba(8,6,24,.78)'); g.fillStyle = lg; g.fillRect(0, -top, VW, 180 + top); }
  if (L.spores) for (let k = 0; k < 20; k++) { const x = ((hash(k * 3.1) * VW * 1.3 - cx * 0.6 + Math.sin(time * 0.6 + k) * 20) % VW + VW) % VW | 0, y = (hash(k * 7.3) * 180 + time * (6 + k % 5)) % 180 | 0; R(k % 3 ? '#7ff3ff' : '#ffd6ee', x, y, 1, 1); }
  if (L.storm) { for (let k = 0; k < 50; k++) { const x = ((hash(k * 2.7) * VW + time * 40 * (1 + k % 3)) % VW) | 0, y = (((hash(k * 9.1) * 200 + time * 220 * (1 + (k % 4) * 0.2)) % 200) - 20) | 0; R('rgba(190,200,255,.5)', x, y, 1, 4); } if (bolt > 0) { g.fillStyle = `rgba(255,255,240,${bolt * 0.5})`; g.fillRect(0, -top, VW, 180 + top); } }
  if (mode === 'play' || mode === 'result') hud(); else bannerT = Math.min(bannerT, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // scale the pixels up to the screen
  ctx.imageSmoothingEnabled = false; if (blit.x || blit.y) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); } ctx.drawImage(lo, blit.x, blit.y, blit.w, blit.h);
}
// ---------- HUD, in pixels
function bar(x, y, w, h, k, c, c2) { R(INK, x, y, w, h); R('#2b2140', x + 1, y + 1, w - 2, h - 2); const f = Math.round((w - 2) * clamp(k, 0, 1)); if (f > 0) { R(c, x + 1, y + 1, f, h - 2); R(c2, x + 1, y + 1, f, 1); } }
function hud() {
  const m = gear.max, k = hp / m;
  g.drawImage(heartSpr, 5, 5); bar(14, 5, 62, 7, k, k > 0.5 ? '#5fd35a' : k > 0.25 ? '#ffd23d' : '#ff3d6e', k > 0.5 ? '#b6f07a' : k > 0.25 ? '#fff27a' : '#ff8aa0'); text(Math.ceil(hp) + '', 80, 6, '#ffffff');
  text(SV.look.name || 'Hero', 14, 15, '#c6c0e8');
  g.drawImage(coinSpr[0], 5, 23); text(LV ? `${LV.got}  ${LV.t.toFixed(1)}S` : SV.gold + '', 15, 25, '#ffd23d');
  if (!touchUI) { g.drawImage(juiceSpr, 5, 180 - 14); text(`Q  ×${SV.juice}`, 15, 180 - 11, SV.juice ? '#ffffff' : '#9aa8c0'); }
  if (!LV && !boss) { const w = Math.min(96, VW * 0.3) | 0, x = (VW - w) >> 1, pk = clamp(pl.x / (BLEN - 400), 0, 1); bar(x, 6, w, 5, pk, '#5fd35a', '#b6f07a'); const ck = x + Math.round(w * CHECK / (BLEN - 400)); R(run.check ? '#5fd35a' : '#ffffff', ck, 4, 1, 9); R('#ffd23d', x + w + 3, 4, 5, 5); R(INK, x + w + 4, 6, 3, 1); }
  if (boss) { const w = Math.min(180, VW * 0.55) | 0, x = (VW - w) >> 1; textC(LANDS[land].bossName, VW / 2, 6, '#ffffff'); bar(x, 14, w, 6, boss.hp / boss.max, '#ff3d6e', '#ff8aa0'); }
  if (pl.combo > 1) { const s = 'COMBO ×' + pl.combo; text(s, VW - 28 - textW(s, 2), 30, pl.combo > 4 ? '#ffd23d' : '#ffffff', 2); }
  if (bannerT > 0 && (bannerT > 0.6 || Math.floor(bannerT * 10) % 2)) { textC(banner, VW / 2, 52, Math.floor(bannerT * 6) % 2 && bannerT > 1.8 ? '#ffffff' : '#ffd23d', 2); if (bannerSub) textC(bannerSub, VW / 2, 68, '#ffffff', 1); }
}
