// Tiếng động tạo bằng WebAudio, nhạc nền là file MP3. Chỉ khởi động sau lần chạm đầu tiên.
DM.sound = (() => {
  let ac, out, noiseBuf, mood = 'dao', resting = false;
  // mute: tắt hết (nút loa nhanh). nhac, tieng: bật tắt riêng nhạc nền và tiếng động.
  const D = () => DM.save.data, music = () => !D().mute && D().nhac, fx = () => !D().mute && D().tieng, muted = () => !music() && !fx();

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
    player(); tune();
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

  // Nhạc nền: một thẻ audio dùng cho mọi bài (điện thoại chỉ cho phát thẻ đã được chạm mở). Đổi nơi thì bài cũ nhỏ dần rồi bài mới vào;
  // quay lại nơi cũ thì nghe tiếp chỗ đang dở chứ không phát lại từ đầu.
  let el, gain, song = '', turn = {}, spot = {}, swap = 0;
  const pick = () => { const list = DM.THEMES[mood]; return list[(turn[mood] || 0) % list.length]; };
  const src = (name) => `assets/nhac/${name}.mp3`;
  function player() {
    if (el || !ac) return;
    el = new Audio(); el.preload = 'auto';
    gain = ac.createGain(); gain.gain.value = 0; ac.createMediaElementSource(el).connect(gain).connect(ac.destination);
    el.addEventListener('ended', () => { spot[song] = 0; turn[mood] = (turn[mood] || 0) + 1; song = ''; tune(); });
  }
  const on = () => music() && !resting && !document.hidden;
  function start() {
    const want = pick();
    if (song !== want) { song = want; el.src = src(want); const at = spot[want] || 0; if (at) el.addEventListener('loadedmetadata', () => { if (song === want) el.currentTime = at; }, { once: true }); }
    const p = el.play(); if (p) p.catch(() => {}); // trình duyệt chưa cho phát thì lần chạm sau thử lại
    gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setTargetAtTime(1, ac.currentTime, 0.35);
  }
  // Cho tiếng khớp với nơi đang đứng và công tắc: gọi lại bao nhiêu lần cũng được.
  function tune() {
    if (!el) return;
    clearTimeout(swap);
    if (on() && (!song || song === pick())) return el.paused || !song || gain.gain.value < 0.99 ? start() : undefined;
    gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setTargetAtTime(0, ac.currentTime, 0.1);
    swap = setTimeout(() => { if (song) spot[song] = el.currentTime; el.pause(); if (on()) start(); }, 350);
  }
  function setMood(name) { const next = DM.TUNE[name] || 'dao'; if (next === mood) return; mood = next; tune(); }
  function next() { turn[mood] = (turn[mood] || 0) + 1; spot[pick()] = 0; if (!music()) flip('nhac'); else { unlock(); tune(); } }

  function toggle() {
    const off = !muted();
    D().mute = off;
    if (!off && muted()) D().nhac = D().tieng = true; // đang tắt riêng cả hai mà bấm loa thì mở lại hết
    apply();
  }
  // Bật tắt riêng: 'nhac' hoặc 'tieng'. Đang tắt hết thì chỉ mở đúng loại vừa bấm.
  function flip(kind) {
    const d = D(), was = kind === 'nhac' ? music() : fx();
    if (d.mute) { d.mute = false; d.nhac = d.tieng = false; }
    d[kind] = !was;
    apply();
  }
  function apply() {
    DM.save.store();
    if (muted()) { tune(); if (ac) setTimeout(() => muted() && ac.suspend(), 500); } else { unlock(); tune(); }
  }

  function rest(yes) { resting = yes; if (!yes) return unlock(); if (el) el.pause(); if (ac) ac.suspend(); }

  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { if (el) el.pause(); ac.suspend(); } else unlock(); });

  return { play: (name, arg) => fx() && FX[name] && FX[name](arg), mood: setMood, rest, toggle, flip, next, song: () => DM.SONGS[pick()], music, fx, muted };
})();