// =====================================================================
// ENGINE: running, jumping, fighting, foes, bosses and the five lands.
// The movement and combat rules come from the Showcase platformer;
// everything here is driven by the new art in art.js.
// =====================================================================
const VH = 180, GROUND = 150, BLEN = 2400, CHECK = 1200;
let VW = 320, viewTop = 0;
// ---------- gear and the save
const BASE = { atk: 20, def: 6, spd: 10, crit: 5, luck: 3, hp: 100 };
const ITEMS = {
  twig: { n: 'Twig Sword', slot: 'weapon', price: 0, st: { atk: 6 }, w: { kind: 'twig', len: 10 }, d: 'A good stick. Every knight starts somewhere.' },
  reed: { n: 'Reed Spear', slot: 'weapon', price: 350, st: { atk: 14, crit: 6 }, w: { kind: 'reed', len: 15, reach: 10 }, d: 'Long reach. Poke foes from further away.' },
  sling: { n: 'Slingshot', slot: 'weapon', price: 500, st: { atk: 12, spd: 4 }, w: { kind: 'sling', len: 6, proj: 'pebble' }, d: 'Fires pebbles right across the screen.' },
  pepper: { n: 'Pepper Axe', slot: 'weapon', price: 800, st: { atk: 30, spd: -3 }, w: { kind: 'pepper', len: 9, burn: true, slow: true }, d: 'Hits hard and sets foes on fire. A bit slow.' },
  wand: { n: 'Bubble Wand', slot: 'weapon', price: 1000, st: { atk: 13, crit: 5 }, w: { kind: 'wand', len: 11, proj: 'bubble' }, d: 'Bubbles float through two foes at once.' },
  dragon: { n: 'Dragonfly Blade', slot: 'weapon', price: 1600, st: { atk: 24, crit: 12, spd: 4 }, w: { kind: 'dragon', len: 12, wave: true }, d: 'Critical hits send a wave flying ahead.' },
  acorn: { n: 'Acorn Helm', slot: 'head', price: 150, st: { def: 5, hp: 15 }, d: 'Snug, sturdy and slightly nutty.' },
  crown: { n: 'Lily Crown', slot: 'head', price: 1200, st: { def: 6, luck: 12 }, d: 'Foes drop more coins.' },
  leaf: { n: 'Leaf Vest', slot: 'body', price: 200, st: { def: 8, spd: 2 }, d: 'Light and leafy.' },
  shell: { n: 'Shell Armour', slot: 'body', price: 1100, st: { def: 18, hp: 40 }, d: 'Borrowed from a very understanding turtle.' },
  slippers: { n: 'Lily Slippers', slot: 'feet', price: 180, st: { spd: 8 }, d: 'Run faster.' },
  spring: { n: 'Spring Boots', slot: 'feet', price: 700, st: { spd: 4, def: 2 }, dbl: true, d: 'Jump again in mid-air.' },
  clover: { n: 'Lucky Clover', slot: 'charm', price: 400, st: { luck: 12, crit: 4 }, d: 'More critical hits and more coins.' },
  jar: { n: 'Firefly Jar', slot: 'charm', price: 300, st: { hp: 15 }, light: true, d: 'Lights up the Crystal Caves.' },
};
const JUICE_PRICE = 40, JUICE_HEAL = 40, JUICE_MAX = 9;
const SAVE_KEY = 'pocket-hero-1';
const DEF_SAVE = () => ({ gold: 0, owned: ['twig'], equip: { weapon: 'twig', head: null, body: null, feet: null, charm: null }, juice: 2, look: DEF_LOOK(), made: false, cape: 'none', capes: ['none'], unlocked: 1, beat: [], best: {}, hard: false, hardBeat: [], levels: [], lvBest: {}, set: { music: 0.5, sfx: 0.8, shake: true, quality: 'auto' }, seenHelp: false, stats: { coins: 0, kills: 0, bosses: 0 } });
function loadSave() { try { const o = JSON.parse(localStorage.getItem(SAVE_KEY)); if (o && typeof o === 'object') { const d = DEF_SAVE(); return Object.assign(d, o, { set: Object.assign(d.set, o.set || {}), equip: Object.assign(d.equip, o.equip || {}), look: Object.assign(d.look, o.look || {}), stats: Object.assign(d.stats, o.stats || {}) }); } } catch (e) {} return DEF_SAVE(); }
let SV = loadSave();
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SV)); } catch (e) {} }
function stats(eq = SV.equip) { const s = { ...BASE }; for (const k in eq) { const it = eq[k] && ITEMS[eq[k]]; if (it) for (const a in it.st) s[a] += it.st[a]; } return s; }
let gear = {};
function syncGear() { const s = stats(), w = ITEMS[SV.equip.weapon] || ITEMS.twig; gear = Object.assign({}, s, w.w, { weapon: w.w.kind, head: SV.equip.head, body: SV.equip.body, feet: SV.equip.feet, dbl: !!(SV.equip.feet && ITEMS[SV.equip.feet].dbl), light: SV.equip.charm === 'jar', charm: SV.equip.charm, cape: (CAPES[SV.cape] || CAPES.none).c, max: s.hp, name: w.n }); }
syncGear();
let hp = gear.max;

// ---------- foes and bosses (behaviour from the Showcase: hopper, flyer, walker; jumper, charger, flyer bosses)
const FOE = { shroom: { hp: 6, dmg: 12, w: 14, h: 12 }, wasp: { hp: 4, dmg: 9, w: 14, h: 10 }, beetle: { hp: 10, dmg: 16, w: 10, h: 24 } };
const BOSSES = {
  Snapjaw: { hp: 110, kind: 'jumper', w: 56, h: 34, minion: 'shroom' },
  Rhino: { hp: 150, kind: 'charger', w: 58, h: 38 },
  Gumdrop: { hp: 180, kind: 'jumper', w: 42, h: 48, throws: 'gumball' },
  Moth: { hp: 160, kind: 'flyer', w: 56, h: 40, throws: 'shard' },
  'Storm Knight': { hp: 230, kind: 'charger', w: 28, h: 58, throws: 'orb' },
};
// ---------- world state
let land = 0, LV = null, live = false, mode = 'title', loopN = 0;
const plats = [], foes = [], coins = [], shots = [], parts = [], pops = [], thorns = [], made = new Set(), pits = new Set(), arenas = {}, bossDone = {};
let boss = null, lockL = 0, lockR = BLEN, camX = 0, time = 0, shake = 0, banner = null, bannerSub = '', bannerT = 0, bolt = 0, endT = 0;
const run = { t: 0, coins: 0, faints: 0, kills: 0, done: false, check: 0, falls: 0 };
const pl = { x: 40, y: GROUND, vx: 0, vy: 0, face: 1, ground: true, anim: 'idle', at: 0, atk: -1, coyote: 0, buf: 0, land: 0, combo: 0, comboT: 0, cape: [], inv: 0, jumps: 0, dead: 0, safeX: 40, neck: null };
for (let i = 0; i < 6; i++) pl.cape.push({ x: pl.x - i * 2, y: pl.y - 20, px: pl.x - i * 2, py: pl.y - 20 });
const keys = { left: 0, right: 0, jump: 0, attack: 0, potion: 0 }, pressed = {};
function press(k) { if (!keys[k]) pressed[k] = 1; keys[k] = 1; }
function rel(k) { keys[k] = 0; }
function clearKeys() { for (const k in keys) keys[k] = 0; for (const k in pressed) delete pressed[k]; }
const pitAt = x => pits.has(Math.floor(x / 16));
const B = () => LANDS[land];

// ---------- the land, built 256 units at a time from a seed
function chunk(ci) {
  if (LV || made.has(ci) || ci < 0 || ci * 256 >= BLEN) return; made.add(ci);
  const x0 = ci * 256, L = LANDS[land], sd = ci * 9.17 + land * 31.3 + 1, inBoss = x0 + 256 > BLEN - 430;
  if (inBoss) { if (!bossDone[0] && !arenas[0]) arenas[0] = { x0: BLEN - 400, x1: BLEN - 40 }; return; }
  if (ci === 0) { for (let k = 0; k < 4; k++) coins.push({ x: 120 + k * 14, y: GROUND - 14 - Math.sin(k / 3 * Math.PI) * 18, got: 0 }); return; }
  let pitR = null;
  if (ci >= 2 && hash(sd * 1.7) > 0.38) { const w = land === 0 ? 2 : 2 + (hash(sd * 2.9) * (land >= 3 ? 3 : 2) | 0), t0 = Math.floor((x0 + 96 + hash(sd * 3.1) * 64) / 16), px = t0 * 16;
    if (px + w * 16 < CHECK - 48 || px > CHECK + 48) { pitR = [px, px + w * 16]; for (let k = 0; k < w; k++) pits.add(t0 + k); for (let k = 0; k < 4; k++) coins.push({ x: px + w * 8 - 18 + k * 12, y: GROUND - 26 - Math.sin((k + 0.5) / 4 * Math.PI) * 16, got: 0 }); if (w >= 3) plats.push({ x: px + w * 8 - 12, y: GROUND - 26, w: 24 }); } }
  if (!pitR && ci >= 2 && hash(sd * 2.3) > 0.4) { const tx = Math.floor((x0 + 120 + hash(sd * 4.1) * 80) / 16) * 16; if (Math.abs(tx - CHECK) > 40) thorns.push({ x: tx, y: GROUND }); }
  const n = hash(sd); if (n > 0.3) { const px = x0 + 20 + ((hash(sd * 3.3) * 50) | 0), w = 48 + ((hash(sd * 5.1) * 3) | 0) * 16, py = GROUND - 34 - ((hash(sd * 1.9) * 2) | 0) * 22; plats.push({ x: px, y: py, w }); for (let k = 0; k < w / 16; k++) coins.push({ x: px + 8 + k * 16, y: py - 10, got: 0 }); }
  else if (!pitR) for (let k = 0; k < 4; k++) coins.push({ x: x0 + 50 + k * 14, y: GROUND - 14 - Math.sin(k / 3 * Math.PI) * 22, got: 0 });
  if (ci > 1) { const cnt = 1 + (hash(sd * 4.7) > 0.5 ? 1 : 0) + (land >= 3 ? 1 : 0) + loopN; for (let k = 0; k < cnt; k++) { const fx = x0 + 70 + k * 56 + hash(sd + k) * 30, kind = L.foe[(hash(sd * 7 + k) * L.foe.length) | 0]; if (kind !== 'wasp' && (pitAt(fx) || pitAt(fx - 12) || pitAt(fx + 12) || thorns.some(t => Math.abs(t.x + 8 - fx) < 20))) continue; spawnFoe(kind, fx); } }
}
function spawnFoe(kind, x) { const F = FOE[kind], k = 1 + loopN * 0.6 + land * 0.15; foes.push({ kind, x, y: kind === 'wasp' ? GROUND - 60 - Math.random() * 30 : GROUND, vx: 0, vy: 0, hp: F.hp * k, max: F.hp * k, t: Math.random() * 3, face: -1, flash: 0, ground: true, ay: GROUND - 70 }); }
function wipe() { foes.length = plats.length = coins.length = shots.length = thorns.length = parts.length = pops.length = 0; made.clear(); pits.clear(); for (const k in arenas) delete arenas[k]; boss = null; }
function placeHero(x) { pl.x = x; pl.y = GROUND; pl.vx = pl.vy = 0; pl.dead = 0; pl.inv = 0; pl.atk = -1; pl.safeX = x; camX = x - VW * 0.35; for (const c of pl.cape) { c.x = c.px = x; c.y = c.py = GROUND - 20; } }
// start (or restart) a land. from = where the frog stands
function startWorld(i, opts = {}) {
  LV = null; land = i; loopN = opts.hard ? 1 : 0; wipe(); for (const k in bossDone) delete bossDone[k];
  lockL = 0; lockR = BLEN; syncGear(); hp = gear.max; placeHero(opts.from || 40);
  if (!opts.keepRun) Object.assign(run, { t: 0, coins: 0, faints: 0, kills: 0, done: false, check: 0, falls: 0 });
  banner = LANDS[i].name; bannerSub = opts.hard ? 'Hard mode' : `Land ${i + 1}`; bannerT = opts.quiet ? 0 : 2.4; endT = 0;
}
// ---------- feedback
function burst(x, y, n, cols, sp = 60, up = 40, life = 0.5, gr = 200, r = 1.2) { for (let i = 0; i < n && parts.length < 500; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * sp, vy: -Math.random() * up, life: life * (0.6 + Math.random() * 0.6), t: 0, c: cols[(Math.random() * cols.length) | 0], g: gr, r: r * (0.6 + Math.random() * 0.8), star: Math.random() < 0.2 }); }
function pop(x, y, s, c = '#ffffff', sc = 1) { pops.push({ x, y, t: 0, s: String(s), c, sc }); }
const sfx = (n, v) => { try { AUDIO.sfx(n, v); } catch (e) {} };
const shakeK = () => SV.set.shake ? 1 : 0.15;
// ---------- the demo frog that plays behind the menus
function demo() {
  keys.right = 1; keys.left = 0; keys.attack = 0; keys.jump = 0;
  const near = foes.find(f => Math.abs(f.x - pl.x) < 32 + (gear.reach || 0) && Math.abs(f.y - pl.y) < 40) || (boss && Math.abs(boss.x - pl.x) < boss.w / 2 + 24 && boss);
  if (near) { if (pl.atk < 0) press('attack'); pl.face = Math.sign(near.x - pl.x) || 1; keys.right = near.x > pl.x + 16 ? 1 : 0; keys.left = near.x < pl.x - 16 ? 1 : 0; }
  const ahead = (pitAt(pl.x + 10) && !pitAt(pl.x)) || thorns.some(t => t.x - pl.x > 4 && t.x - pl.x < 22);
  const p = plats.find(q => q.x - pl.x > 10 && q.x - pl.x < 42);
  if (pl.ground && (ahead || (p && Math.random() < 0.08) || Math.random() < 0.005 || shots.some(s => s.enemy && Math.abs(s.x - pl.x) < 40))) press('jump');
  if (!pl.ground && pl.vy < 0) keys.jump = 1;
  if (pl.x > BLEN - 470 || (LV && pl.x > LV.len * 16 - 40)) startWorld(land, { quiet: true });
}
// ---------- damage
function hurtFoe(f, dmg, dir, crit) {
  f.hp -= dmg; f.flash = 0.12; f.vx += dir * (f.boss ? 20 : 90); if (!f.boss && f.kind !== 'wasp') f.vy = -80;
  pop(f.x, f.y - (f.boss ? f.h + 6 : 26), crit ? dmg + '!' : dmg, crit ? '#ffd23d' : '#ffffff', crit ? 1.5 : 1);
  burst(f.x, f.y - 10, crit ? 14 : 8, f.boss ? ['#ff5a5a', '#ffd23d', '#ffffff'] : ['#ffffff', '#fff27a', '#bff4ff'], 120, 70, 0.5);
  shake = Math.max(shake, (crit ? 0.18 : 0.1) * shakeK()); sfx(crit ? 'crit' : 'hit', 0.45); pl.combo++; pl.comboT = 1.6; if (gear.burn) f.burn = 2;
}
function hit(dmg) {
  if (pl.inv > 0 || pl.dead > 0 || !live) return;
  const d = Math.max(1, Math.round(dmg - (gear.def || 0) / 5)); pl.inv = 1; shake = 0.25 * shakeK(); hp = Math.max(0, hp - d);
  burst(pl.x, pl.y - 14, 10, ['#ff5a5a', '#ffd23d', '#ffffff'], 90, 60, 0.5); pop(pl.x, pl.y - 36, '-' + d, '#ff6b81', 1.2); sfx('hurt', 0.55); pl.vx = -pl.face * 90; pl.vy = Math.min(pl.vy, -120);
  if (hp <= 0) faint();
}
function faint() { pl.dead = 2.2; run.faints++; banner = 'Oof!'; bannerSub = 'Back to the last flag'; bannerT = 2.2; sfx('faint', 0.6); }
function killFoe(f) {
  burst(f.x, f.y - 8, 16, f.kind === 'beetle' ? [LANDS[land].tint.beetle, '#ffffff'] : f.kind === 'wasp' ? ['#ffd23d', '#2b1d3a', '#ffffff'] : [LANDS[land].tint.shroom, '#fff1d6'], 140, 90, 0.7, 200, 1.6);
  sfx('pop', 0.5); run.kills++; const n = 1 + (Math.random() * (gear.luck || 3) / 6 | 0);
  for (let i = 0; i < n; i++) coins.push({ x: f.x + (Math.random() - 0.5) * 14, y: f.y - 14, got: 0, vy: -120 - Math.random() * 60, vx: (Math.random() - 0.5) * 80, loose: true });
}
function attackHit() {
  const reach = 16 + (gear.reach || 0), base = Math.max(1, Math.round((gear.atk || 10) / 4)), crit = Math.random() * 100 < (gear.crit || 5), dmg = crit ? base * 2 : base, cx = pl.x + pl.face * (10 + reach / 2);
  if (gear.proj) { shots.push({ x: pl.x + pl.face * 12, y: pl.y - 16, vx: pl.face * (gear.proj === 'pebble' ? 300 : 150), vy: gear.proj === 'bubble' ? -8 : 0, t: 0, kind: gear.proj, dmg, crit, pierce: gear.proj === 'bubble' ? 1 : 0 }); sfx(gear.proj === 'pebble' ? 'sling' : 'bubble', 0.45); return; }
  for (const f of foes) if (Math.abs(f.x - cx) < reach / 2 + FOE[f.kind].w / 2 + 4 && Math.abs((f.y - FOE[f.kind].h / 2) - (pl.y - 14)) < 26) hurtFoe(f, dmg, pl.face, crit);
  if (boss && Math.abs(boss.x - cx) < reach / 2 + boss.w / 2 && Math.abs(boss.y - boss.h / 2 - (pl.y - 14)) < boss.h / 2 + 18) hurtFoe(boss, dmg, pl.face, crit);
  if (gear.wave && crit) shots.push({ x: pl.x + pl.face * 14, y: pl.y - 14, vx: pl.face * 220, vy: 0, t: 0, kind: 'wave', dmg: base, pierce: 9 });
}
// ---------- bosses
function startBoss(a) {
  const name = LANDS[land].boss, D = BOSSES[name], k = 1 + loopN * 0.7;
  boss = { name, D, boss: true, x: a.x1 - 70, y: GROUND - (D.kind === 'flyer' ? 70 : 0), vx: 0, vy: 0, hp: D.hp * k, max: D.hp * k, t: 0, st: 'intro', face: -1, flash: 0, w: D.w, h: D.h, a };
  lockL = a.x0; lockR = a.x1; banner = LANDS[land].bossName; bannerSub = { Snapjaw: 'Jump when it lands!', Rhino: 'Jump over its charge!', Gumdrop: 'Dodge the gumballs!', Moth: 'Hit it when it swoops down!', 'Storm Knight': 'Jump the charge, then strike!' }[name] || 'Boss fight!'; bannerT = 2.6; sfx('boss', 0.5); AUDIO.music(land, true);
}
function bossUpdate(dt) {
  const b = boss, D = b.D; b.t += dt; b.flash -= dt; b.face = pl.x < b.x ? -1 : 1;
  if (b.burn > 0) { b.burn -= dt; if (Math.random() < dt * 4) { b.hp -= 1; burst(b.x, b.y - 20, 3, ['#ff8a3d', '#ffd23d'], 30, 30, 0.4); } }
  if (b.st === 'intro') { if (b.t > 1.2) { b.st = 'fight'; b.t = 0; } return; }
  if (D.kind === 'jumper') { if (b.y >= GROUND && b.t > 1.1) { b.vy = -330; b.vx = (pl.x - b.x) * 1.1; b.t = 0; sfx('boing', 0.4); if (D.throws) shots.push({ x: b.x, y: b.y - b.h * 0.8, vx: b.face * 140, vy: -160, t: 0, kind: D.throws, enemy: true, dmg: 14, c: (Math.random() * 4) | 0 }); }
    b.vy += 900 * dt; b.y += b.vy * dt; b.x += b.vx * dt;
    if (b.y >= GROUND) { if (b.vy > 200) { shake = 0.35 * shakeK(); sfx('thud', 0.6); burst(b.x, GROUND, 20, ['#ffffff', LANDS[land].top[0]], 160, 40, 0.5, 0, 1.6); if (D.minion && foes.length < 6) spawnFoe(D.minion, b.x + (Math.random() - 0.5) * 60); if (pl.ground && Math.abs(pl.x - b.x) < 70) hit(10); } b.y = GROUND; b.vy = 0; b.vx *= 0.8; } }
  if (D.kind === 'charger') { if (b.st === 'fight' && b.t > 1.3) { b.st = 'wind'; b.t = 0; }
    if (b.st === 'wind') { b.x -= b.face * 8 * dt; if (b.t > 0.5) { b.st = 'charge'; b.t = 0; b.vx = b.face * 210; sfx('swing', 0.5); } }
    if (b.st === 'charge') { b.x += b.vx * dt; if (Math.random() < 0.5) burst(b.x - b.face * b.w / 3, GROUND, 1, ['#ffffff', LANDS[land].top[0]], 30, 20, 0.4); if (b.t > 0.9 || b.x < lockL + 30 || b.x > lockR - 30) { b.st = 'fight'; b.t = 0; b.x = clamp(b.x, lockL + 30, lockR - 30); shake = 0.3 * shakeK(); sfx('thud', 0.6); if (D.throws) for (let k = -1; k <= 1; k++) shots.push({ x: b.x, y: b.y - b.h * 0.7, vx: -b.face * (90 + k * 40), vy: -200 - k * 50, t: 0, kind: D.throws, enemy: true, dmg: 14 }); } } }
  if (D.kind === 'flyer') { b.x = lerp(lockL, lockR, 0.5) + Math.sin(b.t * 0.7) * (lockR - lockL) * 0.38; b.y = GROUND - 80 + Math.sin(b.t * 2.1) * 25;
    if (Math.floor(b.t * 1.2) !== Math.floor((b.t - dt) * 1.2)) { shots.push({ x: b.x, y: b.y - b.h / 2, vx: (pl.x - b.x) * 0.9, vy: -40, t: 0, kind: D.throws, enemy: true, dmg: 12 }); sfx('zap', 0.3); }
    if (b.t % 4.5 > 2.9) { b.y = lerp(b.y, pl.y - 6, 0.6); if (Math.floor(b.t * 4) % 2) burst(b.x, b.y - b.h / 2, 1, ['#bff4ff', '#ffffff'], 30, 20, 0.4, 0); } }
  if (Math.abs(pl.x - b.x) < b.w / 2 + 4 && pl.y > b.y - b.h && pl.y - 26 < b.y) hit(18);
  if (b.hp <= 0) {
    bossDone[0] = true; banner = 'Boss beaten!'; bannerSub = LANDS[land].bossName; bannerT = 2.6; shake = 0.5 * shakeK(); sfx('win', 0.6); SV.stats.bosses++;
    for (let i = 0; i < 40; i++) burst(b.x, b.y - b.h / 2, 3, ['#ffd23d', '#ffffff', '#ff5ea8', '#7ee05a'], 260, 200, 1.2);
    for (let i = 0; i < 18; i++) coins.push({ x: b.x + (Math.random() - 0.5) * 40, y: b.y - 40, got: 0, vy: -220 - Math.random() * 120, vx: (Math.random() - 0.5) * 220, loose: true, magnet: true });
    boss = null; lockL = 0; lockR = LV ? LV.len * 16 : BLEN; endT = LV ? 0 : 3.2;
  }
}
// ---------- poses (the Showcase skeleton angles, re-used for the frog)
const ANIMS = { idle: { n: 4, fps: 5 }, run: { n: 8, fps: 13 }, jump: { n: 3, fps: 0 }, attack: { n: 6, fps: 18 }, land: { n: 1, fps: 0 } };
function pose(anim, f) {
  const p = { hy: 0, lean: 0.05, legF: [0.1, 0.1], legB: [-0.1, -0.1], armF: [0.25, 0.6], armB: [-0.15, 0.2], sword: 1.9, smear: 0 };
  if (anim === 'idle') { const b = [0, 0, 1, 1][f]; p.hy = b * 0.6; p.armF = [0.2, 0.5 - b * 0.08]; p.armB = [-0.2 + b * 0.05, 0.1]; p.sword = 0.75 - b * 0.05; }
  if (anim === 'run') { const ph = f / 8 * Math.PI * 2, s = Math.sin(ph); p.lean = 0.24; p.hy = -Math.abs(Math.cos(ph)) * 1.2 + 0.6;
    const leg = q => { const th = 0.85 * Math.sin(q); return [th, th - (0.25 + 1.3 * Math.max(0, -Math.cos(q + 0.4)))]; };
    p.legF = leg(ph); p.legB = leg(ph + Math.PI); p.armF = [-0.7 * s, -0.7 * s + 1.3]; p.armB = [0.7 * s, 0.7 * s + 1.3]; p.sword = -0.7 * s + 2.7; }
  if (anim === 'jump') { if (f === 0) { p.legF = [1.3, 0.2]; p.legB = [-0.2, -1.1]; p.armF = [2.4, 2.8]; p.armB = [-0.6, -0.2]; p.sword = 3.3; p.lean = 0.12; }
    if (f === 1) { p.legF = [1.1, -0.2]; p.legB = [0.6, -0.6]; p.armF = [1.7, 2.3]; p.armB = [-1.2, -0.7]; p.sword = 2.6; p.lean = 0.1; p.hy = -1; }
    if (f === 2) { p.legF = [0.35, 0.05]; p.legB = [-0.35, -0.4]; p.armF = [2.0, 2.6]; p.armB = [-2.0, -1.6]; p.sword = 2.9; p.lean = -0.05; } }
  if (anim === 'land') { p.hy = 2; p.legF = [0.7, -0.3]; p.legB = [0.3, -0.7]; p.lean = 0.3; p.armF = [0.8, 1.3]; p.armB = [-0.6, -0.2]; p.sword = 2.0; }
  if (anim === 'attack') { const A = [
      { lean: -0.12, armF: [-2.5, -2.9], sword: -2.6, legF: [0.3, 0.1], legB: [-0.3, -0.4] },
      { lean: -0.05, armF: [3.1, 3.3], sword: 3.0, legF: [0.4, 0.2], legB: [-0.4, -0.5] },
      { lean: 0.34, armF: [1.75, 1.6], sword: 1.55, smear: 1, legF: [0.75, 0.25], legB: [-0.55, -0.75], hy: 1 },
      { lean: 0.38, armF: [1.1, 0.9], sword: 0.75, smear: 2, legF: [0.75, 0.25], legB: [-0.55, -0.75], hy: 1 },
      { lean: 0.3, armF: [0.6, 0.5], sword: 0.45, legF: [0.6, 0.2], legB: [-0.45, -0.6], hy: 1 },
      { lean: 0.15, armF: [0.35, 0.6], sword: 1.2, legF: [0.3, 0.1], legB: [-0.3, -0.3] }][f];
    Object.assign(p, A); p.armB = [-0.6, -0.3]; }
  return p;
}
function frameIndex() { const A = ANIMS[pl.anim]; if (pl.anim === 'jump') return pl.vy < -60 ? 0 : pl.vy < 60 ? 1 : 2; if (pl.anim === 'attack') return Math.min(A.n - 1, Math.floor(pl.atk * A.fps)); return Math.floor(pl.at * A.fps) % A.n; }

// ---------- one 1/60 s step
let padPrev = {};
function pollPad() {
  const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(q => q); if (!gp) return;
  const ax = gp.axes[0] || 0, b = i => gp.buttons[i] && gp.buttons[i].pressed;
  const st = { left: ax < -0.4 || b(14), right: ax > 0.4 || b(15), jump: b(0), attack: b(2) || b(1), potion: b(3), start: b(9) };
  for (const k in st) { if (k === 'start') { if (st.start && !padPrev.start) UI.padStart(); continue; } if (mode !== 'play') continue; if (st[k] && !padPrev[k]) press(k); if (!st[k] && padPrev[k]) rel(k); }
  padPrev = st;
}
function update(dt) {
  time += dt; pollPad();
  const demoMode = !live && mode !== 'result';
  if (demoMode) demo();
  if (live && !run.done) run.t += dt;
  for (let c = Math.floor((pl.x - 300) / 256); c <= Math.floor((pl.x + 600) / 256); c++) chunk(c);
  // fainted: wait, then start again from the last flag
  if (pl.dead > 0) { pl.dead -= dt; if (pl.dead <= 0) { if (LV) { LVL.restart(); return; } const from = run.check || 40; startWorld(land, { from, keepRun: true, hard: loopN > 0, quiet: true }); return; } }
  if (pressed.potion && live && pl.dead <= 0) { if (SV.juice > 0 && hp < gear.max) { SV.juice--; const h = Math.min(JUICE_HEAL, gear.max - hp); hp += h; pop(pl.x, pl.y - 36, '+' + Math.round(h), '#7ee05a', 1.2); burst(pl.x, pl.y - 14, 14, ['#7ee05a', '#ffffff', '#ff5ea8'], 40, 60, 0.7, -40); sfx('slurp', 0.55); save(); } else { pop(pl.x, pl.y - 36, SV.juice ? 'Full!' : 'No juice', '#ffd23d'); sfx('nope', 0.4); } }
  const dir = pl.dead > 0 ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0), maxV = 70 + (gear.spd || 10) * 2.2, acc = pl.ground ? 900 : 520;
  if (dir && !(pl.atk >= 0 && pl.ground)) { pl.vx += dir * acc * dt; pl.face = dir; } else pl.vx *= Math.pow(pl.ground ? 0.0005 : 0.2, dt);
  pl.vx = clamp(pl.vx, -maxV, maxV);
  pl.coyote = pl.ground ? 0.1 : pl.coyote - dt; if (pressed.jump) pl.buf = 0.12; else pl.buf -= dt; if (pl.ground) pl.jumps = 0;
  if (pl.buf > 0 && pl.dead <= 0 && (pl.coyote > 0 || (gear.dbl && pl.jumps < 1))) { if (pl.coyote <= 0) { pl.jumps++; burst(pl.x, pl.y - 4, 10, ['#ffffff', '#bff4ff'], 60, 10, 0.4, 0); sfx('boing2', 0.4); } else sfx('jump', 0.4); pl.vy = gear.dbl ? -270 : -250; pl.ground = false; pl.coyote = 0; pl.buf = 0; burst(pl.x, pl.y, 6, ['#ffffff', LANDS[land].top[0]], 50, 20, 0.35, 0); }
  if (!keys.jump && pl.vy < -90) pl.vy = -90;
  pl.vy = Math.min(pl.vy + (pl.vy < 0 ? 760 : 1050) * dt, 330);
  const oy = pl.y; pl.x += pl.vx * dt; pl.y += pl.vy * dt; pl.x = clamp(pl.x, lockL + 8, lockR - 8);
  const was = pl.ground; pl.ground = false;
  if (pl.y >= GROUND && !pitAt(pl.x) && oy <= GROUND + 2) { pl.y = GROUND; pl.vy = 0; pl.ground = true; if (!pitAt(pl.x - 20) && !pitAt(pl.x + 20)) pl.safeX = pl.x; }
  if (LV) LVL.step(dt);
  for (const p of plats) if (pl.vy >= 0 && oy <= p.y + 0.5 && pl.y >= p.y && pl.x > p.x - 3 && pl.x < p.x + p.w + 3) { pl.y = p.y; pl.vy = 0; pl.ground = true; }
  if (pl.ground && !was) { pl.land = 0.1; burst(pl.x, pl.y, 8, ['#ffffff', LANDS[land].top[0]], 70, 18, 0.4, 0); sfx('land', 0.3); }
  pl.inv -= dt;
  // fell into a pit
  if (pl.y > VH + 30 && pl.dead <= 0) { if (!live) { placeHero(pl.safeX); } else if (LV) { pl.dead = 1; banner = 'Splash!'; bannerSub = ''; bannerT = 1; sfx('splash', 0.5); } else { sfx('splash', 0.5); run.falls++; hp = Math.max(0, hp - 20); pop(pl.safeX, GROUND - 40, '-20', '#ff6b81', 1.2); if (hp <= 0) { placeHero(pl.safeX); faint(); } else { placeHero(pl.safeX); pl.inv = 1.2; } } }
  // thorns
  for (const t of thorns) if (Math.abs(pl.x - (t.x + 8)) < 8 && pl.y > t.y - 6 && pl.y <= t.y + 1) { hit(14); if (pl.inv > 0.9) pl.vy = -220; }
  // the checkpoint flag
  if (!LV && live && run.check < CHECK && pl.x > CHECK) { run.check = CHECK; banner = 'Checkpoint!'; bannerSub = ''; bannerT = 1.4; sfx('check', 0.5); burst(CHECK, GROUND - 40, 20, ['#7ee05a', '#ffffff', '#ffd23d'], 120, 100, 0.8); }
  // attack
  if (pressed.attack && pl.atk < 0 && pl.dead <= 0) { pl.atk = 0; sfx('swing', 0.4); }
  if (pl.atk >= 0) { const f0 = Math.floor(pl.atk * ANIMS.attack.fps); pl.atk += dt * (gear.slow ? 0.8 : 1); const f1 = Math.floor(pl.atk * ANIMS.attack.fps); if (f0 < 2 && f1 >= 2) attackHit(); if (f1 >= ANIMS.attack.n) pl.atk = -1; }
  pl.comboT -= dt; if (pl.comboT <= 0) pl.combo = 0;
  // foes
  for (let i = foes.length - 1; i >= 0; i--) { const f = foes[i], F = FOE[f.kind]; f.t += dt; f.flash -= dt; if (Math.abs(f.x - pl.x) > 520) { if (f.x < pl.x - 520) foes.splice(i, 1); continue; } f.face = pl.x < f.x ? -1 : 1;
    if (f.burn > 0) { f.burn -= dt; if (Math.random() < dt * 3) { f.hp -= 1; burst(f.x, f.y - 6, 2, ['#ff8a3d', '#ffd23d'], 20, 20, 0.3); } }
    if (f.kind === 'shroom') { if (f.ground && f.t > 1.1) { f.t = 0; f.vy = -170; f.vx = f.face * 55; f.ground = false; } f.vy += 700 * dt; }
    if (f.kind === 'wasp') { f.ay += ((pl.y - 34) - f.ay) * dt * 0.5; f.vx += (f.face * 50 - f.vx) * dt * 2; f.y = f.ay + Math.sin(f.t * 4) * 12; f.vy = 0; if (Math.abs(f.x - pl.x) < 40) f.y += Math.sin(f.t * 2) * 18; }
    if (f.kind === 'beetle') { f.vx += (f.face * 32 - f.vx) * dt * 3; f.vy += 900 * dt; }
    f.x += f.vx * dt; if (f.kind !== 'wasp') { const fo = f.y; f.y += f.vy * dt; f.ground = false; if (f.y > VH + 60) { foes.splice(i, 1); continue; } if (f.y >= GROUND && fo <= GROUND + 2 && !pitAt(f.x)) { f.y = GROUND; f.vy = 0; f.ground = true; f.vx *= f.kind === 'shroom' ? 0.2 : 1; } }
    f.x = clamp(f.x, lockL + 8, lockR - 8);
    if (Math.abs(f.x - pl.x) < F.w / 2 + 4 && pl.y > f.y - F.h - 2 && pl.y - 26 < f.y) hit(F.dmg * (1 + loopN * 0.3));
    if (f.hp <= 0) { killFoe(f); foes.splice(i, 1); } }
  // boss arena
  if (!boss) for (const k in arenas) { const a = arenas[k]; if (!bossDone[k] && pl.x > a.x0 + 40 && pl.x < a.x1) { startBoss(a); break; } }
  if (boss) bossUpdate(dt);
  // projectiles
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt; if (s.enemy && s.kind !== 'shard') s.vy += 420 * dt; if (s.kind === 'pebble') s.vy += 60 * dt; s.x += s.vx * dt; s.y += s.vy * dt; let dead = s.t > 2.5 || s.y > GROUND + 2;
    if (s.enemy) { if (Math.abs(s.x - pl.x) < 9 && Math.abs(s.y - (pl.y - 14)) < 16) { hit(s.dmg); dead = true; } }
    else { for (const f of [...foes, ...(boss ? [boss] : [])]) { const w = f.boss ? f.w / 2 : FOE[f.kind].w / 2 + 2, h = f.boss ? f.h : FOE[f.kind].h + 4; if (!s.hitSet) s.hitSet = new Set(); if (!s.hitSet.has(f) && Math.abs(s.x - f.x) < w + 3 && s.y > f.y - h - 4 && s.y < f.y + 4) { s.hitSet.add(f); hurtFoe(f, s.dmg, Math.sign(s.vx), s.crit); if (--s.pierce < 0) { dead = true; break; } } } }
    if (s.kind === 'orb' && Math.random() < 0.5) burst(s.x, s.y, 1, ['#fffbc2', '#ffd23d'], 10, 10, 0.3, 0);
    if (dead) { if (s.y > GROUND) burst(s.x, GROUND, 6, ['#ffffff', '#bff4ff'], 60, 40, 0.4); shots.splice(i, 1); } }
  // coins
  for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i];
    if (c.loose) { if (c.magnet && endT > 0 && endT < 2.6) { c.x += (pl.x - c.x) * Math.min(1, dt * 6); c.y += (pl.y - 12 - c.y) * Math.min(1, dt * 6); } else { c.vy += 600 * dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > GROUND - 4 && !pitAt(c.x)) { c.y = GROUND - 4; c.vy *= -0.4; c.vx *= 0.7; } if (c.y > VH + 20) { coins.splice(i, 1); continue; } } }
    if (c.got > 0) { c.got -= dt; continue; }
    if (Math.abs(c.x - pl.x) < 10 && Math.abs(c.y - (pl.y - 12)) < 16) { c.got = 99; burst(c.x, c.y, 8, ['#fff27a', '#ffffff', '#ffd23d'], 60, 50, 0.45, 60); pop(c.x, c.y - 6, '+5', '#ffd23d', 0.8); sfx('coin', 0.3);
      if (live) { if (LV) LV.got++; else { SV.gold += 5; run.coins += 5; SV.stats.coins += 5; } } if (c.loose) coins.splice(i, 1); } }
  pl.land -= dt;
  const anim = pl.atk >= 0 ? 'attack' : !pl.ground ? 'jump' : pl.land > 0 ? 'land' : Math.abs(pl.vx) > 12 ? 'run' : 'idle';
  if (anim !== pl.anim) { pl.anim = anim; pl.at = 0; } else pl.at += dt;
  if (anim === 'run' && Math.random() < 0.08) burst(pl.x - pl.face * 3, pl.y, 1, ['#ffffff', LANDS[land].top[0]], 20, 12, 0.35, -10);
  // the cape follows the neck like a rope
  const nk = pl.neck || [pl.x, pl.y - 19], sc = pl.cape; sc[0].x = nk[0]; sc[0].y = nk[1];
  for (let i = 1; i < sc.length; i++) { const s = sc[i], vx = (s.x - s.px) * 0.9, vy = (s.y - s.py) * 0.9; s.px = s.x; s.py = s.y; s.x += vx - pl.face * 16 * dt * dt * 60 * (0.5 + 0.5 * Math.sin(time * 3 + i)); s.y += vy + 260 * dt * dt; }
  for (let it = 0; it < 4; it++) for (let i = 1; i < sc.length; i++) { const a = sc[i - 1], b = sc[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - 2.1) / d; if (i > 1) { a.x += dx * k * 0.5; a.y += dy * k * 0.5; b.x -= dx * k * 0.5; b.y -= dy * k * 0.5; } else { b.x -= dx * k; b.y -= dy * k; } }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > GROUND && q.g > 0 && !pitAt(q.x)) { q.y = GROUND; q.vy *= -0.3; q.vx *= 0.6; } if (q.t > q.life) parts.splice(i, 1); }
  for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.9) pops.splice(i, 1); }
  const tc = boss ? clamp((pl.x + boss.x) / 2 - VW / 2, lockL - 10, Math.max(lockL - 10, lockR - VW + 10)) : pl.x + pl.face * 30 - VW * 0.45;
  camX += (clamp(tc, -20, (LV ? LV.len * 16 : BLEN) - VW + 20) - camX) * Math.min(1, dt * 4); shake = Math.max(0, shake - dt); bannerT -= dt;
  if (LANDS[land].storm && Math.random() < dt * 0.12) { bolt = 1; sfx('thunder', 0.35); } bolt = Math.max(0, bolt - dt * 3);
  if (endT > 0) { endT -= dt; if (endT <= 0 && live) UI.landClear(); }
  for (const k in pressed) delete pressed[k];
}
