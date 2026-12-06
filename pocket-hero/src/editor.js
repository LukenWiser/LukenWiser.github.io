// =====================================================================
// LEVELS: playing your own levels, and the Build screen to make them
// =====================================================================
const clone = o => JSON.parse(JSON.stringify(o));
const LVL = (() => {
  const TOOLS = [['plat', '▭', 'Platform'], ['coin', '🪙', 'Coins'], ['shroom', '🍄', 'Shroom'], ['wasp', '🐝', 'Wasp'], ['beetle', '🪲', 'Beetle'], ['spike', '🌵', 'Thorns'], ['pit', '🕳️', 'Pit'], ['flag', '🚩', 'Goal'], ['erase', '🧽', 'Eraser']];
  const LENS = [['Short', 80], ['Medium', 140], ['Long', 220]];
  let L = null, tool = 'plat', scroll = 0, drag = null, hist = [];
  const blank = () => ({ id: Date.now() % 1e9, name: 'My level ' + (SV.levels.length + 1), theme: 0, len: 80, boss: false, plats: [[10, 2, 4], [18, 3, 3], [26, 2, 5]], coins: [[11, 2], [12, 2], [13, 2], [19, 3], [20, 3], [27, 2], [28, 2], [29, 2]], foes: [['shroom', 16], ['wasp', 34], ['beetle', 44]], spikes: [[38, 0], [39, 0]], pits: [[52, 3]], flag: 74 });
  L = SV.levels[0] ? clone(SV.levels[0]) : blank();
  // ---------- playing a level
  function play(l) { const c = clone(l); LV = { ...c, t: 0, got: 0, done: false, flagX: c.flag * 16 + 8 }; land = c.theme; restart(); }
  function restart() {
    wipe(); for (const k in bossDone) delete bossDone[k]; loopN = 0;
    for (const [p0, w] of LV.pits) for (let k = 0; k < w; k++) pits.add(p0 + k);
    for (const [col, row, w] of LV.plats) plats.push({ x: col * 16, y: GROUND - row * 16, w: w * 16 });
    for (const [col, row] of LV.coins) coins.push({ x: col * 16 + 8, y: GROUND - row * 16 - 8, got: 0 });
    for (const [col, row] of LV.spikes) thorns.push({ x: col * 16, y: GROUND - row * 16 });
    for (const [k, col] of LV.foes) if (FOE[k]) spawnFoe(k, col * 16 + 8);
    if (LV.boss) arenas[0] = { x0: LV.flagX - 400, x1: LV.flagX - 24 };
    syncGear(); hp = gear.max; placeHero(40); lockL = 0; lockR = LV.len * 16; camX = 0; LV.t = 0; LV.got = 0; LV.done = false; banner = LV.name; bannerSub = LANDS[LV.theme].name; bannerT = 1.8;
  }
  function step(dt) { if (LV.done) return; if (live) LV.t += dt;
    if (pl.x >= LV.flagX && !boss && live) { LV.done = true; const t = LV.t, b = SV.lvBest[LV.id], nb = !b || t < b; if (nb) { SV.lvBest[LV.id] = +t.toFixed(2); save(); }
      banner = 'Level clear!'; bannerSub = t.toFixed(1) + ' s' + (nb ? ' · new best!' : ''); bannerT = 2.5; sfx('win', 0.6); for (let i = 0; i < 30; i++) burst(LV.flagX, GROUND - 40, 3, ['#ffd23d', '#ffffff', '#ff5ea8', '#7ee05a'], 200, 160, 1);
      setTimeout(() => { if (LV && LV.done && window.UI) UI.levelClear({ t, coins: LV.got, best: nb }); }, 1600); } }
  function draw(x0, x1) { if (LV.flagX > x0 - 20 && LV.flagX < x1 + 20) drawFlag(LV.flagX, GROUND, time); }
  // ---------- the Build screen
  const $e = s => document.querySelector('#editor ' + s), cvE = document.getElementById('edc'), gE = cvE.getContext('2d');
  let SC = 3, EW = 0, EH = 0;
  function fit() { const r = cvE.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 1.5); EW = cvE.width = Math.max(10, Math.round(r.width * k)); EH = cvE.height = Math.max(10, Math.round(r.height * k)); SC = EH / VH; drawE(); }
  const viewW = () => EW / SC, maxScroll = () => Math.max(0, L.len * 16 - viewW());
  TOOLS.forEach(([k, ic, n]) => { const b = document.createElement('button'); b.className = 'tool' + (k === tool ? ' on' : ''); b.innerHTML = `<i>${ic}</i><span>${n}</span>`; b.dataset.t = k; b.onclick = () => { tool = k; document.querySelectorAll('#edTools .tool').forEach(x => x.classList.toggle('on', x === b)); sfx('click', 0.4); }; $e('#edTools').append(b); });
  LANDS.forEach((Ld, i) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = Ld.icon + ' ' + Ld.name; b.dataset.i = i; b.onclick = () => { push(); L.theme = i; ui(); }; $e('#edLand').append(b); });
  LENS.forEach(([n, v]) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = n; b.dataset.v = v; b.onclick = () => { push(); L.len = v; L.flag = Math.min(L.flag, v - 3); scroll = Math.min(scroll, maxScroll()); ui(); }; $e('#edLen').append(b); });
  $e('.ed-name').oninput = e => { L.name = e.target.value.slice(0, 24) || 'My level'; };
  $e('#edScroll').oninput = e => { scroll = e.target.value / 100 * maxScroll(); drawE(); };
  cvE.addEventListener('wheel', e => { e.preventDefault(); scroll = clamp(scroll + (e.deltaX || e.deltaY) * 0.6, 0, maxScroll()); $e('#edScroll').value = scroll / Math.max(1, maxScroll()) * 100; drawE(); }, { passive: false });
  const eLo = document.createElement('canvas'), eLc = eLo.getContext('2d');
  function drawE() { if (!L || !EW) return; const vw = Math.round(viewW()), t = performance.now() / 1000, cx = Math.round(scroll), Ld = LANDS[L.theme];
    if (eLo.width !== vw) { eLo.width = vw; eLo.height = VH; } useCtx(eLc); drawBackdrop(L.theme, cx, vw, 0, t);
    g.setTransform(1, 0, 0, 1, -cx, 0); const pit = k => k < 0 || L.pits.some(([p, w]) => k >= p && k < p + w);
    drawGroundRow(L.theme, cx - 16, cx + vw + 16, pit, L.len * 16, t);
    g.fillStyle = 'rgba(255,255,255,.12)'; for (let k = Math.floor(cx / 16); k * 16 < cx + vw; k++) g.fillRect(k * 16, 0, 1, GROUND); for (let r = 1; r < 10; r++) g.fillRect(cx, GROUND - r * 16, vw, 1);
    for (const [c, r, w] of L.plats) drawPlatform(L.theme, { x: c * 16, y: GROUND - r * 16, w: w * 16 });
    for (const [c, r] of L.coins) g.drawImage(coinSpr[0], c * 16 + 4, GROUND - r * 16 - 12);
    const T = landArt(L.theme, vw).t; for (const [c, r] of L.spikes) g.drawImage(T.thorn, c * 16, GROUND - r * 16 - 9);
    for (const [k, c] of L.foes) drawFoeSprite(L.theme, { kind: k, x: c * 16 + 8, y: k === 'wasp' ? GROUND - 70 : GROUND, face: -1, ground: true, vy: 0 }, t);
    if (L.boss) { g.globalAlpha = 0.85; drawBossSprite({ name: Ld.boss, x: L.flag * 16 - 100, y: BOSSES[Ld.boss].kind === 'flyer' ? GROUND - 70 : GROUND, face: -1, st: 'fight', flash: 0 }, t); g.globalAlpha = 1; }
    drawFlag(L.flag * 16 + 8, GROUND, t); drawHeroAt(40, GROUND, 1, 'idle', Math.floor(t * 5) % 4, null, t, SV.look, gear);
    if (drag && drag.c1 != null) { const a = Math.min(drag.c0, drag.c1), b2 = Math.max(drag.c0, drag.c1); g.fillStyle = 'rgba(255,216,61,.5)'; g.fillRect(a * 16, drag.tool === 'pit' ? GROUND : GROUND - drag.r * 16, (b2 - a + 1) * 16, drag.tool === 'pit' ? VH - GROUND : 8); }
    g.setTransform(1, 0, 0, 1, 0, 0); gE.imageSmoothingEnabled = false; gE.drawImage(eLo, 0, 0, vw, VH, 0, 0, vw * SC, EH); }
  const cell = e => { const r = cvE.getBoundingClientRect(), x = (e.clientX - r.left) * EW / r.width / SC + scroll, y = (e.clientY - r.top) * EH / r.height / SC; return { c: clamp(Math.floor(x / 16), 0, L.len - 1), r: clamp(Math.floor((GROUND - y) / 16), 0, 8) }; };
  const push = () => { hist.push(JSON.stringify(L)); if (hist.length > 60) hist.shift(); };
  function eraseAt(c, r) { const n = JSON.stringify(L); L.plats = L.plats.filter(([p, pr, w]) => !(pr === r + 1 && c >= p && c < p + w)); L.coins = L.coins.filter(([cc, cr]) => !(cc === c && cr === r)); L.spikes = L.spikes.filter(([cc, cr]) => !(cc === c && cr === r)); if (JSON.stringify(L) === n) { L.foes = L.foes.filter(([, cc]) => cc !== c); L.pits = L.pits.filter(([p, w]) => !(c >= p && c < p + w)); } }
  cvE.addEventListener('pointerdown', e => { cvE.setPointerCapture(e.pointerId); const { c, r } = cell(e); push();
    if (tool === 'plat' || tool === 'pit') { drag = { tool, c0: c, c1: c, r: r + 1 }; drawE(); return; }
    if (tool === 'erase') { eraseAt(c, r); drag = { tool }; }
    if (tool === 'coin') { if (!L.coins.some(([cc, cr]) => cc === c && cr === r)) L.coins.push([c, r]); drag = { tool }; }
    if (tool === 'spike' && !L.spikes.some(([cc, cr]) => cc === c && cr === r)) L.spikes.push([c, r]);
    if (FOE[tool] && c > 4) { L.foes = L.foes.filter(([, cc]) => cc !== c); L.foes.push([tool, c]); }
    if (tool === 'flag') L.flag = clamp(c, 10, L.len - 1);
    sfx('click', 0.35); drawE(); });
  cvE.addEventListener('pointermove', e => { if (!drag) return; const { c, r } = cell(e); if (drag.c0 != null) { drag.c1 = c; drawE(); } else if (drag.tool === 'erase') { eraseAt(c, r); drawE(); } else if (drag.tool === 'coin' && !L.coins.some(([cc, cr]) => cc === c && cr === r)) { L.coins.push([c, r]); drawE(); } });
  const up = () => { if (drag && drag.c0 != null) { const a = Math.min(drag.c0, drag.c1), w = Math.abs(drag.c1 - drag.c0) + 1; if (drag.tool === 'plat') { L.plats = L.plats.filter(([p, pr, pw]) => !(pr === drag.r && p < a + w && p + pw > a)); L.plats.push([a, drag.r, w]); } else if (a > 3) { L.pits = L.pits.filter(([p, pw]) => !(p < a + w && p + pw > a)); L.pits.push([a, Math.min(w, 6)]); } } drag = null; drawE(); };
  cvE.addEventListener('pointerup', up); cvE.addEventListener('pointercancel', up);
  function ui() { $e('.ed-name').value = L.name; document.querySelectorAll('#edLand .chip').forEach(b => b.classList.toggle('on', +b.dataset.i === L.theme)); document.querySelectorAll('#edLen .chip').forEach(b => b.classList.toggle('on', +b.dataset.v === L.len)); $e('[data-a="boss"]').classList.toggle('on', L.boss);
    const li = $e('#edList'); li.innerHTML = ''; SV.levels.forEach((l, i) => { const w = document.createElement('span'); w.className = 'lvchip' + (l.id === L.id ? ' on' : ''); const b = document.createElement('button'); b.textContent = l.name + (SV.lvBest[l.id] ? ` · ${SV.lvBest[l.id].toFixed(1)}s` : ''); b.onclick = () => { L = clone(l); hist = []; scroll = 0; ui(); }; const x = document.createElement('button'); x.textContent = '✕'; x.title = 'Delete'; x.onclick = () => { if (!confirm(`Delete "${l.name}"?`)) return; SV.levels.splice(i, 1); save(); ui(); }; w.append(b, x); li.append(w); });
    if (!SV.levels.length) li.innerHTML = '<span class="muted">Saved levels show up here.</span>'; drawE(); }
  function saveL() { const i = SV.levels.findIndex(l => l.id === L.id), c = clone(L); if (i >= 0) SV.levels[i] = c; else SV.levels.unshift(c); SV.levels = SV.levels.slice(0, 12); save(); ui(); }
  const tip = s => { $e('.ed-tip').textContent = s; };
  document.querySelectorAll('#editor [data-a]').forEach(b => b.addEventListener('click', async () => { const a = b.dataset.a; sfx('click', 0.4);
    if (a === 'close') UI.closeEditor(); if (a === 'undo' && hist.length) { L = JSON.parse(hist.pop()); ui(); } if (a === 'new') { push(); L = blank(); L.plats = []; L.coins = []; L.foes = []; L.spikes = []; L.pits = []; scroll = 0; ui(); } if (a === 'boss') { push(); L.boss = !L.boss; ui(); }
    if (a === 'save') { saveL(); tip('Saved!'); } if (a === 'play') { saveL(); UI.playLevel(L); }
    if (a === 'copy') { const code = 'PHL1.' + btoa(unescape(encodeURIComponent(JSON.stringify(L)))); try { await navigator.clipboard.writeText(code); tip('Level code copied. Send it to a friend!'); } catch (e) { prompt('Copy this level code:', code); } }
    if (a === 'paste') { let code = ''; try { code = await navigator.clipboard.readText(); } catch (e) {} if (!code || !code.trim().startsWith('PHL1.')) code = prompt('Paste a level code:') || ''; try { const o = JSON.parse(decodeURIComponent(escape(atob(code.trim().slice(5))))); if (!Array.isArray(o.plats)) throw 0; push(); L = { ...blank(), ...o, id: Date.now() % 1e9, len: LENS.some(l => l[1] === o.len) ? o.len : 80, theme: clamp(o.theme | 0, 0, 4) }; ui(); tip('Level loaded. Press Play to try it.'); } catch (e) { if (code) tip('That is not a Pocket Hero level code.'); } } }));
  function open() { fit(); ui(); }
  addEventListener('resize', () => { if (mode === 'editor') fit(); });
  return { play, restart, step, draw, open, get L() { return L; } };
})();
