// =====================================================================
// UI: the title, land map, shop, pause menu, results and settings
// =====================================================================
const UI = (() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const screens = ['title', 'map', 'shop', 'pause', 'result', 'settings', 'help', 'editor', 'hero'];
  let back = [];
  function show(id, keepBack) { if (!keepBack) back = []; screens.forEach(s => $('#' + s).classList.toggle('on', s === id)); document.body.dataset.mode = id || 'play'; }
  function over(id) { const cur = screens.find(s => $('#' + s).classList.contains('on')); back.push(cur); show(id, true); }
  function goBack() { const b = back.pop(); if (b) show(b, true); else show('title'); }
  const toastEl = $('#toast'); let toastT = 0;
  function toast(s) { toastEl.innerHTML = s; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2200); }
  const click = () => sfx('click', 0.4);
  const goFull = () => { try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) {} };
  const gold = () => $$('.goldN').forEach(e => e.textContent = SV.gold.toLocaleString());
  // ---------- the demo world behind the menus
  function demoWorld() { live = false; mode = 'title'; startWorld(clamp(SV.unlocked - 1, 0, 4), { quiet: true }); AUDIO.music(clamp(SV.unlocked - 1, 0, 4)); }
  // ---------- title
  function goTitle() { save(); demoWorld(); show('title'); gold(); $('#contLand').textContent = SV.beat.length >= 5 ? 'All lands saved!' : `Next: ${LANDS[Math.min(4, SV.unlocked - 1)].icon} ${LANDS[Math.min(4, SV.unlocked - 1)].name}`; }
  $('#tPlay').onclick = () => { click(); if (!SV.made) openHero(true); else goMap(); };
  $('#tHero').onclick = () => { click(); openHero(false); };
  $('#tShop').onclick = () => { click(); openShop(); };
  $('#tBuild').onclick = () => { click(); openEditor(); };
  $$('[data-open="settings"]').forEach(b => b.onclick = () => { click(); settingsUI(); over('settings'); });
  $$('[data-open="help"]').forEach(b => b.onclick = () => { click(); over('help'); });
  $$('[data-back]').forEach(b => b.onclick = () => { click(); goBack(); });
  // ---------- the land map
  function goMap() { if (mode !== 'title' && mode !== 'shop') demoWorld(); mode = 'map'; show('map'); gold(); const box = $('#lands'); box.innerHTML = '';
    LANDS.forEach((Ld, i) => { const open = i < SV.unlocked, beat = SV.beat.includes(i), hb = SV.hardBeat.includes(i), best = SV.best[i];
      const b = document.createElement('button'); b.className = 'land' + (open ? '' : ' locked') + (beat ? ' beat' : '') + (open && !beat ? ' next' : ''); b.style.setProperty('--a', Ld.sky[1][1]); b.style.setProperty('--b', Ld.sky[Ld.sky.length - 1][1]);
      b.innerHTML = `<span class="ln">${i + 1}</span><span class="li">${open ? Ld.icon : '🔒'}</span><b>${Ld.name}</b><small>${!open ? 'Beat the land before' : beat ? `✔ Saved${best ? ' · ' + fmt(best) : ''}${hb ? ' · 🔥' : ''}` : 'Boss: ' + Ld.bossName}</small>`;
      b.disabled = !open; b.onclick = () => { click(); startLand(i); }; box.append(b); });
    $('#hardRow').hidden = SV.beat.length < 5; $('#hardT').checked = !!SV.hard; }
  $('#hardT').onchange = e => { SV.hard = e.target.checked; save(); toast(SV.hard ? '🔥 Hard mode on: tougher foes, more of them' : 'Hard mode off'); };
  $('#mShop').onclick = () => { click(); openShop(); };
  const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  // ---------- playing
  function startLand(i) { goFull(); AUDIO.init(); startWorld(i, { hard: SV.hard }); live = true; mode = 'play'; show(null); clearKeys(); AUDIO.music(i); if (!SV.seenHelp) { SV.seenHelp = true; save(); toast(touchUI ? 'Hold ◀ ▶ to run, ⤒ to jump, ⚔ to swing' : 'Arrows or A/D to run · Space to jump · J to swing · Esc to pause'); } }
  function playLevel(l) { goFull(); LVL.play(l); live = true; mode = 'play'; show(null); clearKeys(); AUDIO.music(l.theme); }
  function pause() { if (mode !== 'play') return; mode = 'pause'; clearKeys(); save(); show('pause'); AUDIO.stopMusic(); $('#pTitle').textContent = LV ? LV.name : LANDS[land].name; $('#pRestart').textContent = LV ? '↻ Restart level' : '↻ Restart land'; $('#pQuit').textContent = LV ? '🛠️ Back to Build' : '🗺️ Quit to map'; $('#pJuice').textContent = SV.juice; }
  function resume() { if (mode !== 'pause') return; mode = 'play'; show(null); clearKeys(); AUDIO.music(land, !!boss); goFull(); }
  $('#pauseBtn').onclick = e => { e.stopPropagation(); click(); pause(); };
  $('#pResume').onclick = () => { click(); resume(); };
  $('#pRestart').onclick = () => { click(); if (LV) LVL.restart(); else startWorld(land, { hard: SV.hard }); mode = 'play'; show(null); clearKeys(); AUDIO.music(land); };
  $('#pQuit').onclick = () => { click(); if (LV) { openEditor(); } else goMap(); };
  // ---------- results
  function landClear() { if (LV || run.done) return; run.done = true; live = false; mode = 'result'; clearKeys(); const i = land, first = !SV.beat.includes(i);
    if (first) SV.beat.push(i); if (SV.hard && !SV.hardBeat.includes(i)) SV.hardBeat.push(i); SV.unlocked = Math.max(SV.unlocked, Math.min(5, i + 2)); const bonus = (first ? 100 : 25) * (SV.hard ? 2 : 1); SV.gold += bonus; run.coins += bonus;
    const nb = !SV.best[i] || run.t < SV.best[i]; if (nb) SV.best[i] = +run.t.toFixed(1); save();
    const all = SV.beat.length >= 5 && first && i === 4;
    $('#rTitle').textContent = all ? 'You saved the kingdom!' : 'Land saved!'; $('#rSub').textContent = all ? 'Every boss is beaten. Hard mode is now on the map.' : `${LANDS[i].bossName} is beaten.`;
    $('#rStars').innerHTML = [1, run.faints === 0, run.falls === 0].map(s => `<i class="${s ? 'on' : ''}">★</i>`).join('');
    $('#rRows').innerHTML = row('⏱️ Time', fmt(run.t) + (nb ? ' <em>best!</em>' : '')) + row('🪙 Coins', '+' + run.coins.toLocaleString() + ` <em>incl. ${bonus} bonus</em>`) + row('💥 Foes beaten', run.kills) + row('😵 Faints', run.faints) + row('💦 Falls', run.falls);
    $('#rHint').textContent = 'Stars: save the land, no faints, no falls.';
    const nx = $('#rNext'); nx.hidden = i >= 4; nx.textContent = `▶ ${LANDS[Math.min(4, i + 1)].icon} ${LANDS[Math.min(4, i + 1)].name}`; nx.onclick = () => { click(); startLand(i + 1); };
    $('#rMap').textContent = '🗺️ Map'; $('#rMap').onclick = () => { click(); goMap(); }; $('#rShop').hidden = false; show('result'); gold(); AUDIO.music(i); }
  function levelClear(r) { live = false; mode = 'result'; clearKeys(); $('#rTitle').textContent = 'Level clear!'; $('#rSub').textContent = LV.name; $('#rStars').innerHTML = '';
    $('#rRows').innerHTML = row('⏱️ Time', r.t.toFixed(1) + ' s' + (r.best ? ' <em>best!</em>' : '')) + row('🪙 Coins', r.coins); $('#rHint').textContent = 'Coins in your own levels are just for fun: they do not go in your purse.';
    const nx = $('#rNext'); nx.hidden = false; nx.textContent = '↻ Play again'; nx.onclick = () => { click(); playLevel(LVL.L); };
    $('#rMap').textContent = '🛠️ Back to Build'; $('#rMap').onclick = () => { click(); openEditor(); }; $('#rShop').hidden = true; show('result'); }
  const row = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
  $('#rShop').onclick = () => { click(); openShop(); };
  // ---------- the shop
  let tab = 'gear';
  const pv = $('#pvCanvas'), pvc = pv.getContext('2d');
  function openShop() { if (mode === 'title' || mode === 'map' || mode === 'result') { /* keep the demo going behind */ } if (mode !== 'title' && mode !== 'map') demoWorld(); mode = 'shop'; show('shop'); shopUI(); }
  $$('#shop .tabs button').forEach(b => b.onclick = () => { click(); tab = b.dataset.tab; shopUI(); });
  $('#sBack').onclick = () => { click(); goMap(); };
  // item icons in pixels: weapons on their own, everything else worn by your hero
  const capeIdle = [0, 1, 2, 3, 4, 5].map(i => [-1.2 - i * 1.6, 0.8 + i * 1.5]);
  function gearWith(slot, id) { const G = { ...gear, cape: (CAPES[SV.cape] || CAPES.none).c }; if (slot === 'head') G.head = id; if (slot === 'body') G.body = id; if (slot === 'feet') G.feet = id; if (slot === 'charm') G.charm = id; if (slot === 'cape') G.cape = CAPES[id].c; return G; }
  function iconFor(c, kind, id) { c.width = c.height = 32; const x = c.getContext('2d'); x.clearRect(0, 0, 32, 32);
    if (kind === 'weapon') { const w = ITEMS[id].w; x.drawImage(bake(() => weaponShapes(w.kind, [8, 25], Math.PI - 0.78, Math.min(w.len + 4, 17))), 0, 0); return; }
    if (kind === 'juice') { x.imageSmoothingEnabled = false; x.drawImage(juiceSpr, 6, 2, 21, 27); return; }
    heroSprite('idle', 0, capeIdle, 0, SV.look, gearWith(kind, id), false); x.drawImage(heroCv, 0, 0); }
  const STATN = { atk: 'ATK', def: 'DEF', spd: 'SPD', crit: 'CRIT', luck: 'LUCK', hp: 'HP' };
  function shopUI() { gold(); $$('#shop .tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); const grid = $('#shopGrid'); grid.innerHTML = '';
    const card = (kind, id, name, desc, chips, btnTxt, btnCls, onBuy, tag) => { const d = document.createElement('div'); d.className = 'item' + (btnCls === 'eq' ? ' equipped' : ''); const c = document.createElement('canvas'); iconFor(c, kind, id);
      d.innerHTML = `${tag ? `<span class="tag">${tag}</span>` : ''}<b>${name}</b><p>${desc}</p><div class="chips">${chips}</div>`; d.prepend(c); const b = document.createElement('button'); b.className = 'b sm ' + btnCls; b.innerHTML = btnTxt; b.onclick = onBuy; d.append(b); grid.append(d); };
    if (tab === 'gear') for (const id in ITEMS) { const it = ITEMS[id], own = SV.owned.includes(id), on = SV.equip[it.slot] === id, chips = Object.entries(it.st).map(([k, v]) => `<span class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${v} ${STATN[k]}</span>`).join('') + (it.dbl ? '<span>Double jump</span>' : '') + (it.w && it.w.proj ? '<span>Shoots</span>' : '');
      card(it.slot, id, it.n, it.d, chips, on ? (it.slot === 'weapon' ? 'Equipped' : 'Take off') : own ? 'Equip' : `🪙 ${it.price.toLocaleString()}`, on ? 'eq' : own ? 'green' : SV.gold >= it.price ? '' : 'poor', () => {
        if (on) { if (it.slot === 'weapon') return; SV.equip[it.slot] = null; sfx('click', 0.4); }
        else if (own) { SV.equip[it.slot] = id; sfx('click', 0.5); toast(`Equipped <b>${it.n}</b>`); }
        else if (SV.gold >= it.price) { SV.gold -= it.price; SV.owned.push(id); SV.equip[it.slot] = id; sfx('buy', 0.6); toast(`Bought <b>${it.n}</b>!`); }
        else { sfx('nope', 0.5); toast(`You need ${(it.price - SV.gold).toLocaleString()} more coins`); return; }
        save(); syncGear(); hp = gear.max; shopUI(); }, it.slot); }
    if (tab === 'looks') { const w = document.createElement('div'); w.className = 'item lookbtn'; w.innerHTML = '<b>Your look</b><p>Hair, skin, eyes and clothes are free to change any time.</p>'; const b = document.createElement('button'); b.className = 'b sm blue'; b.textContent = '✂ Change my look'; b.onclick = () => { click(); openHero(false, 'shop'); }; w.append(b); grid.append(w);
      for (const id in CAPES) { const C = CAPES[id], own = SV.capes.includes(id), on = SV.cape === id;
        card('cape', id, C.n, id === 'none' ? 'Travel light.' : id === 'rainbow' ? 'Every colour at once.' : 'Flaps in the wind as you run.', '', on ? 'Wearing' : own ? 'Wear' : `🪙 ${C.price.toLocaleString()}`, on ? 'eq' : own ? 'green' : SV.gold >= C.price ? '' : 'poor', () => {
          if (on) return; if (!own) { if (SV.gold < C.price) { sfx('nope', 0.5); toast(`You need ${(C.price - SV.gold).toLocaleString()} more coins`); return; } SV.gold -= C.price; SV.capes.push(id); sfx('buy', 0.6); toast(`Bought the <b>${C.n}</b>!`); } else sfx('click', 0.5); SV.cape = id; save(); syncGear(); shopUI(); }); } }
    if (tab === 'snacks') { card('juice', 'juice', 'Berry Juice', `Drink it (Q, or 🧃 on touch) to heal ${JUICE_HEAL}. You can carry ${JUICE_MAX}.`, `<span>You have ${SV.juice}</span>`, SV.juice >= JUICE_MAX ? 'Full' : `🪙 ${JUICE_PRICE}`, SV.juice >= JUICE_MAX ? 'eq' : SV.gold >= JUICE_PRICE ? '' : 'poor', () => {
        if (SV.juice >= JUICE_MAX) return; if (SV.gold < JUICE_PRICE) { sfx('nope', 0.5); toast('Not enough coins'); return; } SV.gold -= JUICE_PRICE; SV.juice++; sfx('slurp', 0.5); save(); shopUI(); }); }
    const s = stats(); $('#pvStats').innerHTML = Object.keys(STATN).map(k => `<div><span>${STATN[k]}</span><b>${s[k]}</b></div>`).join(''); }
  function heroPreview(c, t) { const x = c.getContext('2d'); if (c.width !== 48) { c.width = 48; c.height = 40; } x.imageSmoothingEnabled = false; x.clearRect(0, 0, 48, 40);
    const cyc = t % 6, anim = cyc < 2.4 ? 'idle' : cyc < 4.6 ? 'run' : 'attack', A = ANIMS[anim], f = anim === 'attack' ? Math.min(5, Math.floor((cyc - 4.6) * 9)) : Math.floor(t * A.fps) % A.n;
    const cp = [0, 1, 2, 3, 4, 5].map(i => [-1.2 - i * (anim === 'run' ? 2 : 1.4), 0.8 + i * (anim === 'run' ? 0.6 : 1.5) + Math.sin(t * 6 + i) * 0.4]);
    x.fillStyle = 'rgba(22,19,31,.25)'; x.fillRect(16, 37, 16, 1); heroSprite(anim, f, cp, t, SV.look, gear, false); x.drawImage(heroCv, 8, 6); }
  function drawPreview() { heroPreview(pv, performance.now() / 1000); }
  // ---------- the hero creator
  let heroThen = null; const hv = $('#hvCanvas');
  const SW = { hairC: ['Hair colour', LOOK.hairC], skin: ['Skin', LOOK.skin], eyes: ['Eyes', LOOK.eyes], shirt: ['Shirt', LOOK.cloth], pants: ['Pants', LOOK.cloth], shoes: ['Shoes', LOOK.cloth] };
  function openHero(first, from) { heroThen = first ? 'map' : from || 'title'; if (mode !== 'title' && mode !== 'map' && mode !== 'shop') demoWorld(); mode = 'hero'; show('hero'); $('#hName').value = SV.look.name || ''; $('#hDone').textContent = first ? '▶ Start the adventure' : '✔ Done'; heroUI(); }
  function heroUI() { const box = $('#hOpts'); box.innerHTML = '';
    const hs = document.createElement('div'); hs.className = 'hgrp'; hs.innerHTML = '<span class="lbl">Hair style</span><div class="hair"></div>'; LOOK.hair.forEach(h => { const b = document.createElement('button'); b.className = 'hs' + (SV.look.hair === h ? ' on' : ''); const c = document.createElement('canvas'); c.width = c.height = 20; heroSprite('idle', 0, null, 0, { ...SV.look, hair: h }, { weapon: 'none' }, false); c.getContext('2d').drawImage(heroCv, 7, 0, 20, 20, 0, 1, 20, 20); b.append(c, LOOK.hairName[h]); b.onclick = () => { SV.look.hair = h; click(); save(); heroUI(); }; hs.querySelector('.hair').append(b); }); box.append(hs);
    for (const k in SW) { const [n, cols] = SW[k], gp = document.createElement('div'); gp.className = 'hgrp'; gp.innerHTML = `<span class="lbl">${n}</span><div class="sw"></div>`; cols.forEach(c => { const b = document.createElement('button'); b.className = 'swatch' + (SV.look[k] === c ? ' on' : ''); b.style.background = c; b.setAttribute('aria-label', n + ' ' + c); b.onclick = () => { SV.look[k] = c; click(); save(); heroUI(); }; gp.querySelector('.sw').append(b); }); box.append(gp); } }
  $('#hName').oninput = e => { SV.look.name = e.target.value.replace(/[^A-Za-z0-9 '!?.-]/g, '').slice(0, 12); save(); };
  $('#hRand').onclick = () => { const pick = a => a[(Math.random() * a.length) | 0]; Object.assign(SV.look, { hair: pick(LOOK.hair), hairC: pick(LOOK.hairC), skin: pick(LOOK.skin), eyes: pick(LOOK.eyes), shirt: pick(LOOK.cloth), pants: pick(LOOK.cloth), shoes: pick(LOOK.cloth) }); sfx('check', 0.4); save(); heroUI(); };
  $('#hDone').onclick = () => { click(); if (!SV.look.name) SV.look.name = 'Hero'; SV.made = true; save(); if (heroThen === 'map') goMap(); else if (heroThen === 'shop') { mode = 'shop'; show('shop'); shopUI(); } else goTitle(); };
  // ---------- the Build screen
  function openEditor() { if (mode !== 'title' && mode !== 'map') demoWorld(); live = false; mode = 'editor'; LV = null; show('editor'); requestAnimationFrame(() => LVL.open()); }
  function closeEditor() { goTitle(); }
  // ---------- settings
  function settingsUI() { $('#sMusic').value = SV.set.music * 100; $('#sSfx').value = SV.set.sfx * 100; $('#sShake').checked = SV.set.shake; $$('#sQual button').forEach(b => b.classList.toggle('on', b.dataset.q === SV.set.quality)); }
  $('#sMusic').oninput = e => { SV.set.music = e.target.value / 100; AUDIO.vol(); save(); };
  $('#sSfx').oninput = e => { SV.set.sfx = e.target.value / 100; AUDIO.vol(); save(); };
  $('#sSfx').onchange = () => sfx('coin', 0.5);
  $('#sShake').onchange = e => { SV.set.shake = e.target.checked; save(); };
  $$('#sQual button').forEach(b => b.onclick = () => { SV.set.quality = b.dataset.q; save(); resize(); settingsUI(); click(); });
  $('#sFull').onclick = () => { click(); if (document.fullscreenElement) document.exitFullscreen(); else goFull(); };
  $('#sReset').onclick = () => { if (!confirm('Start over? This clears your coins, gear, lands and levels.')) return; SV = DEF_SAVE(); save(); syncGear(); hp = gear.max; toast('Fresh start!'); goTitle(); };
  // ---------- keyboard and touch
  const KM = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'jump', arrowup: 'jump', w: 'jump', z: 'jump', j: 'attack', x: 'attack', k: 'attack', q: 'potion', e: 'potion' };
  addEventListener('keydown', e => { const k = e.key.toLowerCase();
    if (mode === 'play') { if (k === 'escape' || k === 'p') { e.preventDefault(); pause(); return; } const a = KM[k]; if (a) { e.preventDefault(); if (!e.repeat) press(a); } touch(false); return; }
    if (k === 'escape' && back.length) { goBack(); return; }
    if (mode === 'pause' && (k === 'escape' || k === 'p')) { e.preventDefault(); resume(); return; }
    if (k === 'enter' && /^(title|map|result)$/.test(document.body.dataset.mode)) { const b = document.querySelector('.screen.on .b.go:not([hidden]), .screen.on .land.next'); if (b && document.activeElement === document.body) { e.preventDefault(); b.click(); } } });
  addEventListener('keyup', e => { const a = KM[e.key.toLowerCase()]; if (a) rel(a); });
  addEventListener('blur', () => { if (mode === 'play') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
  $$('#pad button').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(k); b.classList.add('press'); }); const up = () => { rel(k); b.classList.remove('press'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); b.addEventListener('contextmenu', e => e.preventDefault()); });
  function touch(on) { if (touchUI === on) return; touchUI = on; document.body.classList.toggle('touch', on); }
  addEventListener('touchstart', () => touch(true), { passive: true, capture: true });
  if (matchMedia('(pointer:coarse)').matches) touch(true);
  function padStart() { if (mode === 'play') pause(); else if (mode === 'pause') resume(); }
  // ---------- the frame loop
  let last = 0, acc = 0, jt = 0;
  function frame(t) { requestAnimationFrame(frame); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    if (mode !== 'pause' && mode !== 'editor') { acc += dt; let n = 0; while (acc >= 1 / 60 && n < 5) { update(1 / 60); acc -= 1 / 60; n++; } if (n === 5) acc = 0; }
    if (mode !== 'editor') render(); if (mode === 'shop') drawPreview(); if (mode === 'hero') heroPreview(hv, t / 1000);
    if (mode === 'play') { jt += dt; if (jt > 0.25) { jt = 0; $('#padJuice').textContent = SV.juice; } } }
  requestAnimationFrame(frame);
  goTitle();
  setInterval(() => { if (mode === 'play') save(); }, 15000);
  return { landClear, levelClear, playLevel, closeEditor, padStart, toast, goTitle };
})();
window.UI = UI;
