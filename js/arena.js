// Cảnh vẽ trận đấu P2P. Mình luôn đứng bên trái, dù ở chỗ ngồi nào.
DM.arena = (canvas, cards, side) => {
  const g = canvas.getContext('2d'), fx = DM.fx(g), P = DM.pvp, FEET = 640;
  const img = (src) => { const i = new Image(); i.src = src; return i; };
  const bg = img('assets/bg-thap.webp'), COLORS = { moc: '#8BE07A', lam: '#6CC8FF', hoa: '#FF8A3D', nguyet: '#E0AE62', van: '#FFE9A8' };
  const spot = (i) => (i === side ? 0 : 1); // chỗ ngồi -> bên trái (0) hay phải (1)
  const who = [0, 1].map((p) => {
    const c = cards[p === 0 ? side : 1 - side];
    return { c, x: p ? 292 : 98, dir: p ? -1 : 1, hero: (DM.m3 && DM.m3.face(c.hero, c.look).canvas) || img(DM.byId(DM.HEROES, c.hero).src), pet: img(DM.byId(DM.PETS, c.pet).src), hp: c.hp, shown: c.hp, lag: c.hp, ch: 0, n: 0, lunge: 0, flash: 0, shake: 0, st: {}, color: COLORS[c.hero] };
  });
  const parts = [], texts = [];
  let t = -2.4, clock = 0, jolt = 0, light = 0, winner = -1, banner = null;

  const ok = (i) => i.nodeName === 'CANVAS' || (i.complete && i.naturalWidth);
  const burst = (x, y, color, n, v) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (0.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.55, color, r: 2 + Math.random() * 4 }); } };
  const text = (x, y, s, color, size) => {
    for (const q of texts) if (Math.abs(q.x - x) < 60) q.y -= size * 0.85; // số cũ nhường chỗ cho số mới
    texts.push({ x: x + Math.random() * 30 - 15, y, s, color, size, life: 0.95 });
  };

  function on(e) {
    const by = who[spot(e.by)], to = who[spot(e.to)];
    const other = who[by === who[0] ? 1 : 0];
    if (e.k === 'swing') { by.lunge = 1; fx.hit(by.c.hero, by.x + by.dir * 40, other.x, 545); if (++by.n % 3 === 0) fx.pet(by.c.pet, by.x - by.dir * 58, 610, other.x, 545); }
    if (e.k === 'guard') burst(by.x, 560, '#A9D4FF', 10, 120);
    if (e.k === 'heal') { text(to.x, 470, '+' + e.n, '#9BF0A8', 26); fx.heal(to.x, FEET); }
    if (e.k === 'skill') { const k = P.SKILLS[by.c.hero][e.n]; by.lunge = k.x ? 1.4 : 0.3; fx.skill(by.c.hero, k, by.x, other.x, FEET); text(by.x, 424, k.name, by.color, 22); }
    if (e.k === 'cast') banner = { s: e.name, color: by.color, life: 1.1, left: by === who[0] };
    if (e.k === 'ult') { by.lunge = 2.2; light = 0.45; fx.ult(by.c.hero, by.x, other.x, FEET); jolt = 18; burst(by === who[0] ? 292 : 98, 550, by.color, 40, 340); }
    if (e.k === 'hit') {
      to.flash = 1; to.shake = e.src === 'ult' ? 1.6 : e.src === 'skill' ? 1.1 : 0.7;
      const big = e.src === 'ult', color = e.src === 'burn' ? '#FF9A4A' : e.blocked ? '#A9D4FF' : e.crit ? '#FFE18A' : '#FFFFFF';
      text(to.x, big ? 450 : 500, (e.blocked ? '🛡️' : e.edge && e.src !== 'burn' ? '▲' : '') + e.n + (e.crit ? '!' : ''), color, big ? 40 : e.crit ? 30 : e.src === 'skill' ? 27 : 21);
      if (e.blocked) fx.block(to.x + to.dir * 40, 545); else if (e.crit) fx.crit(to.x, 545);
      if (e.crit) jolt = Math.max(jolt, 6);
      burst(to.x, 555, color, e.src === 'burn' ? 4 : 9, 170);
    }
  }

  function set(s) { t = s.t; s.f.forEach((f, i) => { const w = who[spot(i)]; w.hp = f.hp; w.ch = f.ch; w.st = f; }); }

  function bar(w, p) {
    const W = 158, x = p ? 390 - 16 - W : 16, y = 84, H = 18, fill = (v, c, h = H, yy = y) => { g.fillStyle = c; const n = W * Math.max(0, Math.min(1, v)); g.fillRect(p ? x + W - n : x, yy, n, h); };
    g.textAlign = p ? 'right' : 'left';
    const tx = p ? x + W : x;
    g.fillStyle = '#fff'; g.font = "800 16px 'Baloo 2', sans-serif"; g.fillText(w.c.name, tx, y - 24, W);
    g.fillStyle = '#B4C3E6'; g.font = "600 12px 'Be Vietnam Pro', sans-serif"; g.fillText(`${P.tier(w.c.rating).name} ${w.c.rating}, cấp ${w.c.level}, ${w.c.star}★`, tx, y - 8, W);
    g.fillStyle = 'rgba(8,12,32,.85)'; g.fillRect(x - 2, y - 2, W + 4, H + 13);
    fill(w.lag / w.c.hp, '#FFF0B8'); fill(w.shown / w.c.hp, w.hp / w.c.hp > 0.3 ? (p ? '#FF6B5E' : '#5FD98A') : '#FFB03A');
    if (w.st.sh) fill(w.st.sh / w.c.hp, 'rgba(190,225,255,.95)', 5, y);
    fill(w.ch / 100, w.ch >= 100 ? '#FFE18A' : '#C9822E', 6, y + H + 3);
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = "700 12px 'Be Vietnam Pro', sans-serif"; g.fillText(`${Math.round(w.shown)}/${w.c.hp}`, x + W / 2, y + 14);
  }

  function body(w, p) {
    const lost = winner >= 0 && winner !== p, bob = Math.sin(clock * 3 + p) * 3, x = w.x + w.dir * w.lunge * 34 + (w.shake > 0 ? Math.sin(clock * 70) * w.shake * 5 : 0);
    g.fillStyle = 'rgba(10,5,25,.45)'; g.beginPath(); g.ellipse(w.x, FEET, 66, 13, 0, 0, 7); g.fill();
    if (ok(w.pet)) { g.save(); g.translate(w.x - w.dir * 58, FEET + 14); g.scale(w.dir, 1); g.globalAlpha = lost ? 0.4 : 1; g.drawImage(w.pet, -36, -66 + Math.abs(Math.sin(clock * 4 + p)) * -7, 72, 66); g.restore(); }
    // Hào quang theo hệ
    if (!lost) fx.halo(x, FEET, w.color, clock + p, w.ch >= 100 ? 1 : 0.75);
    if (w.st.c) { g.fillStyle = w.color; g.globalAlpha = 0.35 + 0.25 * Math.sin(clock * 30); g.beginPath(); g.arc(x, 560, 96, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.save(); g.translate(x, FEET); g.scale(w.dir, 1); if (lost) { g.rotate(-1.2); g.globalAlpha = 0.6; }
    if (w.flash > 0.4) g.filter = 'brightness(1.9)';
    if (ok(w.hero)) g.drawImage(w.hero, -84, -190 + bob * 0.5, 168, 191 - bob * 0.5);
    g.restore();
    if (w.st.sh && !w.st.g) { g.lineWidth = 3; g.strokeStyle = w.color; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(x, 552, 80, 100, 0, 0, 7); g.stroke(); g.globalAlpha = 0.12; g.fillStyle = w.color; g.fill(); g.globalAlpha = 1; }
    if (w.st.g || w.st.sf) { g.lineWidth = 5; g.strokeStyle = w.st.g ? '#A9D4FF' : '#FFFFFF'; g.globalAlpha = 0.9; g.beginPath(); g.arc(x, 556, 92, 0, 7); g.stroke(); g.globalAlpha = 0.18; g.fillStyle = g.strokeStyle; g.fill(); g.globalAlpha = 1; }
    if (w.st.bu && Math.random() < 0.5) parts.push({ x: x + Math.random() * 80 - 40, y: 610, vx: 0, vy: -130, life: 0.6, color: '#FF8A3D', r: 5 });
    const marks = [[w.st.st, '💫'], [w.st.sl, '❄️'], [w.st.wk, '☁️'], [w.st.vu, '🔱'], [w.st.hs, '💨'], [w.st.mi, '😤']].filter((m) => m[0]);
    marks.forEach((m, i) => { g.font = '22px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(m[1], x + (i - (marks.length - 1) / 2) * 26, 444); });
  }

  function draw(dt) {
    clock += dt;
    for (const w of who) { w.shown += (w.hp - w.shown) * Math.min(1, dt * 14); w.lag += (w.hp - w.lag) * Math.min(1, dt * 3); w.lunge = Math.max(0, w.lunge - dt * 6); w.flash = Math.max(0, w.flash - dt * 8); w.shake = Math.max(0, w.shake - dt * 4); }
    jolt = Math.max(0, jolt - dt * 45); light = Math.max(0, light - dt * 2);
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 390, 844);
    g.save();
    g.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
    if (ok(bg)) g.drawImage(bg, -10, -10, 410, 864);
    g.fillStyle = 'rgba(14,8,40,.38)'; g.fillRect(-10, -10, 410, 864);
    body(who[1], 1); body(who[0], 0);
    fx.draw(dt);
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; if (q.life <= 0) { parts.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; g.globalAlpha = Math.min(1, q.life * 2.5); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    g.restore();
    bar(who[0], 0); bar(who[1], 1);
    g.textAlign = 'center';
    g.fillStyle = t > P.RAGE_AT ? '#FF8E7A' : '#fff'; g.font = "800 22px 'Baloo 2', sans-serif"; g.fillText(t < 0 ? 'VS' : String(Math.floor(t)), 195, 101);
    if (t > P.RAGE_AT && winner < 0) { g.font = "700 14px 'Baloo 2', sans-serif"; g.fillText('CUỒNG NỘ: sát thương tăng dần', 195, 142); }
    for (let i = texts.length - 1; i >= 0; i--) { const q = texts[i]; q.life -= dt; if (q.life <= 0) { texts.splice(i, 1); continue; } g.globalAlpha = Math.min(1, q.life * 2.5); g.font = `800 ${q.size}px 'Baloo 2', sans-serif`; g.lineWidth = 5; g.strokeStyle = 'rgba(20,8,40,.85)'; const y = q.y - (0.95 - q.life) * 60; g.strokeText(q.s, q.x, y); g.fillStyle = q.color; g.fillText(q.s, q.x, y); }
    g.globalAlpha = 1;
    if (banner && (banner.life -= dt) > 0) { g.fillStyle = 'rgba(8,6,28,.8)'; g.fillRect(0, 250, 390, 62); g.fillStyle = banner.color; g.fillRect(0, 250, 390, 3); g.fillRect(0, 309, 390, 3); g.font = "800 32px 'Baloo 2', sans-serif"; g.fillText(banner.s, 195, 285, 370); g.fillStyle = '#fff'; g.font = "700 13px 'Be Vietnam Pro', sans-serif"; g.fillText(banner.left ? 'Chiêu của bạn' : 'Địch gồng chiêu, bấm Đỡ!', 195, 303); }
    if (t < 0) { const n = Math.ceil(-t); g.font = "800 92px 'Baloo 2', sans-serif"; g.lineWidth = 10; g.strokeStyle = '#2A0E3A'; g.strokeText(n, 195, 380); g.fillStyle = '#FFE18A'; g.fillText(n, 195, 380); }
    if (light > 0) { g.fillStyle = `rgba(255,255,255,${light})`; g.fillRect(0, 0, 390, 844); }
  }

  return { on, set, draw, end: (win) => { winner = win ? 0 : 1; } };
};
