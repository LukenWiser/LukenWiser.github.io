// =====================================================================
// AUDIO: every sound and the music are made with code (Web Audio)
// =====================================================================
const AUDIO = (() => {
  let ac = null, master, sfxBus, musBus, noiseBuf = null;
  function init() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.connect(ac.destination); sfxBus = ac.createGain(); sfxBus.connect(master); musBus = ac.createGain(); musBus.connect(master); vol();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  function vol() { if (!ac) return; sfxBus.gain.value = SV.set.sfx; musBus.gain.value = SV.set.music * 0.5; }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(type, f0, f1, t, d, v, out = sfxBus) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02); }
  function noise(t, d, v, type = 'bandpass', f = 1200, f1 = f, q = 1, out = sfxBus) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, t); if (f1 !== f) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + d + 0.02); }
  const FX = {
    jump: (t, v) => tone('square', 220, 560, t, 0.14, v * 0.12),
    boing2: (t, v) => { tone('sine', 300, 900, t, 0.18, v * 0.3); tone('triangle', 600, 1400, t + 0.03, 0.12, v * 0.12); },
    boing: (t, v) => { tone('sine', 120, 380, t, 0.3, v * 0.5); },
    land: (t, v) => noise(t, 0.06, v * 0.5, 'lowpass', 600),
    coin: (t, v) => { tone('square', 1175, 1175, t, 0.06, v * 0.12); tone('square', 1568, 1568, t + 0.06, 0.2, v * 0.12); },
    swing: (t, v) => noise(t, 0.16, v * 0.45, 'bandpass', 700, 3400, 2),
    hit: (t, v) => { tone('square', 260, 70, t, 0.1, v * 0.25); noise(t, 0.08, v * 0.4, 'bandpass', 1500); },
    crit: (t, v) => { FX.hit(t, v); tone('triangle', 1760, 2640, t + 0.03, 0.2, v * 0.16); },
    pop: (t, v) => { tone('sine', 500, 1400, t, 0.09, v * 0.35); noise(t, 0.05, v * 0.3, 'highpass', 3000); },
    hurt: (t, v) => { tone('sawtooth', 330, 150, t, 0.2, v * 0.16); tone('square', 160, 90, t + 0.08, 0.16, v * 0.12); },
    faint: (t, v) => [523, 466, 392, 311].forEach((f, i) => tone('triangle', f, f * 0.97, t + i * 0.14, 0.2, v * 0.22)),
    slurp: (t, v) => { for (let i = 0; i < 4; i++) tone('sine', 300 + i * 120, 500 + i * 160, t + i * 0.07, 0.08, v * 0.25); },
    nope: (t, v) => { tone('square', 220, 220, t, 0.08, v * 0.1); tone('square', 165, 165, t + 0.09, 0.12, v * 0.1); },
    splash: (t, v) => { noise(t, 0.5, v * 0.6, 'lowpass', 2600, 300); tone('sine', 400, 120, t, 0.25, v * 0.2); },
    check: (t, v) => [659, 784, 1047].forEach((f, i) => tone('triangle', f, f, t + i * 0.08, 0.22, v * 0.22)),
    win: (t, v) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, t + i * 0.09, i === 4 ? 0.6 : 0.14, v * 0.25)),
    boss: (t, v) => { for (let i = 0; i < 3; i++) tone('sawtooth', 110, 104, t + i * 0.22, 0.18, v * 0.18); },
    thud: (t, v) => { tone('sine', 150, 40, t, 0.25, v * 0.8); noise(t, 0.12, v * 0.5, 'lowpass', 900); },
    zap: (t, v) => tone('sawtooth', 1400, 300, t, 0.18, v * 0.12),
    sling: (t, v) => { noise(t, 0.12, v * 0.4, 'bandpass', 2400, 600, 3); tone('square', 700, 300, t + 0.1, 0.05, v * 0.08); },
    bubble: (t, v) => { tone('sine', 400, 1200, t, 0.12, v * 0.3); tone('sine', 700, 1800, t + 0.06, 0.1, v * 0.2); },
    thunder: (t, v) => noise(t, 1.4, v * 0.7, 'lowpass', 400, 60),
    click: (t, v) => tone('triangle', 900, 1200, t, 0.05, v * 0.2),
    buy: (t, v) => { FX.coin(t, v); [784, 988, 1175].forEach((f, i) => tone('triangle', f, f, t + 0.1 + i * 0.06, 0.15, v * 0.2)); },
    croak: (t, v) => { tone('sawtooth', 180, 120, t, 0.12, v * 0.2); tone('sawtooth', 200, 130, t + 0.14, 0.16, v * 0.2); },
  };
  let mute = false;
  function sfx(n, v = 0.5) { if (!ac || mute || !FX[n] || ac.state !== 'running') return; try { FX[n](ac.currentTime + 0.005, v); } catch (e) {} }
  // ---------- music: a bouncy loop per land (bass, chords and a seeded tune)
  const SONGS = [
    { bpm: 118, key: 60, prog: [0, 5, 7, 5], mode: [0, 2, 4, 7, 9], lead: 'triangle' },
    { bpm: 96, key: 57, prog: [0, 3, 5, 7], mode: [0, 3, 5, 7, 10], lead: 'sine' },
    { bpm: 132, key: 62, prog: [0, 9, 5, 7], mode: [0, 2, 4, 7, 9], lead: 'square' },
    { bpm: 90, key: 55, prog: [0, 8, 3, 7], mode: [0, 3, 5, 7, 10], lead: 'sine' },
    { bpm: 140, key: 52, prog: [0, 0, 8, 7], mode: [0, 3, 5, 7, 8], lead: 'sawtooth' },
  ];
  let song = -1, bossMode = false, nextT = 0, step = 0, timer = null;
  function schedule() { if (!ac || song < 0) return; const S2 = SONGS[song], spb = 60 / S2.bpm / 2 / (bossMode ? 0.85 : 1);
    while (nextT < ac.currentTime + 0.15) { const bar = Math.floor(step / 8) % 4, st = step % 8, root = S2.key + S2.prog[bar] - 24, t = nextT;
      if (st % 2 === 0) tone('triangle', mtof(root), mtof(root), t, spb * 1.6, 0.3, musBus);
      if (st === 0 || st === 4) [0, 4, 7].forEach(iv => tone('square', mtof(root + 24 + iv - (S2.mode[1] === 3 && iv === 4 ? 1 : 0)), mtof(root + 24 + iv), t, spb * 3, 0.025, musBus));
      if (bossMode && st % 2 === 1) noise(t, 0.05, 0.12, 'highpass', 6000, 6000, 1, musBus);
      if (st % 4 === 0) noise(t, 0.08, 0.2, 'lowpass', 180, 180, 1, musBus);
      const r = hash(song * 50 + bar * 8 + st + Math.floor(step / 32) % 2 * 3);
      if (r > 0.35) { const deg = S2.mode[(r * 17 | 0) % S2.mode.length] + (r > 0.85 ? 12 : 0); tone(S2.lead, mtof(S2.key + 12 + deg + S2.prog[bar] % 12 * 0), mtof(S2.key + 12 + deg), t, spb * (r > 0.7 ? 1.8 : 0.9), S2.lead === 'square' || S2.lead === 'sawtooth' ? 0.035 : 0.08, musBus); }
      nextT += spb; step++; } }
  function music(i, boss = false) { if (!ac) return; if (i === song && boss === bossMode) return; song = i; bossMode = boss; step = 0; nextT = ac.currentTime + 0.1; if (!timer) timer = setInterval(schedule, 60); }
  function stopMusic() { song = -1; }
  addEventListener('pointerdown', init, true); addEventListener('keydown', init, true);
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });
  return { sfx, music, stopMusic, vol, init, get ready() { return !!ac; } };
})();
