// Cảnh chiến đấu vẽ trên canvas 390 x 844 (điểm ảnh gấp đôi). Chỉ đọc trạng thái trận, không đổi luật chơi.
(() => {
  const W = 390, H = 844, GROUND = 628, TAU = Math.PI * 2;
  const HX = 92, FX = 292;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const FONT = '"Baloo 2", "Segoe UI", sans-serif';

  // Safari trước bản 16 chưa có roundRect.
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const q = Math.min(r, w / 2, h / 2);
      this.moveTo(x + q, y);
      this.arcTo(x + w, y, x + w, y + h, q); this.arcTo(x + w, y + h, x, y + h, q);
      this.arcTo(x, y + h, x, y, q); this.arcTo(x, y, x + w, y, q);
      this.closePath();
    };
  }

  const images = {};
  const image = (name) => {
    if (!images[name]) { const own = name.startsWith('hero-') && DM.m3 && DM.m3.face(name.slice(5), DM.net.team().look).canvas; if (own) { images[name] = own; return own; } images[name] = new Image(); const it = /^(hero|pet)-/.test(name) && [...DM.HEROES, ...DM.PETS].find((x) => name === (DM.HEROES.includes(x) ? 'hero-' : 'pet-') + x.id); images[name].src = it ? it.src : DM.tang.pic(name); }
    return images[name];
  };
  const loaded = (im) => im.nodeName === 'CANVAS' || (im.complete && im.naturalWidth > 0), wide = (im) => im.naturalWidth || im.width, tall = (im) => im.naturalHeight || im.height;

  // Bản đổi màu và bản trắng (để chớp khi trúng đòn), vẽ sẵn một lần.
  const baked = {};
  function sprite(name, hue = 0) {
    const key = name + hue, im = image(name);
    if (baked[key]) return baked[key];
    if (!loaded(im)) return null;
    const make = (white) => {
      const c = document.createElement('canvas');
      c.width = wide(im); c.height = tall(im);
      const g = c.getContext('2d');
      if (hue && 'filter' in g) g.filter = `hue-rotate(${hue}deg) saturate(1.15)`;
      g.drawImage(im, 0, 0);
      if (white) { g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
      return c;
    };
    return (baked[key] = { im: make(false), white: make(true), w: wide(im), h: tall(im) });
  }

  // Nền tháp nhuộm màu theo vùng, vẽ sẵn một lần ở nửa cỡ.
  const walls = {};
  function wall(im, hue) {
    if (!hue) return im;
    if (walls[hue]) return walls[hue];
    const c = document.createElement('canvas'), g = c.getContext('2d');
    if (!('filter' in g)) return im;
    c.width = 410; c.height = 872; g.filter = `hue-rotate(${hue}deg)`; g.drawImage(im, 0, 0, 410, 872);
    return (walls[hue] = c);
  }

  const glows = {};
  function glow(color) {
    if (glows[color]) return glows[color];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, color); r.addColorStop(0.35, color + '88'); r.addColorStop(1, color + '00');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return (glows[color] = c);
  }

  DM.scene = (canvas) => {
    // Đồ mặc có thể đã đổi từ lượt trước, nên vẽ lại ảnh anh hùng.
    for (const box of [images, baked]) for (const k of Object.keys(box)) if (k.startsWith('hero-')) delete box[k];
    // Tải trước để địch không hiện trễ khi vào tầng mới.
    [...Object.values(DM.tang.ART), 'hero-' + DM.net.team().hero, 'pet-' + DM.net.team().pet, 'bg-thap'].forEach(image);
    const g = canvas.getContext('2d'), fx = DM.fx(g);
    let who = null; // trận đang vẽ
    let t = 0, shake = 0, flash = 0, flashColor = '#fff', bolt = 0;
    let parts = [], texts = [], arcs = [], rings = [];
    const motes = Array.from({ length: 26 }, () => ({ x: rand(0, W), y: rand(250, H), s: rand(1, 2.6), v: rand(5, 16), p: rand(0, TAU) }));
    const hero = { lunge: 0, back: 0, white: 0, dodge: 0, guard: 0, hp: 1 };
    const pet = { lunge: 0 };
    const foe = { strike: 0, back: 0, white: 0, enter: 1, dead: 0, hp: 1 };
    let cine = null, banner = null, place = 0; // place: tầng đang chọn lúc chưa vào trận

    const add = (p) => { if (parts.length > 240) parts.shift(); parts.push({ life: 0.5, max: p.life || 0.5, g: 0, s: 3, ...p }); };
    function burst(x, y, color, n, power = 160, extra = {}) {
      if (calm.matches) n = Math.ceil(n / 3);
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), v = rand(0.3, 1) * power;
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, s: rand(2, 5), life: rand(0.25, 0.65), ...extra });
      }
    }
    const text = (x, y, str, color, size = 26, life = 0.8) => { if (texts.length > 24) texts.shift(); texts.push({ x, y, str, color, size, life, max: life }); };
    const ring = (x, y, color, to = 120, life = 0.35, w = 7) => rings.push({ x, y, color, to, life, max: life, w });
    const arc = (x, y, color, flip = 1, size = 70) => arcs.push({ x, y, color, flip, size, life: 0.2, max: 0.2, rot: rand(-0.4, 0.4) });
    const jolt = (n) => { if (!calm.matches) shake = Math.max(shake, n); };
    const light = (n, color = '#fff') => { flash = Math.max(flash, calm.matches ? n * 0.3 : n); flashColor = color; };
    const say = (str, color, sub = '') => { banner = { str, color, sub, life: 1.3, max: 1.3 }; };

    const on = {
      enter: (e, b) => {
        Object.assign(foe, { enter: 0, dead: 0, strike: 0, white: 0, hp: 1 });
        const k = b.foe.trait && DM.tang.TRAITS[b.foe.trait];
        say(b.foe.name, b.foe.boss ? '#FF8E7A' : '#FFE18A', [b.floor % 10 === 0 && b.floor ? 'Vùng mới: ' + DM.tang.zoneAt(b.floor).name : b.foe.boss ? 'TRÙM' : e.elite ? 'Tinh anh' : `Tầng ${b.floor + 1}`, k && `${k.icon} ${k.name}`].filter(Boolean).join(' · '));
      },
      hit: (e) => {
        const y = 500 + rand(-26, 26), x = FX + rand(-28, 28);
        if (e.src === 'burn') { text(FX + rand(-40, 40), 560, e.n, '#FF9A55', 17, 0.6); return; }
        foe.white = e.crit ? 0.12 : 0.07;
        foe.back = Math.max(foe.back, e.crit ? 14 : e.src === 'tap' ? 9 : 6);
        if (e.src === 'auto') { hero.lunge = 1; fx.hit(who.hero, HX + 40, FX, 530); }
        if (e.src === 'pet') { pet.lunge = 1; fx.pet(who.pet, 60, 590, FX, 530); burst(x, y, '#FFA0D0', 5, 130); }
        if (e.src === 'skill') { jolt(4); arc(FX, 525, who.kit.color, 1, 96); }
        if (e.src === 'counter') { hero.lunge = 1; fx.hit(who.hero, HX + 40, FX, 515); arc(FX - 10, 520, '#9FF6FF', -1, 92); }
        if (e.src === 'tap') { burst(x, y, '#FFE18A', 6, 190); jolt(3); }
        burst(x, y, e.crit ? '#FFD25E' : '#FFFFFF', e.crit ? 12 : 4, e.crit ? 230 : 140);
        text(x, y - 60, e.crit ? e.n + '!' : e.n, e.crit ? '#FFD25E' : e.src === 'pet' ? '#FFB9DE' : e.src === 'counter' ? '#9FF6FF' : e.src === 'skill' ? who.kit.color : '#FFFFFF', e.crit ? 36 : e.src === 'skill' ? 33 : 25);
        if (e.crit) { jolt(5); fx.crit(FX, 520); }
      },
      parry: (e) => {
        foe.strike = 1;
        if (e.kind === 'g') hero.guard = 1; else hero.dodge = 1;
        const x = HX + 62, y = 530, c = e.kind === 'g' ? '#7FD4FF' : '#FFB26B';
        if (e.perfect) { ring(x, y, '#FFE18A', 130, 0.4, 10); ring(x, y, c, 80, 0.3); fx.block(x, y); burst(x, y, '#FFE18A', 20, 290, { g: 300 }); light(0.22, '#FFF3C4'); jolt(5); text(HX + 20, 420, 'HOÀN HẢO!', '#FFE18A', 29, 0.9); }
        else { ring(x, y, c, 70, 0.28, 5); burst(x, y, c, 8, 170); text(HX + 12, 425, e.kind === 'g' ? 'Đỡ được' : 'Né được', c, 22, 0.7); }
      },
      hurt: (e) => {
        if (!e.chip) { foe.strike = 1; hero.white = 0.12; hero.back = 26; jolt(11); light(0.25, '#FF3B4E'); burst(HX, 540, '#FF7A6B', 14, 220, { g: 260 }); }
        if (e.n) text(HX, 440, '-' + e.n, '#FF8E86', e.chip ? 20 : 34); else text(HX, 440, 'Khiên!', '#8FC4FF', 24);
      },
      whiff: (e) => text(HX + 14, 432, e.why === 'wrong' ? 'Sai đòn!' : 'Sớm quá!', '#C7D2EE', 20, 0.6),
      skill: (e, b) => { const k = DM.pvp.SKILLS[b.hero][e.n]; fx.skill(b.hero, k, HX, FX, GROUND); text(HX + 34, 370, k.name, b.kit.color, 24, 0.95); if (k.x) hero.lunge = 1.2; else ring(HX, 540, b.kit.color, 120, 0.4); },
      heal: (e) => { text(HX - 8, 470, '+' + e.n, '#9BF0A8', 22); fx.heal(HX, GROUND); for (let i = 0; i < 8; i++) add({ x: HX + rand(-40, 40), y: rand(540, 620), vx: 0, vy: rand(-90, -40), color: '#9BF0A8', s: rand(2, 4), life: 0.8 }); },
      break: () => { say('PHÁ THẾ!', '#FFE18A', 'Chạm liên tục vào địch'); ring(FX, 530, '#FFE18A', 190, 0.5, 14); burst(FX, 530, '#FFD25E', 34, 360, { g: 380 }); light(0.4); jolt(12); },
      ready: () => { ring(HX, 540, '#FFD25E', 110, 0.5); burst(HX, 560, '#FFD25E', 14, 150); },
      phase: () => { say('NỔI GIẬN!', '#FF6B7D', 'Địch ra đòn nhanh hơn'); light(0.4, '#FF3B4E'); jolt(14); ring(FX, 520, '#FF3B4E', 230, 0.7, 14); },
      win: (e) => { foe.dead = 0.001; burst(FX, 530, '#FFFFFF', 22, 260); burst(FX, 530, '#C58CFF', 26, 330, { g: 200 }); ring(FX, 530, '#FFE18A', 200, 0.5, 10); jolt(e.boss ? 16 : 8); light(e.boss ? 0.6 : 0.2); text(FX, 470, `+${e.exp} EXP`, '#A9E8FF', 24, 1.2); }
    };

    // Hoạt cảnh tuyệt chiêu: 0,75 giây dồn lực rồi nổ. Màn chơi giữ sự kiện sát thương tới lúc nổ.
    function ult(b) { cine = { t: 0, hero: b.hero, name: b.kit.ult, color: b.kit.color, boom: false }; }
    const CINE = 0.75;
    function boom() {
      const c = cine.color;
      light(0.45, c); jolt(18); fx.ult(cine.hero, HX, FX, GROUND);
      ring(FX, 530, c, 240, 0.6, 18); ring(FX, 530, '#FFFFFF', 150, 0.4, 8);
      burst(FX, 530, c, 46, 420, { g: 220 }); burst(FX, 530, '#FFFFFF', 18, 300);
      for (let i = 0; i < 4; i++) arc(FX + rand(-30, 30), 530 + rand(-50, 50), c, i % 2 ? 1 : -1, 120);
      hero.lunge = 1.4;
    }

    function drawSprite(sp, x, foot, w, h, { rot = 0, sx = 1, sy = 1, alpha = 1, white = 0 } = {}) {
      if (!sp) return;
      const k = Math.min(w / sp.w, h / sp.h), dw = sp.w * k, dh = sp.h * k;
      g.save();
      g.globalAlpha *= alpha;
      g.translate(x, foot); g.rotate(rot); g.scale(sx, sy);
      g.drawImage(sp.im, -dw / 2, -dh, dw, dh);
      if (white > 0) { g.globalAlpha *= clamp(white * 9, 0, 0.85); g.drawImage(sp.white, -dw / 2, -dh, dw, dh); }
      g.restore();
    }
    const shadow = (x, w, a = 0.5) => { g.save(); g.translate(x, GROUND - 4); g.scale(1, 0.2); g.fillStyle = `rgba(16,8,30,${a})`; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill(); g.restore(); };
    const lightAt = (x, y, r, color, a) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(glow(color), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
    function label(str, x, y, size, color, stroke = 5) {
      g.font = `800 ${size}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(24,10,44,0.9)'; g.lineWidth = stroke; g.strokeText(str, x, y); g.fillStyle = color; g.fillText(str, x, y);
    }

    function backdrop(b) {
      const im = image('bg-thap'), sway = calm.matches ? 0 : Math.sin(t * 0.25) * 5;
      const zone = DM.tang.zoneAt(b ? b.floor : place);
      if (loaded(im)) g.drawImage(wall(im, zone.hue), -10 + sway, -14, W + 20, H + 28);
      const boss = b && b.foe.boss, tint = zone.tint || (b && b.floor > 5 ? 'rgba(8,20,70,0.38)' : null), storm = zone.air === 'set' || (b && b.floor === 9);
      if (tint) { g.fillStyle = tint; g.fillRect(0, 0, W, H); }
      if (boss) { g.fillStyle = 'rgba(60,6,30,0.3)'; g.fillRect(0, 0, W, H); }
      if (!calm.matches) AIR[zone.air]?.();
      if ((storm || zone.air === 'mua') && !calm.matches) {
        if (storm && Math.random() < 0.006) bolt = 0.2;
        if (bolt > 0) { g.fillStyle = `rgba(200,215,255,${bolt})`; g.fillRect(0, 0, W, H); }
        g.strokeStyle = 'rgba(190,215,255,0.28)'; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i < 46; i++) { const x = (i * 71 + t * 130) % (W + 60) - 30, y = (i * 137 + t * 900) % H; g.moveTo(x, y); g.lineTo(x + 4, y + 20); }
        g.stroke();
      }
      const pulse = 0.4 + Math.sin(t * 2.1) * 0.08;
      lightAt(38, 520, 62, '#D08CFF', pulse); lightAt(352, 520, 62, '#D08CFF', pulse);
      lightAt(195, 600, 170, '#4FC4E8', 0.16 + Math.sin(t * 1.4) * 0.05);
      for (const m of motes) {
        const y = 250 + ((m.y - 250 - t * m.v) % 594 + 594) % 594;
        lightAt(m.x + Math.sin(t * 0.8 + m.p) * 14, y, m.s * 5, '#FFE18A', 0.32 + 0.28 * Math.sin(t * 2 + m.p));
      }
    }

    // Không khí riêng của từng vùng, chỉ vẽ cho đẹp.
    const drift = (n, f) => { for (let i = 0; i < n; i++) f(i, (i * 73.7) % W, (i * 131.3) % H); };
    const AIR = {
      la: () => drift(12, (i, x, y) => { const yy = (y + t * (26 + (i % 5) * 7)) % H, xx = (x + Math.sin(t + i) * 34 + W) % W; g.save(); g.translate(xx, yy); g.rotate(t * 1.4 + i); g.globalAlpha = 0.7; g.fillStyle = i % 3 ? '#7EC85A' : '#C9E27A'; g.beginPath(); g.ellipse(0, 0, 8, 3.4, 0, 0, TAU); g.fill(); g.restore(); }),
      bui: () => drift(26, (i, x, y) => { g.globalAlpha = 0.25 + 0.2 * Math.sin(t * 2 + i); g.fillStyle = '#E8C99A'; g.fillRect((x + t * 9 * (1 + (i % 3))) % W, y, 2.5, 2.5); g.globalAlpha = 1; }),
      tro: () => drift(24, (i, x, y) => { const yy = H - ((y + t * (50 + (i % 6) * 14)) % H); g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6 + i); g.fillStyle = i % 3 ? '#FF8A3D' : '#FFE18A'; g.beginPath(); g.arc((x + Math.sin(t * 1.3 + i) * 20 + W) % W, yy, 1.6 + (i % 3), 0, TAU); g.fill(); g.globalAlpha = 1; }),
      vang: () => drift(16, (i, x, y) => { const k = Math.max(0, Math.sin(t * 1.8 + i * 1.7)); g.save(); g.translate(x, 200 + y * 0.6); g.globalAlpha = k * 0.8; g.fillStyle = '#FFE18A'; g.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? 1.6 : 7 * k + 1, a = j / 8 * TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }),
      suong: () => drift(5, (i, x) => lightAt((x * 1.7 + t * (8 + i * 3)) % (W + 240) - 120, 600 - i * 46, 130, i % 2 ? '#8E7BD8' : '#6FD0C8', 0.16)),
      tuyet: () => drift(38, (i, x, y) => { g.globalAlpha = 0.75; g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc((x + Math.sin(t * 0.9 + i) * 24 + W) % W, (y + t * (34 + (i % 5) * 13)) % H, 1.3 + (i % 3) * 0.9, 0, TAU); g.fill(); g.globalAlpha = 1; }),
      sao: () => drift(30, (i, x, y) => { g.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * 1.1 + i)); g.fillStyle = i % 4 ? '#FFFFFF' : '#C8B4FF'; g.beginPath(); g.arc(x, y * 0.62, 1 + (i % 3) * 0.7, 0, TAU); g.fill(); g.globalAlpha = 1; })
    };

    function telegraph(b) {
      const a = b.foe.atk;
      if (!a || a.grade) return;
      const left = a.wind - a.t, win = DM.battle.windowOf(b, a.kind), perfect = DM.battle.perfectWindow(b);
      const open = left <= win, sweet = left <= perfect, guard = a.kind === 'g';
      const c = sweet ? '#FFE18A' : guard ? '#5CC4FF' : '#FF7A45', y = 528;
      // Vòng ngoài co lại; chạm vòng trong là lúc đòn trúng.
      const radius = (s) => 44 + s * 118;
      g.lineWidth = Math.max(4, perfect * 118); g.strokeStyle = 'rgba(255,225,138,0.32)';
      g.beginPath(); g.arc(FX, y, radius(perfect / 2), 0, TAU); g.stroke();
      g.lineWidth = open ? 8 : 5; g.strokeStyle = c;
      g.beginPath(); g.arc(FX, y, radius(left), 0, TAU); g.stroke();
      if (open) lightAt(FX, y, 110, c, 0.35);
      const s = 1 + (open ? 0.18 + Math.sin(t * 30) * 0.05 : 0);
      g.save(); g.translate(FX, 404); g.scale(s, s);
      g.fillStyle = guard ? '#1E5FA8' : '#B23A1E'; g.strokeStyle = c; g.lineWidth = 3;
      g.beginPath(); g.roundRect(-38, -19, 76, 38, 19); g.fill(); g.stroke();
      label(guard ? 'ĐỠ' : 'NÉ', 0, 8, 23, '#FFFFFF', 3);
      g.restore();
    }

    function bar(x, y, w, h, value, ghost, colors) {
      g.fillStyle = 'rgba(8,12,30,0.88)'; g.beginPath(); g.roundRect(x - 2, y - 2, w + 4, h + 4, h / 2 + 2); g.fill();
      const fill = (v, style) => { if (v <= 0.004) return; g.fillStyle = style; g.beginPath(); g.roundRect(x, y, Math.max(h, w * clamp(v)), h, h / 2); g.fill(); };
      fill(ghost, 'rgba(255,240,200,0.75)');
      const grad = g.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, colors[0]); grad.addColorStop(1, colors[1]);
      fill(value, grad);
      g.fillStyle = 'rgba(255,255,255,0.25)'; if (value > 0.05) { g.beginPath(); g.roundRect(x + 4, y + 2, Math.max(2, w * clamp(value) - 8), 3, 2); g.fill(); }
    }

    function hud(b) {
      const f = b.foe, line = (str, x, align, size = 13) => { g.font = `700 ${size}px "Be Vietnam Pro", "Segoe UI", sans-serif`; g.textAlign = align; g.fillStyle = '#F2F6FF'; g.fillText(str, x, 96); };
      g.shadowColor = '#150a30'; g.shadowBlur = 4;
      line(DM.byId(DM.HEROES, b.hero).name, 16, 'left'); line(Math.ceil(b.hp) + (b.shield >= 1 ? ` +${Math.round(b.shield)}` : ''), 188, 'right');
      line(f.name, 202, 'left', f.name.length > 14 ? 11 : 13); line(Math.ceil(f.hp), 374, 'right');
      g.shadowBlur = 0;
      const low = b.hp / b.maxHp < 0.3;
      bar(18, 104, 168, 12, b.hp / b.maxHp, hero.hp, low ? ['#D8333F', '#FF8E7A'] : ['#2FA866', '#9BF0A8']);
      if (b.shield >= 1) { g.fillStyle = 'rgba(143,196,255,0.9)'; g.beginPath(); g.roundRect(18, 119, 168 * clamp(b.shield / b.maxHp), 4, 2); g.fill(); }
      bar(204, 104, 168, 12, f.hp / f.maxHp, foe.hp, ['#D8333F', '#FF9C6B']);
      if (f.sh >= 1) { g.fillStyle = 'rgba(200,170,255,0.95)'; g.beginPath(); g.roundRect(204, 104, 168 * clamp(f.sh / f.shMax), 12, 6); g.fill(); }
      const marks = [[b.haste, '💨'], [b.might, '😤'], [b.weak, '☁️'], [b.vul, '🔱'], [b.slow, '❄️'], [b.dot.t, b.hero === 'moc' ? '🌵' : '🔥'], [b.venom.t, '☠️']].filter((m) => m[0] > 0);
      marks.forEach((m, i) => { g.font = '15px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(m[1], FX + (i - (marks.length - 1) / 2) * 24, 647); });
      bar(204, 122, 168, 5, f.stun > 0 ? f.stun / 4.3 : f.brk / f.breakMax, 0, ['#E9BC5B', '#FFF0B8']);
      if (b.combo > 1) {
        const s = 1 + clamp(hero.guard + hero.dodge) * 0.18;
        g.save(); g.translate(64, 236); g.scale(s, s);
        label('x' + b.combo, 0, 0, 44, b.combo >= 10 ? '#FFB347' : '#FFE18A', 7);
        label(`+${Math.round((DM.battle.comboBonus(b) - 1) * 100)}% sát thương`, 4, 22, 13, '#FFFFFF', 4);
        g.restore();
      }
      if (low && b.mode === 'fight') { const v = g.createRadialGradient(W / 2, H / 2, 240, W / 2, H / 2, 520); v.addColorStop(0, 'rgba(220,20,40,0)'); v.addColorStop(1, `rgba(220,20,40,${0.4 + Math.sin(t * 6) * 0.12})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    }

    function cinematic() {
      const k = clamp(cine.t / CINE), a = clamp(cine.t * 8) * (cine.boom ? clamp(1 - (cine.t - CINE) * 5) : 1);
      if (a <= 0) return;
      g.save(); g.globalAlpha = a;
      g.fillStyle = 'rgba(6,6,22,0.72)'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, 400); g.rotate(-0.12);
      g.fillStyle = cine.color; g.globalAlpha = a * 0.85; g.fillRect(-300, -112, 600, 224);
      g.fillStyle = '#141030'; g.globalAlpha = a; g.fillRect(-300, -102, 600, 204);
      g.globalAlpha = a * 0.5; g.fillStyle = cine.color;
      for (let i = 0; i < 16; i++) { const y = -96 + i * 13, x = ((i * 97 + cine.t * 1500) % 760) - 380; g.fillRect(x, y, 120, 3); }
      g.restore();
      const sp = sprite('hero-' + cine.hero), slide = 1 - Math.pow(1 - clamp(k * 2.2), 3);
      drawSprite(sp, -80 + slide * 185 + k * 12, 560, 290, 330);
      g.textAlign = 'center';
      label(cine.name, 262, 420 - (1 - slide) * 40, 34, '#FFFFFF', 8);
      g.restore();
    }

    function draw(dt, b, frozen) {
      t += dt;
      const ease = (o, k, rate) => { o[k] = Math.max(0, o[k] - dt * rate); };
      ease(hero, 'lunge', 5.5); ease(hero, 'white', 1); ease(hero, 'guard', 4); ease(hero, 'dodge', 3); ease(foe, 'strike', 4.5); ease(foe, 'white', 1); ease(pet, 'lunge', 5);
      hero.back *= Math.pow(0.002, dt); foe.back *= Math.pow(0.002, dt);
      foe.enter = Math.min(1, foe.enter + dt * 2.6);
      if (foe.dead) foe.dead = Math.min(1, foe.dead + dt * 1.8);
      if (b) { const follow = (o, v) => { o.hp = v > o.hp ? v : Math.max(v, o.hp - dt * 0.45); }; follow(hero, b.hp / b.maxHp); follow(foe, b.foe.hp / b.foe.maxHp); }
      shake = Math.max(0, shake - dt * 42); flash = Math.max(0, flash - dt * 1.9); bolt = Math.max(0, bolt - dt);

      g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.save();
      if (shake) g.translate(rand(-shake, shake) * 0.6, rand(-shake, shake) * 0.6);
      backdrop(b);

      const heroId = b ? b.hero : DM.net.team().hero, petId = b ? b.pet : DM.net.team().pet;
      const swing = Math.sin(clamp(hero.lunge) * Math.PI), breath = Math.sin(t * 3) * 0.013;
      const hx = HX + swing * 46 - hero.back - Math.sin(hero.dodge * Math.PI) * 52, hy = GROUND - Math.sin(hero.dodge * Math.PI) * 20;
      const dead = b && b.mode === 'dead';
      shadow(hx, 58); shadow(38 + pet.lunge * 20, 30, 0.4);
      if (b && !(foe.dead >= 1)) shadow(FX, b.foe.boss ? 82 : 66);

      if (b && foe.dead < 1) {
        const f = b.foe, whale = f.art === 'ca', big = f.boss ? 1.2 : b.elite ? 1.12 : 1, a = f.atk, p = a ? clamp(a.t / a.wind) : 0;
        const strike = Math.sin(foe.strike * Math.PI), stun = f.stun > 0;
        const x = FX + (1 - Math.pow(foe.enter, 0.5)) * 170 + p * p * 15 - strike * 78 + foe.back + (stun ? Math.sin(t * 22) * 2 : 0);
        const y = GROUND - (whale ? 34 + Math.sin(t * 2) * 9 : Math.abs(Math.sin(t * 2.4)) * 3);
        if (b.elite || f.boss) lightAt(x, 540, 130, f.phase === 2 ? '#FF3B4E' : '#C58CFF', 0.32 + Math.sin(t * 5) * 0.08);
        drawSprite(sprite(f.src, f.hue), x, y, (whale ? 170 : 164) * big, 180 * big, {
          rot: (stun ? Math.sin(t * 5) * 0.07 : 0) + p * 0.05 - strike * 0.14 + foe.dead * 0.5,
          sx: 1 + p * 0.05 - breath, sy: (1 - p * 0.06 + breath) * (1 - foe.dead * 0.4), alpha: 1 - foe.dead, white: foe.white + (foe.dead ? 0.05 : 0)
        });
        if (stun) for (let i = 0; i < 4; i++) { const q = t * 4 + i * TAU / 4; label('★', x + Math.cos(q) * 50, 432 + Math.sin(q) * 12, 20, '#FFE18A', 3); }
        if (f.burn > 0 || b.boons.fire) if (Math.random() < 0.3) add({ x: x + rand(-46, 46), y: rand(540, 620), vx: rand(-10, 10), vy: rand(-90, -40), color: Math.random() < 0.5 ? '#FF7A45' : '#FFD25E', s: rand(3, 6), life: 0.6 });
      }

      const cat = Math.sin(clamp(pet.lunge) * Math.PI);
      drawSprite(sprite('pet-' + petId), 40 + cat * 70, GROUND + 6 - cat * 34 - Math.abs(Math.sin(t * 2.7)) * 4, 74, 68, { rot: cat * 0.25 });
      if (hero.dodge > 0) for (let i = 1; i < 4; i++) drawSprite(sprite('hero-' + heroId), hx + i * 16, hy, 158, 180, { alpha: hero.dodge * 0.22 / i });
      if (!dead) fx.halo(hx, hy, DM.byId(DM.HEROES, heroId).color, t, b && b.charge >= 100 ? 1 : 0.7);
      drawSprite(sprite('hero-' + heroId), hx, hy, 158, 180, { rot: swing * 0.13 - hero.back * 0.006 + (dead ? -0.5 : 0), sx: 1 - breath, sy: 1 + breath, alpha: dead ? 0.55 : 1, white: hero.white });
      if (b && (hero.guard > 0 || b.safe > 0 || b.shield >= 1)) {
        const k = Math.max(hero.guard, b.safe > 0 ? 0.7 : 0.22);
        g.globalAlpha = k; g.strokeStyle = b.safe > 0 ? '#FFFFFF' : '#8FD4FF'; g.lineWidth = 4; g.fillStyle = 'rgba(120,200,255,0.18)';
        g.beginPath(); g.ellipse(hx + 6, 542, 84, 100, 0, 0, TAU); g.fill(); g.stroke(); g.globalAlpha = 1;
      }
      if (b && b.charge >= 100) lightAt(hx, 560, 120, b.kit.color, 0.28 + Math.sin(t * 7) * 0.1);

      if (b && b.mode === 'fight' && !frozen) telegraph(b);

      fx.draw(dt);
      arcs = arcs.filter((a) => (a.life -= dt) > 0);
      for (const a of arcs) {
        const k = a.life / a.max; g.save(); g.translate(a.x, a.y); g.rotate(a.rot); g.scale(a.flip, 1); g.globalAlpha = k; g.strokeStyle = a.color; g.lineCap = 'round'; g.lineWidth = 12 * k + 2;
        g.beginPath(); g.arc(0, 0, a.size, -1.2 + (1 - k), 0.5 + (1 - k)); g.stroke(); g.restore();
      }
      rings = rings.filter((r) => (r.life -= dt) > 0);
      for (const r of rings) { const k = r.life / r.max; g.globalAlpha = k; g.strokeStyle = r.color; g.lineWidth = r.w * k + 1; g.beginPath(); g.arc(r.x, r.y, r.to * (1 - k * k), 0, TAU); g.stroke(); }
      g.globalAlpha = 1;
      parts = parts.filter((p) => (p.life -= dt) > 0);
      for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = p.life / p.max; g.globalAlpha = k; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.s * (0.4 + k * 0.6), 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      texts = texts.filter((x) => (x.life -= dt) > 0);
      for (const x of texts) {
        const k = 1 - x.life / x.max, pop = k < 0.15 ? 0.6 + k * 4 : 1.2 - Math.min(0.2, (k - 0.15) * 1.5);
        g.save(); g.globalAlpha = clamp((1 - k) * 2.5); g.translate(clamp(x.x, 56, 334), x.y - k * 46); g.scale(pop, pop); label(String(x.str), 0, 0, x.size, x.color); g.restore();
      }
      g.restore();

      if (b) hud(b);
      if (banner) {
        banner.life -= dt;
        if (banner.life <= 0) banner = null;
        else { const k = 1 - banner.life / banner.max, a = clamp(Math.min(k * 7, (1 - k) * 5)); g.save(); g.globalAlpha = a; g.translate(W / 2, 316 - (1 - a) * 16); const q = g.createLinearGradient(-195, 0, 195, 0); q.addColorStop(0, 'rgba(12,8,36,0)'); q.addColorStop(0.5, 'rgba(12,8,36,0.8)'); q.addColorStop(1, 'rgba(12,8,36,0)'); g.fillStyle = q; g.fillRect(-195, -46, 390, 76); label(banner.sub, 0, -22, 14, '#FFFFFF', 4); label(banner.str, 0, 14, 34, banner.color, 7); g.restore(); }
      }
      if (flash > 0) { g.globalAlpha = clamp(flash); g.fillStyle = flashColor; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      if (cine) {
        cinematic();
        cine.t += dt;
        if (!cine.boom && cine.t >= CINE) { cine.boom = true; boom(); }
        if (cine.t > CINE + 0.25) cine = null;
      }
    }

    return { at: (floor) => { place = floor; }, draw, ult, on: (e, b) => { who = b; if (on[e.k]) on[e.k](e, b); }, charging: () => !!cine && !cine.boom };
  };
})();