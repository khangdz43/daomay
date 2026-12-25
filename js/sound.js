// Âm thanh tạo bằng WebAudio, không cần file. Chỉ khởi động sau lần chạm đầu tiên.
DM.sound = (() => {
  let ac, out, band, noiseBuf, timer, beat = 0, mood = 'dao', resting = false;
  const muted = () => DM.save.data.mute;

  function unlock() {
    if (muted() || resting) return;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      out = ac.createDynamicsCompressor();
      out.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  }

  const ready = () => ac && ac.state === 'running' && !muted();

  function tone(freq, dur, { type = 'sine', gain = 0.1, to = freq, at = 0 } = {}) {
    if (!ready()) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, { gain = 0.1, freq = 1200, at = 0 } = {}) {
    if (!ready()) return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    f.type = 'bandpass';
    f.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t);
    s.stop(t + dur);
  }

  const chord = (notes, gap, opt) => notes.forEach((n, i) => tone(n, 0.35, { type: 'triangle', gain: 0.1, ...opt, at: i * gap }));

  const FX = {
    tap: () => tone(620, 0.06, { type: 'triangle', gain: 0.06 }),
    auto: () => { noise(0.05, { gain: 0.08, freq: 900 }); tone(190, 0.07, { type: 'triangle', gain: 0.08, to: 110 }); },
    crit: () => { noise(0.09, { gain: 0.16, freq: 2200 }); tone(880, 0.12, { type: 'square', gain: 0.04, to: 440 }); },
    windupG: () => tone(330, 0.12, { type: 'triangle', gain: 0.07 }),
    windupD: () => tone(210, 0.2, { type: 'sawtooth', gain: 0.05, to: 330 }),
    good: () => { noise(0.08, { gain: 0.14, freq: 1500 }); tone(420, 0.1, { type: 'square', gain: 0.03 }); },
    // Cao dần theo combo để chuỗi dài nghe càng đã.
    perfect: (combo = 1) => { const f = 660 * Math.pow(2, Math.min(combo, 14) / 14); tone(f, 0.3, { type: 'triangle', gain: 0.16 }); tone(f * 1.5, 0.35, { gain: 0.09, at: 0.03 }); noise(0.05, { gain: 0.14, freq: 4000 }); },
    whiff: () => noise(0.1, { gain: 0.05, freq: 500 }),
    hurt: () => { tone(150, 0.2, { type: 'sawtooth', gain: 0.12, to: 60 }); noise(0.12, { gain: 0.18, freq: 400 }); },
    break: () => { noise(0.35, { gain: 0.3, freq: 1800 }); chord([523, 784, 1047, 1568], 0.05); },
    ready: () => chord([784, 1047], 0.08),
    ult: () => { tone(110, 0.7, { type: 'sawtooth', gain: 0.09, to: 660 }); noise(0.6, { gain: 0.08, freq: 700 }); },
    boom: () => { tone(120, 0.5, { gain: 0.3, to: 32 }); noise(0.4, { gain: 0.3, freq: 500 }); },
    heal: () => chord([523, 659, 784], 0.06, { gain: 0.06 }),
    boon: () => chord([523, 659, 784, 1047], 0.07),
    fusion: () => chord([392, 523, 659, 784, 1047, 1319], 0.08, { gain: 0.13 }),
    win: () => chord([523, 659, 784, 1047, 784, 1047], 0.1),
    lose: () => chord([392, 330, 262, 196], 0.17),
    phase: () => { tone(70, 0.9, { type: 'sawtooth', gain: 0.18, to: 45 }); noise(0.7, { gain: 0.2, freq: 300 }); }
  };

  // Nhạc nền: bản cổ điển trong sound-themes.js, mỗi bè đàn bằng một nhạc cụ tổng hợp.
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const TIMBRE = { // [dạng sóng, bội số tần số, độ to], độ ngân, thời gian lên tiếng, lọc
    piano: { w: [['triangle', 1, 1], ['sine', 2, 0.4], ['sine', 3, 0.12]], ring: 0.7, rise: 0.006 },
    harp: { w: [['triangle', 1, 1], ['sine', 2, 0.25]], ring: 0.9, rise: 0.004 },
    box: { w: [['sine', 1, 1], ['sine', 4, 0.22], ['sine', 2, 0.3]], ring: 1.1, rise: 0.003 },
    strings: { w: [['sawtooth', 1, 0.7], ['sawtooth', 1.004, 0.6]], ring: 0.12, rise: 0.045, hold: true, cut: 1700 },
    brass: { w: [['sawtooth', 1, 0.8], ['square', 1, 0.25]], ring: 0.08, rise: 0.02, hold: true, cut: 2300 }
  };
  function room() { // vang nhẹ như trong phòng hòa nhạc
    band = ac.createGain();
    const wet = ac.createGain(), conv = ac.createConvolver(), n = Math.floor(ac.sampleRate * 1.5), buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    conv.buffer = buf; wet.gain.value = 0.22;
    band.connect(out); band.connect(conv).connect(wet).connect(out);
  }
  function note(kind, m, gain, dur, t) {
    const k = TIMBRE[kind], g = ac.createGain(), end = t + dur + k.ring;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + k.rise);
    if (k.hold) g.gain.setValueAtTime(gain * 0.85, t + Math.max(k.rise, dur * 0.8));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    let to = g;
    if (k.cut) { to = ac.createBiquadFilter(); to.type = 'lowpass'; to.frequency.value = k.cut; to.connect(g); }
    g.connect(band);
    for (const [type, mul, vol] of k.w) { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(m) * mul; v.gain.value = vol; o.connect(v).connect(to); o.start(t); o.stop(end + 0.02); }
  }
  let heads = [], beatAt = 0;
  function rewind() { const t = ac.currentTime + 0.08; beatAt = t; beat = 0; heads = DM.THEMES[mood].v.map(() => ({ i: 0, at: t })); }
  function schedule() {
    if (!ready()) return;
    if (!band) room();
    const m = DM.THEMES[mood], now = ac.currentTime;
    if (heads.length !== m.v.length || Math.min(...heads.map((h) => h.at)) < now - 0.4) rewind(); // vừa đổi bài hoặc vừa bật lại
    m.v.forEach((voice, k) => {
      const h = heads[k];
      while (h.at < now + 0.3) { const e = voice.n[h.i]; for (const x of e.m) note(voice.i, x, voice.g, e.d * m.u, Math.max(now, h.at)); h.at += e.d * m.u; h.i = (h.i + 1) % voice.n.length; }
    });
    while (m.drum && beatAt < now + 0.3) { const at = Math.max(0, beatAt - now); if (beat % 2) noise(0.04, { gain: 0.022, freq: 5000, at }); else tone(95, 0.13, { gain: 0.08, to: 45, at }); beat++; beatAt += m.drum * m.u; }
  }
  function setMood(name) {
    if (name === mood || !DM.THEMES[name]) return;
    mood = name;
    heads = [];
    if (!band) return;
    // Bài cũ tắt dần, bài mới vào trên đường tiếng riêng.
    const old = band; old.gain.setTargetAtTime(0, ac.currentTime, 0.12); setTimeout(() => old.disconnect(), 1200);
    band = null;
  }

  function toggle() {
    DM.save.data.mute = !muted();
    DM.save.store();
    if (muted()) { if (ac) ac.suspend(); } else unlock();
  }

  function rest(on) { resting = on; if (!on) unlock(); else if (ac) ac.suspend(); }

  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { if (ac) { if (document.hidden) ac.suspend(); else if (!muted() && !resting) ac.resume(); } });
  timer = setInterval(schedule, 90);

  return { play: (name, arg) => FX[name] && FX[name](arg), mood: setMood, rest, toggle, muted };
})();