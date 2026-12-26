// Hiệu ứng đòn đánh vẽ trên canvas, dùng chung cho Tháp Mây và Đấu P2P. Mỗi anh hùng một kiểu.
DM.fx = (g) => {
  const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const COLOR = { moc: '#8BE07A', lam: '#6CC8FF', hoa: '#FF8A3D', nguyet: '#E0AE62', van: '#FFE9A8' };
  const PET = { 'meo-may': '#CFE6FF', 'cu-den': '#FFE18A', 'cao-lua': '#FF8A3D', 'rua-ngoc': '#6FE3A8', 'rong-con': '#FF6B5E' };
  let list = [];
  const add = (life, draw, wait = 0) => { if (list.length < 90) list.push({ t: -wait, life, draw }); };
  const glow = (color, blur) => { g.shadowColor = color; g.shadowBlur = blur; };

  // Vết chém hình trăng khuyết
  function crescent(x, y, r, color, dir, k, tilt = 0) {
    g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(tilt); g.globalAlpha = 1 - k; glow(color, 14);
    const from = -1.5 + k * 0.9, to = from + 1.9;
    g.beginPath(); g.arc(0, 0, r, from, to); g.arc(-r * 0.28, 0, r * 0.92, to - 0.12, from + 0.12, true); g.closePath();
    g.fillStyle = color; g.fill(); g.shadowBlur = 0;
    g.beginPath(); g.arc(0, 0, r * 0.97, from + 0.25, to - 0.25); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  }
  function leaf(x, y, s, rot, color) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = color; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.8, s, 0); g.quadraticCurveTo(0, s * 0.8, -s, 0); g.fill(); g.restore(); }
  function arrow(x, y, rot, len, color) { g.save(); g.translate(x, y); g.rotate(rot); glow(color, 12); g.strokeStyle = color; g.lineWidth = 4; g.beginPath(); g.moveTo(-len, 0); g.lineTo(0, 0); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(12, 0); g.lineTo(-4, -7); g.lineTo(-4, 7); g.fill(); g.restore(); }
  function rock(X, Y, R, A) { g.save(); g.translate(X, Y); g.rotate(A); g.fillStyle = '#8A5A2B'; g.beginPath(); for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU, q = R * (j % 2 ? 0.82 : 1); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.fillStyle = '#E0AE62'; g.beginPath(); g.arc(-R * 0.25, -R * 0.3, R * 0.38, 0, TAU); g.fill(); g.restore(); }
  function orb(x, y, r, color) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(0.35, color); q.addColorStop(1, color + '00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function flame(x, y, w, h, k) { for (const [s, c] of [[1, '#D8331F'], [0.7, '#FF8A3D'], [0.4, '#FFE18A']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w * s, y); g.quadraticCurveTo(x - w * s * 0.9, y - h * s * 0.6, x + Math.sin(k * 25) * 6, y - h * s); g.quadraticCurveTo(x + w * s * 0.9, y - h * s * 0.6, x + w * s, y); g.fill(); } }

  function star(x, y, color, size = 60) {
    const rot = rand(0, 1);
    add(0.24, (k) => { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = 1 - k; glow(color, 16); g.fillStyle = color; g.beginPath(); for (let i = 0; i < 16; i++) { const r = size * (0.5 + k * 0.7) * (i % 2 ? 0.28 : 1), a = (i / 16) * TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, size * 0.22 * (1 - k), 0, TAU); g.fill(); g.restore(); });
  }
  const splash = (x, y, color, r = 70) => add(0.3, (k) => { g.globalAlpha = 1 - k; g.strokeStyle = color; g.lineWidth = 7 * (1 - k) + 1; g.beginPath(); g.ellipse(x, y, r * k, r * k * 0.8, 0, 0, TAU); g.stroke(); });

  // Đòn thường từ x0 tới x1
  const HIT = {
    moc: (x0, x1, y, dir) => { for (let i = 0; i < 6; i++) { const h = rand(-46, 46), s = rand(8, 14), r = rand(0, 6); add(0.3, (k) => { const q = Math.min(1, k * 1.5); g.globalAlpha = 1 - Math.max(0, k - 0.6) * 2.5; leaf(x0 + (x1 - x0) * q, y + h * Math.sin(q * 3.1), s, r + k * 16, i % 2 ? '#8BE07A' : '#4FA64A'); }, i * 0.02); } add(0.22, (k) => crescent(x1, y, 58, COLOR.moc, dir, k, 0.3), 0.12); },
    lam: (x0, x1, y) => { add(0.2, (k) => { for (let i = 0; i < 6; i++) { const q = Math.max(0, k - i * 0.05); g.globalAlpha = 1 - i * 0.16; orb(x0 + (x1 - x0) * q, y + Math.sin(q * 9) * 10, 24 - i * 3, COLOR.lam); } }); add(0.4, (k) => { g.globalAlpha = 1 - k; g.fillStyle = '#BFE9FF'; for (let i = 0; i < 9; i++) { const a = -Math.PI * (i / 8); g.beginPath(); g.arc(x1 + Math.cos(a) * 70 * k, y + Math.sin(a) * 80 * k + 90 * k * k, 6 * (1 - k) + 1, 0, TAU); g.fill(); } }, 0.18); },
    hoa: (x0, x1, y, dir) => { add(0.28, (k) => crescent(x0 + (x1 - x0) * Math.min(1, 0.35 + k * 1.1), y, 62, '#FF7A2E', dir, k * 0.8)); add(0.3, (k) => { g.globalAlpha = 1 - k; flame(x1, y + 62, 34, 110 * Math.sin(k * 3.1), k); }, 0.12); },
    nguyet: (x0, x1, y) => { for (let i = 0; i < 3; i++) add(0.26, (k) => rock(x0 + (x1 - x0) * k, y - Math.sin(k * 3.1) * 50 + i * 14 - 14, 18 - i * 4, k * 9 + i), i * 0.04); splash(x1, y + 40, '#E0AE62', 60); },
    van: (x0, x1, y, dir) => { for (const [r, w] of [[44, 0], [64, 0.05], [82, 0.1]]) add(0.26, (k) => crescent(x0 + (x1 - x0) * Math.min(1, 0.3 + k), y, r, r === 64 ? '#FFD25E' : COLOR.van, dir, k, r / 90 - 0.7), w); }
  };

  const ULT = {
    // Rễ cây trồi lên quấn địch
    moc: (x0, x1, ground) => { for (let i = 0; i < 7; i++) { const x = x1 - 72 + i * 24, h = rand(120, 210), bend = rand(-40, 40); add(0.85, (k) => { const q = Math.min(1, k * 3.2), a = k > 0.7 ? (1 - k) / 0.3 : 1; g.globalAlpha = a; g.lineCap = 'round'; for (const [w, c] of [[15, '#2F6B2C'], [7, '#7ED36B']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x, ground); g.quadraticCurveTo(x + bend, ground - h * 0.5 * q, x + bend * 0.4, ground - h * q); g.stroke(); } leaf(x + bend * 0.4, ground - h * q, 15, bend, '#B9F59F'); }, i * 0.04); } },
    // Sóng lớn tràn qua
    lam: (x0, x1, ground, dir) => add(0.85, (k) => { const x = x0 - dir * 60 + (x1 - x0 + dir * 220) * k; g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 0.92; for (const [o, h, c] of [[0, 200, '#1F6FC4'], [26, 165, '#4DB4F5'], [48, 125, '#C8F0FF']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - dir * (150 + o), ground); g.quadraticCurveTo(x - dir * (50 + o), ground - h * 0.4, x - dir * (30 + o), ground - h); g.quadraticCurveTo(x + dir * (60 - o), ground - h * 1.05, x + dir * (52 - o), ground - h * 0.55); g.quadraticCurveTo(x + dir * (10 - o), ground - h * 0.6, x + dir * (30 - o), ground); g.fill(); } }),
    // Hai nhát chém lửa bắt chéo và cột lửa
    hoa: (x0, x1, ground, dir) => { add(0.4, (k) => crescent(x1, ground - 95, 125, '#FF5A1F', dir, k, -0.6)); add(0.4, (k) => crescent(x1, ground - 95, 125, '#FFB347', -dir, k, 0.6), 0.12); for (let i = 0; i < 5; i++) add(0.7, (k) => { g.globalAlpha = k > 0.6 ? (1 - k) * 2.5 : 1; flame(x1 - 64 + i * 32, ground, 24, (i === 2 ? 240 : 165) * Math.min(1, k * 4), k + i); }, 0.18 + i * 0.03); },
    // Đá tảng rơi xuống
    nguyet: (x0, x1, ground) => { for (let i = 0; i < 9; i++) { const x = x1 + rand(-75, 75), r = rand(16, 34), a = rand(0, 6); add(0.75, (k) => { const q = Math.min(1, k * 2.4); g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; rock(x, 200 + (ground - 200 - r) * q * q, r, a + q * 4); }, i * 0.05); } },
    // Lốc vàng
    van: (x0, x1, ground, dir) => add(0.95, (k) => { const x = x0 + dir * 60 + (x1 - x0 - dir * 60) * Math.min(1, k * 2.2); g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 0.85; g.lineCap = 'round'; for (let i = 0; i < 11; i++) { const h = i / 10, r = 14 + h * 76; g.strokeStyle = i % 2 ? '#FFFFFF' : '#FFD25E'; g.lineWidth = 9; g.beginPath(); g.ellipse(x + Math.sin(k * 22 + i) * 9, ground - h * 235, r, r * 0.26, 0, k * 26 + i, k * 26 + i + 4.4); g.stroke(); } })
  };

  return {
    hit(hero, x0, x1, y) { (HIT[hero] || HIT.hoa)(x0, x1, y, x1 > x0 ? 1 : -1); },
    ult(hero, x0, x1, ground) { (ULT[hero] || ULT.hoa)(x0, x1, ground, x1 > x0 ? 1 : -1); },
    // Một trong 4 kỹ năng đầu. k: dòng trong DM.pvp.SKILLS, nên hình luôn đúng với việc nó làm.
    skill(hero, k, x0, x1, ground) {
      const c = COLOR[hero] === COLOR.van ? '#FFC02E' : COLOR[hero], y = ground - 95, dir = x1 > x0 ? 1 : -1, onFoe = k.x || k.hold || k.slow || k.weak || k.vul || k.dot, onMe = k.shield || k.heal || k.haste || k.might || k.rage;
      if (k.x) { (HIT[hero] || HIT.hoa)(x0 + dir * 40, x1, y, dir); if (k.x > 1) { (HIT[hero] || HIT.hoa)(x0 + dir * 30, x1, y - 34, dir); star(x1, y, c, 84); } }
      if (k.hold || k.slow || k.weak || k.vul) { /* vòng ấn khóa quanh địch */
        const tint = k.hold ? c : k.slow ? '#9FE3FF' : k.weak ? '#B9B4C8' : '#FF7A5C';
        add(1.1, (q) => { const a = q > 0.7 ? (1 - q) / 0.3 : Math.min(1, q * 6); g.globalAlpha = a; g.strokeStyle = tint; glow(tint, 14); for (const [r, w, v] of [[74, 5, 3], [58, 3, -4]]) { g.lineWidth = w; g.setLineDash([22, 12]); g.lineDashOffset = q * 90 * v; g.beginPath(); g.ellipse(x1, y + 10, r, r * 1.05, 0, 0, TAU); g.stroke(); } g.setLineDash([]); });
        if (k.hold) for (let i = 0; i < 5; i++) { const x = x1 - 60 + i * 30, h = rand(90, 150); add(0.9, (q) => { const p = Math.min(1, q * 5); g.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1; if (hero === 'moc') { g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = '#3F8A3A'; g.beginPath(); g.moveTo(x, ground); g.quadraticCurveTo(x + (i % 2 ? 34 : -34), ground - h * 0.5 * p, x1 + (x - x1) * 0.35, ground - h * p); g.stroke(); leaf(x1 + (x - x1) * 0.35, ground - h * p, 10, i, '#A6F08A'); } else rock(x, ground - h * 0.55 * Math.sin(p * 2.4), 17, i + q * 3); }, i * 0.03); }
        if (k.slow) for (let i = 0; i < 6; i++) { const x = x1 - 62 + i * 25, h = rand(46, 92); add(1, (q) => { g.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 0.92; const p = Math.min(1, q * 6); g.fillStyle = i % 2 ? '#CFF3FF' : '#7CCBFF'; g.beginPath(); g.moveTo(x - 11, ground); g.lineTo(x + 2, ground - h * p); g.lineTo(x + 12, ground); g.fill(); }, i * 0.02); }
        if (k.weak) for (let i = 0; i < 7; i++) { const x = x1 + rand(-55, 55), yy = ground - rand(30, 160), r = rand(24, 40); add(1.1, (q) => { g.globalAlpha = Math.sin(q * 3.1) * 0.5; g.fillStyle = '#8C869C'; g.beginPath(); g.arc(x + q * 20, yy - q * 26, r * (0.6 + q * 0.6), 0, TAU); g.fill(); }, i * 0.04); }
      }
      if (k.dot) for (let i = 0; i < 6; i++) { const x = x1 + rand(-50, 50), s = rand(7, 12); add(0.7, (q) => { g.globalAlpha = 1 - q; if (hero === 'moc') leaf(x, ground - 20 - q * 120, s, q * 9 + i, '#B6E35A'); else flame(x, ground - q * 60, s, 46, q + i); }, i * 0.05); }
      if (k.shield) add(0.9, (q) => { const p = Math.min(1, q * 5), a = q > 0.6 ? (1 - q) / 0.4 : 1; g.globalAlpha = a * 0.3; g.fillStyle = c; g.beginPath(); g.ellipse(x0, y + 4, 86 * p, 102 * p, 0, 0, TAU); g.fill(); g.globalAlpha = a; g.lineWidth = 5; g.strokeStyle = '#fff'; glow(c, 18); g.stroke(); });
      if (k.haste || k.might || k.rage) for (let i = 0; i < 9; i++) { const x = x0 + rand(-60, 60), h = rand(50, 120); add(0.7, (q) => { g.globalAlpha = Math.sin(q * 3.1) * 0.85; g.fillStyle = i % 3 ? c : '#fff'; const yy = ground - q * 190; g.fillRect(x - 2.5, yy - h * (1 - q), 5, h * (1 - q) + 6); }, i * 0.035); }
      if (k.heal) this.heal(x0, ground);
      /* biểu tượng kỹ năng nảy lên ở phía chịu tác dụng */
      const ix = onFoe && !(k.shield || k.heal) ? x1 : onMe ? x0 : x1;
      add(0.85, (q) => { const p = q < 0.2 ? q * 5 : 1; g.globalAlpha = q > 0.65 ? (1 - q) / 0.35 : 1; g.font = `${Math.round(46 * p) + 4}px sans-serif`; g.textAlign = 'center'; g.fillText(k.icon, ix, y - 92 - q * 26); });
    },
    pet(id, x0, y0, x1, y1) { const c = PET[String(id).split(':')[0]] || '#FFE3A0'; /* phải đủ 6 số, vì orb nối thêm độ mờ */ add(0.26, (k) => { for (let i = 0; i < 4; i++) { const q = Math.max(0, k - i * 0.06); g.globalAlpha = 1 - i * 0.22; orb(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q - Math.sin(q * Math.PI) * 60, 17 - i * 3, c); } }); splashLater(x1, y1, c); },
    // Vầng hào quang theo hệ đứng sau anh hùng: quầng sáng, tia xoay, vòng dưới chân và lửa bốc lên.
    halo(x, ground, color, t, k = 1) {
      if (color === COLOR.van) color = '#FFC02E'; // vàng nhạt cộng sáng sẽ thành trắng
      g.save(); g.globalCompositeOperation = 'lighter';
      const y = ground - 92, q = g.createRadialGradient(x, y, 14, x, y, 118); q.addColorStop(0, color + 'AA'); q.addColorStop(0.55, color + '44'); q.addColorStop(1, color + '00');
      g.globalAlpha = k * (0.75 + Math.sin(t * 3) * 0.1); g.fillStyle = q; g.beginPath(); g.arc(x, y, 118, 0, TAU); g.fill();
      g.save(); g.translate(x, y); g.rotate(t * 0.35); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); const r = i % 2 ? 128 : 104, w = g.createLinearGradient(0, 0, r, 0); w.addColorStop(0.35, color + '66'); w.addColorStop(1, color + '00'); g.fillStyle = w; g.beginPath(); g.moveTo(30, 0); g.lineTo(r, -13); g.lineTo(r, 13); g.fill(); } g.restore();
      for (let i = 0; i < 9; i++) { const u = (t * 0.9 + i * 0.37) % 1, a = (i / 9) * TAU, fx = x + Math.cos(a) * 62, h = 46 + (i % 3) * 20; g.globalAlpha = k * 0.5 * Math.sin(u * Math.PI); g.fillStyle = color; g.beginPath(); g.moveTo(fx - 9, ground + Math.sin(a) * 9); g.quadraticCurveTo(fx - 6, ground - h * u, fx + Math.sin(t * 5 + i) * 7, ground - h * (0.5 + u)); g.quadraticCurveTo(fx + 6, ground - h * u, fx + 9, ground + Math.sin(a) * 9); g.fill(); }
      g.globalAlpha = k * 0.9; g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.ellipse(x, ground, 76, 17, 0, 0, TAU); g.stroke();
      g.lineWidth = 5; g.setLineDash([16, 22]); g.lineDashOffset = -t * 40; g.globalAlpha = k * 0.6; g.beginPath(); g.ellipse(x, ground, 62, 13, 0, 0, TAU); g.stroke(); g.restore();
    },
    crit(x, y) { star(x, y, '#FFD25E', 74); },
    block(x, y) { star(x, y, '#A9D4FF', 46); splash(x, y, '#A9D4FF', 80); },
    heal(x, ground) { for (let i = 0; i < 6; i++) { const q = x + rand(-46, 46); add(0.8, (k) => { g.globalAlpha = 1 - k; g.fillStyle = '#9BF0A8'; const y = ground - 20 - k * 130, s = 5; g.fillRect(q - s * 1.6, y - s / 2, s * 3.2, s); g.fillRect(q - s / 2, y - s * 1.6, s, s * 3.2); }, i * 0.05); } },
    draw(dt) {
      list = list.filter((e) => (e.t += dt) < e.life);
      for (const e of list) { if (e.t < 0) continue; g.save(); e.draw(e.t / e.life); g.restore(); }
    },
    color: (hero) => COLOR[hero], calm: () => calm.matches
  };
  function splashLater(x, y, c) { add(0.3, (k) => { g.globalAlpha = 1 - k; g.strokeStyle = c; g.lineWidth = 6 * (1 - k) + 1; g.beginPath(); g.arc(x, y, 46 * k, 0, TAU); g.stroke(); }, 0.24); }
};
