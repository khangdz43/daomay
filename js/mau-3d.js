// Mẫu 3D: cây cối, nhà cửa, đàn gà và sân khấu nhỏ. Anh hùng ở nhan-vat-3d.js, con vật ở con-vat-3d.js. Mọi mẫu nhìn về hướng +z, đơn vị là mét.
DM.m3 = (() => {
  const { hero } = DM.hero3, { pet } = DM.pet3, { mesh, shade, blend } = DM.g3, { sin, cos, PI, max, min, abs } = Math;
  const SKIN = '#E8B48C', DARK = '#1E1418', WOOD = '#7A5233', STEEL = '#C3CCD8', GOLD = '#E9B53C';

  /* ---------- Cây cối ---------- */
  const bark = (k) => blend('#4E3826', '#7D6148', k), pick = (...l) => (r) => l[Math.floor(r * l.length)];
  function tree(name, H, R, leaf, trunk = bark, n = 60) {
    mesh(name, (b) => {
      const top = [0.25, H * 0.62, 0.1]; b.tube([[0, -0.4, 0], [0.05, H * 0.2, 0], [0.18, H * 0.42, 0.05], top], [0.24, 0.12], 8, trunk);
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; b.tube([[0.12, H * 0.36 + i * 0.12, 0.03], [sin(a) * R * 0.4, H * 0.6, cos(a) * R * 0.4], [sin(a) * R * 0.68, H * 0.7 + i * 0.1, cos(a) * R * 0.68]], [0.085, 0.03], 5, trunk); }
      b.leaves(0.1, H * 0.86, 0, R * 0.72, R * 0.55, R * 0.72, n * 3, 0.27, leaf); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + 0.4; b.leaves(sin(a) * R * 0.62, H * (0.68 + 0.05 * (i % 2)), cos(a) * R * 0.62, R * 0.5, R * 0.4, R * 0.5, Math.round(n * 1.6), 0.26, leaf); }
    }, { seed: name.length * 31, far: 95 });
  }
  tree('cay', 4.6, 2, pick('#3F7F2E', '#4F9636', '#356F2A', '#69A83E')); tree('cay2', 5.4, 1.8, pick('#5C8F35', '#7FAE45', '#4A7D30', '#9BBF55')); tree('phuong', 4.4, 2.4, pick('#E23A1C', '#F2572A', '#C92A18', '#E23A1C', '#5C9A3A', '#4B8433'));

  // Cây cổ thụ: rễ nổi, thân nhiều múi, rễ phụ buông xuống, tán dày. Dùng cho cây đa giữa làng và cây lớn ở nông trại.
  mesh('co-thu', (b) => {
    const c = (k) => blend('#4B3728', '#8A6E54', k);
    b.tube([[0, -0.5, 0], [0.1, 1.2, 0.05], [-0.05, 2.6, 0], [0.15, 4, 0.1]], (k) => 1.05 - 0.5 * k, 16, c);
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.2, l = 1.7 + b.rand() * 1.3; b.tube([[sin(a) * 0.35, 2.4 + b.rand(), cos(a) * 0.35], [sin(a) * 0.86, 0.75, cos(a) * 0.86], [sin(a + 0.15) * l * 0.75, 0.16, cos(a + 0.15) * l * 0.75], [sin(a + 0.3) * l * 1.25, -0.25, cos(a + 0.3) * l * 1.25]], [0.24, 0.13], 7, c); }
    const leaf = pick('#2F6B26', '#3E7F2E', '#52953A', '#2A5F24', '#6DA544'), crown = [[0, 8.2, 0, 2.6]];
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, q = 2.6 + (i % 3) * 0.75, h = 5.3 + (i % 2) * 1.2 + b.rand() * 0.5, e = [sin(a) * q, h, cos(a) * q], m = [sin(a) * q * 0.45, 4.4 + (i % 2) * 0.5, cos(a) * q * 0.45]; b.tube([[0.05, 3 + (i % 3) * 0.3, 0.05], m, e], [0.34, 0.1], 8, c); crown.push([e[0], e[1] + 0.5, e[2], 1.75]); for (let j = 0; j < 2; j++) { const u = a + (j ? 0.45 : -0.45); b.tube([m, [sin(u) * q * 1.15, h + 0.6, cos(u) * q * 1.15]], [0.13, 0.04], 5, c); crown.push([sin(u) * q * 1.25, h + 0.7, cos(u) * q * 1.25, 1.25]); }
      for (let j = 0; j < 2; j++) { const u = a + b.rand() * 0.6 - 0.3, w = q * (0.6 + b.rand() * 0.45), g = 2 + b.rand() * 3, y = b.rand() * 0.5 - 0.25; b.tube([[sin(u) * w, h, cos(u) * w], [sin(u) * w + y, (h + g) / 2, cos(u) * w - y], [sin(u) * w, g, cos(u) * w * 1.02]], [0.035, 0.018], 4, '#8A7258', (k) => k * 0.8); } }
    for (const [x, y, z, r] of crown) b.leaves(x, y, z, r, r * 0.72, r, Math.round(r * r * 52), 0.34, leaf, 0.8);
  }, { seed: 11 });
  mesh('tre', (b) => { for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.16 + 0.055 * i, x = sin(a) * r, z = cos(a) * r, h = 5.2 + b.rand() * 2.6, q = 0.25 + b.rand() * 0.5, P = (k) => [x + sin(a) * q * k * k * 2.2, h * k - 0.2, z + cos(a) * q * k * k * 2.2]; b.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(P), [0.055, 0.02], 6, (k) => ((k * 5) % 1 < 0.05 ? '#C9C77A' : blend('#5E8F3A', '#9BB85A', k)), (k) => k * k * 1.6); for (const k of [0.62, 0.76, 0.9, 1]) { const p = P(k); b.leaves(p[0], p[1], p[2], 0.6, 0.36, 0.6, 20, 0.28, pick('#6FA03E', '#8FBC52', '#5A8C36'), 1.8); } } }, { seed: 4, far: 95 });
  mesh('cau', (b) => { b.tube([[0, -0.3, 0], [0.08, 2.4, 0], [0.02, 4.6, 0.05], [0.05, 6, 0]], [0.13, 0.085], 9, (k) => ((k * 14) % 1 < 0.2 ? '#8F8674' : '#B7AD98'), (k) => k * 0.6); b.tube([[0.05, 5.9, 0], [0.05, 6.7, 0]], [0.12, 0.07], 8, '#6FA046', 0.6); for (let i = 0; i < 11; i++) b.frond(0.05, 6.6, 0, i * 2.4, { len: 2, rise: 0.75 - (i % 3) * 0.22, drop: 1.1, width: 0.62, c: i % 2 ? '#4C8F35' : '#62A542', seg: 13, split: true, w: 1.2 }); b.leaves(0.05, 5.85, 0, 0.32, 0.25, 0.32, 24, 0.11, '#D98A2C', 0.6); }, { seed: 9, far: 95 });
  mesh('chuoi', (b) => { for (const [x, z, h, a0] of [[0, 0, 2.3, 0], [0.7, 0.4, 1.5, 1], [-0.5, 0.6, 1.1, 2]]) { b.tube([[x, -0.2, z], [x, h, z]], [0.17 * h / 2.3 + 0.03, 0.09], 9, (k) => blend('#8A9A4C', '#B5C26A', k)); for (let i = 0; i < 7; i++) b.frond(x, h - 0.1, z, a0 + i * 2.4, { len: 1.05 + h * 0.4, rise: 1.15 - i * 0.09, drop: 1.25, width: 0.34, c: i % 2 ? '#5FA53C' : '#7DBB4C', seg: 7, w: 1 }); } b.tube([[0.1, 2.2, 0.1], [0.5, 2.1, 0.4], [0.62, 1.6, 0.5]], [0.05, 0.03], 6, '#7F9A44'); for (let i = 0; i < 18; i++) { const a = i * 1.05, y = 1.95 - Math.floor(i / 6) * 0.15; b.at({ x: 0.58 + sin(a) * 0.12, y, z: 0.47 + cos(a) * 0.12, ry: a, rx: 0.7 }, () => b.ball(0, 0, 0, 0.035, 0.1, 0.035, i < 9 ? '#F2D13C' : '#C9C93C', 6)); } b.ball(0.62, 1.42, 0.5, 0.07, 0.15, 0.07, '#8A2F4A', 8); }, { seed: 5, far: 80 });
  mesh('co', (b) => { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.03 + i * 0.022, h = 0.16 + b.rand() * 0.2, x = sin(a) * r, z = cos(a) * r, c = shade(pick('#5C9438', '#74A844', '#4E8432')(b.rand()), 1), d = 0.02; b.vert([x - d, 0, z], [0, 1, 0], shade(c, 0.6), 0); b.vert([x + d, 0, z], [0, 1, 0], shade(c, 0.6), 0); b.vert([x + sin(a) * 0.09, h, z + cos(a) * 0.09], [0, 1, 0], shade(c, 1.15), 1); } }, { soft: true, far: 34 });
  mesh('hoa', (b) => { for (let i = 0; i < 5; i++) { const a = i * 2.4, x = sin(a) * 0.14, z = cos(a) * 0.14, h = 0.2 + b.rand() * 0.16, c = pick('#FFFFFF', '#FFD84A', '#F28AB0', '#B58CF0', '#FF7A5C')(b.rand()); b.tube([[x, 0, z], [x, h, z]], [0.008, 0.006], 3, '#4E8432', (k) => k); for (let j = 0; j < 5; j++) { const u = j / 5 * PI * 2; b.vert([x, h, z], [0, 1, 0], DM.g3.rgb(c), 1); b.vert([x + sin(u) * 0.055, h + 0.02, z + cos(u) * 0.055], [0, 1, 0], DM.g3.rgb(c), 1); b.vert([x + sin(u + 0.9) * 0.055, h + 0.02, z + cos(u + 0.9) * 0.055], [0, 1, 0], DM.g3.rgb(c), 1); } b.ball(x, h + 0.012, z, 0.018, 0.012, 0.018, '#F2B02C', 6); } }, { soft: true, far: 38, seed: 8 });
  mesh('da', (b) => { const n = 9, P = (i, j) => { const u = i / 6 * PI, a = (j % n) / n * PI * 2, k = 0.82 + 0.3 * abs(sin(i * 12.9 + (j % n) * 78.2) * 43758.5 % 1); return [sin(u) * sin(a) * k, -cos(u) * 0.66 * k + 0.3, sin(u) * cos(a) * k]; }; for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) b.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), shade(i > 3 ? '#8E927C' : '#837D74', 0.88 + b.rand() * 0.25)); }, { far: 80 });
  mesh('lua', (b) => { for (let i = 0; i < 9; i++) b.frond(sin(i * 2.4) * 0.06, 0, cos(i * 2.4) * 0.06, i * 2.4, { len: 0.34, rise: 2.2, drop: 1.4, width: 0.018, c: i % 3 ? '#9DBB3C' : '#D9BE45', seg: 4, w: 1.4 }); }, { soft: true, far: 60 });
  mesh('sen', (b) => { b.lathe(0, 0.02, 0, [[0, 0.02], [0.42, 0], [0.48, 0.05]], 14, (k) => blend('#6FAF52', '#3F8740', k)); }, { far: 60 });
  mesh('hoa-sen', (b) => { b.tube([[0, -0.3, 0], [0, 0.35, 0]], [0.018, 0.015], 5, '#5C9438'); for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) b.at({ x: 0, y: 0.35, z: 0, ry: i / 8 * PI * 2 + r * 0.4 }, () => b.at({ x: sin(i / 8 * 6.283 + r * 0.4) * 0.05, y: 0.35, z: cos(i / 8 * 6.283 + r * 0.4) * 0.05, ry: i / 8 * 6.283 + r * 0.4, rx: r ? 0.35 : 0.85 }, () => b.lathe(0, 0, 0, [[0.02, 0], [0.065, 0.12], [0, 0.24]], 6, (k) => blend('#FFE3EC', '#F27AA5', k), { sz: 0.35 }))); b.cyl(0, 0.36, 0, 0.03, 0.055, 0.08, 8, '#F2D13C'); }, { far: 60 });

  /* ---------- Cây trồng ---------- */
  mesh('mam', (b) => { for (const a of [0.3, 3.4, 1.9]) b.frond(0, 0.05, 0, a, { len: 0.14, rise: 1.2, drop: 0.8, width: 0.035, c: '#7CC04A', seg: 4, w: 0.4 }); b.tube([[0, -0.02, 0], [0, 0.08, 0]], [0.01, 0.008], 4, '#9BCB62'); }, { soft: true });
  const tomato = (ripe) => (b) => { b.tube([[0.05, 0, 0], [0.05, 1.05, 0]], [0.018, 0.015], 5, '#A07C4A'); b.tube([[0, 0, 0], [0.03, 0.5, 0.02], [0, 0.95, 0]], [0.02, 0.01], 5, '#5C8F35', 0.1); for (let i = 0; i < 5; i++) b.leaves(sin(i * 2.4) * 0.12, 0.25 + i * 0.17, cos(i * 2.4) * 0.12, 0.23, 0.15, 0.23, 26, 0.1, pick('#3F8A32', '#55A03C', '#347428'), 0.5); if (ripe !== null) for (let i = 0; i < 8; i++) { const a = i * 2.4, y = 0.22 + i * 0.09; b.ball(sin(a) * 0.23, y, cos(a) * 0.23, 0.066, 0.06, 0.066, ripe ? (i % 5 ? '#E0281C' : '#F0702C') : '#9BC04A', 9); b.ball(sin(a) * 0.23, y + 0.06, cos(a) * 0.23, 0.028, 0.01, 0.028, '#3F7A2C', 5); } };
  mesh('ca-chua-0', tomato(null)); mesh('ca-chua-1', tomato(true));
  const potato = (ripe) => (b) => { for (let i = 0; i < 6; i++) { const a = i * 2.4, r = i ? 0.14 : 0; b.leaves(sin(a) * r, 0.24 + (i % 2) * 0.09, cos(a) * r, 0.2, 0.17, 0.2, 26, 0.115, pick('#4E8F3A', '#66A84A', '#3D7A30'), 0.4); } if (ripe) { for (let i = 0; i < 5; i++) { const a = i * 1.3; b.ball(sin(a) * 0.3, 0.05, cos(a) * 0.3, 0.095, 0.065, 0.075, i % 2 ? '#D9A860' : '#C9964E', 9); } for (let i = 0; i < 4; i++) { const a = i * 1.7; b.ball(sin(a) * 0.14, 0.5, cos(a) * 0.14, 0.035, 0.02, 0.035, '#FFFFFF', 6); b.ball(sin(a) * 0.14, 0.515, cos(a) * 0.14, 0.012, 0.012, 0.012, '#F2D13C', 5); } } };
  mesh('khoai-tay-0', potato(false)); mesh('khoai-tay-1', potato(true));
  const corn = (ripe) => (b) => { b.tube([[0, 0, 0], [0.02, 0.8, 0], [0, 1.6, 0.02]], [0.035, 0.016], 7, '#86A84C', (k) => k * 0.5); for (let i = 0; i < 9; i++) b.frond(0, 0.18 + i * 0.145, 0, i * 2.75, { len: 0.62 - abs(i - 4) * 0.045, rise: 1.25, drop: 1.75, width: 0.05, c: i % 2 ? '#5E9A38' : '#78B047', seg: 7, w: 0.7 }); for (let i = 0; i < 7; i++) b.tube([[0, 1.55, 0], [sin(i * 2.4) * 0.1, 1.82, cos(i * 2.4) * 0.1]], [0.012, 0.01], 3, '#D9C070', 0.5); if (ripe) for (const [a, y] of [[0.5, 0.72], [3.4, 0.92]]) b.at({ x: sin(a) * 0.07, y, z: cos(a) * 0.07, ry: a, rx: 0.42 }, () => { b.lathe(0, 0, 0, [[0.03, 0], [0.066, 0.08], [0.062, 0.24], [0, 0.36]], 9, (k, u) => (((u * 9) | 0) % 2 ? '#F7C92C' : '#FFDC55')); for (const u of [0, 2.1, 4.2]) b.frond(0, 0, 0, u, { len: 0.12, rise: 2.6, drop: 0.8, width: 0.05, c: '#9BC05A', seg: 4, w: 0 }); b.tube([[0, 0.34, 0], [0.02, 0.44, 0.02]], [0.02, 0.008], 4, '#8A4A22'); }); };
  mesh('ngo-0', corn(false)); mesh('ngo-1', corn(true));
  mesh('luong', (b) => { for (const s of [1, -1]) { b.box(0, -0.1, s * 0.86, 1.86, 0.3, 0.12, '#8A6234'); b.box(s * 0.86, -0.1, 0, 0.12, 0.3, 1.6, '#7A5028'); } b.box(0, -0.1, 0, 1.6, 0.2, 1.6, '#5A3A22'); const y = 0.12; for (let i = 0; i < 12; i++) { const z0 = -0.74 + i * 0.1235, h = (k) => y + 0.075 * (0.5 - 0.5 * cos(k * PI * 2 / 4)); for (let j = 0; j < 6; j++) { const x0 = -0.72 + j * 0.24, c = shade('#6B4326', 0.82 + b.rand() * 0.32); b.quad([x0, h(i), z0], [x0, h(i + 1), z0 + 0.1235], [x0 + 0.24, h(i + 1) + 0.008, z0 + 0.1235], [x0 + 0.24, h(i), z0], c); } } });
  // Biển mở ô đất: dấu cộng vàng lớn trên cọc gỗ.
  mesh('bien-mo', (b) => { b.cyl(0, 0, 0, 0.07, 0.055, 0.95, 8, WOOD); b.at({ x: 0, y: 1.42, z: 0, rx: PI / 2 }, () => { b.lathe(0, -0.06, 0, [[0, 0], [0.56, 0], [0.6, 0.03], [0.6, 0.09], [0.56, 0.12], [0, 0.12]], 28, '#2F9E54'); b.lathe(0, 0.055, 0, [[0.5, 0], [0.56, 0.02], [0.5, 0.03]], 28, '#FFE9A6'); }); b.box(0, 1.33, 0.09, 0.66, 0.18, 0.08, '#FFD94A'); b.box(0, 1.09, 0.09, 0.18, 0.66, 0.08, '#FFD94A'); });
  mesh('coc', (b) => { for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) b.cyl(x, 0, z, 0.035, 0.03, 0.38, 6, WOOD); for (const s of [1, -1]) { b.tube([[-0.8, 0.3, s * 0.8], [0, 0.26, s * 0.8], [0.8, 0.3, s * 0.8]], [0.01, 0.01], 4, '#D9C9A0'); b.tube([[s * 0.8, 0.3, -0.8], [s * 0.8, 0.26, 0], [s * 0.8, 0.3, 0.8]], [0.01, 0.01], 4, '#D9C9A0'); } });

  /* ---------- Nhà cửa ---------- */
  const TILE = '#A9482F', WALL = '#EAD9B4', POST = '#6A3426';
  const lattice = (b, x, y, z, w, h) => { b.box(x, y, z, w, h, 0.06, '#3A2018'); for (let i = 1; i < 5; i++) b.box(x - w / 2 + (w * i) / 5, y, z + 0.035, 0.035, h, 0.03, '#A8743C'); for (let i = 1; i < 4; i++) b.box(x, y + (h * i) / 4, z + 0.035, w, 0.035, 0.03, '#A8743C'); };
  mesh('nha', (b) => { b.box(0, -1.2, 0, 5.4, 1.5, 4.4, '#9A9284'); b.box(0, 0.3, -0.3, 4.6, 2.3, 3.2, WALL); b.box(0, 0.3, 1.32, 1.1, 1.8, 0.06, '#5B2F1E'); b.box(-0.27, 0.35, 1.36, 0.48, 1.7, 0.04, '#7A4228'); b.box(0.27, 0.35, 1.36, 0.48, 1.7, 0.04, '#7A4228'); for (const x of [-1.5, 1.5]) lattice(b, x, 0.95, 1.33, 0.95, 0.95); for (const x of [-2.4, -0.85, 0.85, 2.4]) b.cyl(x, 0.3, 1.95, 0.1, 0.09, 2.2, 8, POST); b.box(0, 2.42, 1.95, 5.1, 0.16, 0.16, POST); b.roof(0, 2.5, 0.1, 6.4, 5.2, 1.9, { c: TILE, up: 0.35 }); b.box(0, -0.4, 2.45, 1.6, 0.5, 0.6, '#8B8375'); for (const x of [-1.7, 1.7]) { b.lathe(x, 0.3, 2.05, [[0.1, 0], [0.18, 0.12], [0.14, 0.26], [0.16, 0.3]], 9, '#A85A34'); b.leaves(x, 0.75, 2.05, 0.24, 0.24, 0.24, 26, 0.1, '#4E8F3A', 0.3); } }, { far: 130 });
  // Nhà tranh vách đất, mái rơm dày.
  mesh('nha-tranh', (b) => { b.box(0, -1, 0, 6, 1.2, 4.6, '#8B7A60'); b.box(0, 0.2, 0, 5, 2.1, 3.4, '#C9A877'); for (const x of [-2.5, -0.9, 0.9, 2.5]) b.cyl(x, 0.2, 1.95, 0.09, 0.08, 2.1, 7, '#6B4A2C'); b.box(0, 0.2, 1.72, 1.1, 1.75, 0.06, '#4A3020'); lattice(b, -1.7, 0.95, 1.72, 0.85, 0.75); lattice(b, 1.7, 0.95, 1.72, 0.85, 0.75); b.roof(0, 2.15, 0, 6.6, 5.4, 2.3, { c: '#C2A05A', up: -0.05, thick: 0.34, top: 4.2, n: 22 }); for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, x = (b.rand() - 0.5) * 6.4; b.tube([[x, 2.12, s * 2.72], [x + 0.03, 1.72 + b.rand() * 0.12, s * 2.8]], [0.03, 0.01], 3, shade('#C9A95F', 0.75 + b.rand() * 0.4)); } }, { far: 130 });
  mesh('dinh', (b) => { b.box(0, -1, 0, 9.6, 1.6, 6.8, '#A59C8C'); b.box(0, 0.55, 0, 8.8, 0.25, 6, '#8E3B28'); b.box(0, 0.8, -0.8, 7, 2.7, 3.6, '#8A3A28'); b.box(0, 0.8, 1.03, 1.7, 2.2, 0.08, '#4A1E16'); for (const x of [-2.4, 2.4]) lattice(b, x, 1.35, 1.03, 1.8, 1.4); for (const z of [2.5, -2.6]) for (const x of [-4, -2.4, -0.9, 0.9, 2.4, 4]) { b.cyl(x, 0.8, z, 0.16, 0.15, 2.8, 10, '#A5241C'); b.cyl(x, 0.8, z, 0.24, 0.2, 0.16, 10, '#8B8375'); } b.box(0, 3.35, 0, 9, 0.28, 6, '#C98A2C'); b.roof(0, 3.55, 0, 11.4, 8.4, 2.6, { c: '#9C3B26', up: 0.95, top: 6 }); for (const s of [1, -1]) b.tube([[s * 2.9, 6.2, 0], [s * 3.5, 6.6, 0], [s * 3.3, 7.1, 0]], [0.13, 0.04], 6, GOLD); b.ball(0, 6.5, 0, 0.3, 0.3, 0.12, GOLD, 10); b.box(0, 3, 2.68, 2.6, 0.5, 0.08, '#7A1C16'); b.box(0, 3.06, 2.74, 2.3, 0.36, 0.04, GOLD); for (let i = 0; i < 3; i++) b.box(0, -0.6 + i * 0.35, 4 - i * 0.35, 3, 0.36, 0.5, '#B5AC9B'); for (const x of [-3.2, 3.2]) { b.ball(x, 2.9, 2.6, 0.22, 0.28, 0.22, '#E0301C', 10); b.cyl(x, 3.16, 2.6, 0.1, 0.1, 0.08, 8, GOLD); } }, { far: 160 });
  // Tháp Mây: bảy tầng thu nhỏ dần, đỉnh vàng.
  mesh('thap', (b) => { b.lathe(0, -1.5, 0, [[4.8, 0], [4.5, 1.7], [4.5, 1.9], [0, 1.9]], 8, '#A59C8C'); let y = 0.4; for (let i = 0; i < 6; i++) { const w = 4.6 - i * 0.55, h = 2.1 - i * 0.12; b.box(0, y, 0, w, h, w, i % 2 ? '#D8C7E8' : '#EADCF2'); for (const [a, e] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.cyl(a * w / 2, y, e * w / 2, 0.13, 0.13, h, 8, '#7A3A9C'); for (let q = 0; q < 4; q++) b.at({ ry: q * PI / 2 }, () => { if (i) { b.box(0, y + 0.45, w / 2, w * 0.3, h * 0.5, 0.06, '#FFE18A'); b.box(0, y + 0.45, w / 2 + 0.04, 0.05, h * 0.5, 0.04, '#7A3A9C'); } else { b.box(0, y, w / 2, 1.3, 1.65, 0.1, '#3E1F52'); b.box(0, y + 1.65, w / 2 + 0.02, 1.6, 0.16, 0.14, GOLD); } }); y += h; b.roof(0, y - 0.05, 0, w + 1.7, w + 1.7, 0.85, { c: '#6E3D98', up: 0.5, top: w * 0.55, n: 10 }); y += 0.5; } b.lathe(0, y + 0.2, 0, [[0.5, 0], [0.3, 0.3], [0.38, 0.5], [0.16, 0.9], [0.22, 1.1], [0, 2.4]], 12, GOLD); }, { far: 200 });
  mesh('dinh-thap', (b) => { b.lathe(0, 0, 0, [[0.001, 0], [2.2, 0], [0.001, 0.4]], 16, '#B06CFF', { w: 0.35 }); b.cyl(0, 0, 0, 0.5, 0.01, 34, 10, '#8A4CFF'); for (let i = 9; i < b.v.length; i += 10) b.v[i] = b.v[i] || max(0.001, 0.28 * (1 - b.v[i - 8] / 34)); }, { mat: 'glow', far: 260 });
  const goods = ['#E0281C', '#F2B02C', '#6FB03C', '#F28A2C', '#8A4CB0', '#F2D13C'];
  [['#D8343C', '#FFF3E0'], ['#2C7AC0', '#FFF3E0'], ['#3C9A52', '#FFF6D8']].forEach(([p, q], v) => mesh('sap-' + v, (b) => { for (const [x, z] of [[-1.3, -0.8], [1.3, -0.8], [-1.3, 0.9], [1.3, 0.9]]) b.cyl(x, -0.4, z, 0.06, 0.05, z > 0 ? 2.5 : 2.9, 6, WOOD); for (let i = 0; i < 10; i++) { const x = -1.55 + i * 0.31, c = i % 2 ? p : q; b.quad([x, 2.55, -1.05], [x + 0.31, 2.55, -1.05], [x + 0.31, 2.1, 1.25], [x, 2.1, 1.25], c); b.quad([x, 2.1, 1.25], [x + 0.31, 2.1, 1.25], [x + 0.31, 1.88, 1.3], [x, 1.88, 1.3], shade(c, 0.9)); } b.box(0, -0.4, 0.45, 2.7, 1.2, 0.9, '#A07444'); b.box(0, 0.8, 0.45, 2.85, 0.07, 1.05, '#C49660'); for (let i = 0; i < 4; i++) { const x = -1.02 + i * 0.68; b.lathe(x, 0.87, 0.45, [[0.18, 0], [0.27, 0.13], [0.25, 0.14]], 10, '#8A6234'); for (let j = 0; j < 9; j++) b.ball(x + sin(j * 2.4) * 0.15 * (j / 9 + 0.2), 1.02 + (j < 3 ? 0.1 : 0), 0.45 + cos(j * 2.4) * 0.15 * (j / 9 + 0.2), 0.075, 0.07, 0.075, goods[(i + v * 2) % 6], 7); } b.box(1, -0.4, -0.5, 0.6, 0.55, 0.5, '#8A6234'); }, { far: 110 }));
  mesh('dai', (b) => { b.lathe(0, -1, 0, [[7.4, 0], [7.2, 1.12], [6.8, 1.16], [0, 1.16]], 40, (k) => (k < 0.5 ? '#8B8375' : '#B9A98A')); b.lathe(0, 0.17, 0, [[6.4, 0], [6.15, 0.012]], 48, '#A8324A'); b.lathe(0, 0.17, 0, [[3, 0], [2.8, 0.012]], 40, GOLD); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; if (i === 6) continue; const x = sin(a) * 6.9, z = cos(a) * 6.9; b.cyl(x, 0, z, 0.13, 0.1, 1.5, 8, POST); b.ball(x, 1.62, z, 0.15, 0.16, 0.15, GOLD, 8); if (i % 3 === 0) { b.cyl(x, 1.5, z, 0.05, 0.04, 2.6, 6, WOOD); b.quad([x, 4, z], [x + 1.2, 3.85, z], [x + 1.1, 3.1, z], [x, 3.1, z], i % 2 ? '#D8343C' : '#E9B53C', 0.9); } if (i !== 5) { const e = (i + 1) / 12 * PI * 2; for (const h of [0.75, 1.2]) b.tube([[x, h, z], [(x + sin(e) * 6.9) / 2, h - 0.12, (z + cos(e) * 6.9) / 2], [sin(e) * 6.9, h, cos(e) * 6.9]], [0.035, 0.035], 5, '#D8B98A'); } } }, { far: 130 });
  mesh('cong', (b) => { for (const s of [1, -1]) { b.box(s * 2, -0.6, 0, 0.9, 4.2, 0.9, '#D9C9A8'); b.box(s * 2, 3.6, 0, 1.1, 0.2, 1.1, '#8B8375'); b.roof(s * 2, 3.8, 0, 1.7, 1.7, 0.6, { c: TILE, up: 0.2, n: 6 }); b.box(s * 2, 0.6, 0.46, 0.5, 2.4, 0.04, '#A5241C'); for (let i = 0; i < 4; i++) b.ball(s * 2, 1 + i * 0.52, 0.49, 0.12, 0.12, 0.02, GOLD, 8); } b.box(0, 3.5, 0, 3.4, 0.7, 0.6, '#D9C9A8'); b.box(0, 3.58, 0.31, 2.5, 0.54, 0.04, '#A5241C'); b.roof(0, 4.2, 0, 4.6, 2, 0.9, { c: TILE, up: 0.45, n: 12 }); }, { far: 110 });
  mesh('gieng', (b) => { b.lathe(0, -0.3, 0, [[0.95, 0], [0.9, 1.05], [0.68, 1.05], [0.66, 0.6]], 16, (k, a) => ((Math.floor(k * 4) + Math.floor(a * 16)) % 2 ? '#9A9284' : '#857D70')); b.lathe(0, 0.3, 0, [[0, 0], [0.68, 0]], 14, '#1F3A44'); for (const s of [1, -1]) b.cyl(s * 0.8, 0.6, 0, 0.06, 0.05, 1.7, 6, WOOD); b.at({ y: 2, x: -0.8, rz: -PI / 2 }, () => b.cyl(0, 0, 0, 0.09, 0.09, 1.6, 8, '#8A6234')); b.tube([[0.1, 1.95, 0.05], [0.1, 1.1, 0.05]], [0.015, 0.015], 4, '#D9C9A0'); b.lathe(0.1, 0.85, 0.05, [[0.12, 0], [0.16, 0.26], [0.13, 0.26]], 9, '#8A6234'); b.roof(0, 2.25, 0, 2.3, 1.7, 0.7, { c: '#C2A05A', up: 0, thick: 0.14, n: 8 }); });
  mesh('rom', (b) => { b.cyl(0, 0, 0, 0.07, 0.05, 3.5, 6, WOOD); b.lathe(0, 0, 0, [[1.25, 0], [1.42, 0.6], [1.25, 1.5], [0.7, 2.6], [0.08, 3.25]], 22, (k, a) => shade('#D6B45C', 0.85 + ((Math.floor(a * 22) * 7) % 5) * 0.07)); for (let i = 0; i < 260; i++) { const a = b.rand() * PI * 2, k = b.rand(), y = k * 2.7, r = (k < 0.25 ? 1.38 : 1.42 - (k - 0.25) * 1.15) + 0.02, x = sin(a), z = cos(a); b.tube([[x * r, y, z * r], [x * (r + 0.13), y - 0.3, z * (r + 0.13)]], [0.013, 0.006], 3, shade('#E3C46E', 0.7 + b.rand() * 0.5)); } });
  mesh('rao', (b) => { for (const x of [-1, 0]) b.cyl(x + 0.04, -0.3, 0, 0.06, 0.045, 1.25, 6, shade(WOOD, 1.1)); for (const y of [0.35, 0.72]) b.tube([[-1, y, 0.03], [0, y + 0.03, 0.05], [1.04, y, 0.03]], [0.035, 0.035], 6, shade(WOOD, 1.25)); });
  // Chuồng gà bằng gỗ, có cầu thang và ổ rơm.
  mesh('chuong', (b) => { for (const [x, z] of [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]]) b.cyl(x, -0.2, z, 0.08, 0.08, 0.9, 6, WOOD); b.box(0, 0.6, 0, 3.1, 0.1, 2.3, '#8A6234'); b.box(0, 0.7, -0.1, 2.8, 1.45, 1.9, '#A8743C'); for (let i = 0; i < 9; i++) b.box(-1.4 + i * 0.35, 0.7, 0.86, 0.03, 1.45, 0.02, '#7A5028'); b.box(0.55, 0.72, 0.87, 0.75, 0.95, 0.03, '#2A1A12'); b.box(-0.65, 1.15, 0.87, 0.8, 0.5, 0.03, '#2A1A12'); for (let i = 0; i < 5; i++) b.box(-0.97 + i * 0.16, 1.15, 0.9, 0.025, 0.5, 0.02, '#D9C9A0'); b.at({ x: 0.55, y: 0.62, z: 1.15, rx: 0.62 }, () => { b.box(0, 0, 0.55, 0.6, 0.05, 1.3, '#9A6E3C'); for (let i = 0; i < 6; i++) b.box(0, 0.05, 0.05 + i * 0.21, 0.6, 0.035, 0.04, '#6B4A28'); }); b.roof(0, 2.15, -0.1, 3.9, 3, 1.1, { c: '#B5512F', up: 0.08, top: 2.8, n: 14 }); for (const s of [0, 1]) { b.lathe(-1 + s * 0.9, 0, 1.55, [[0.26, 0], [0.36, 0.16], [0.26, 0.16]], 12, '#D6B45C'); for (let i = 0; i < 24; i++) { const a = i * 2.4; b.tube([[-1 + s * 0.9 + sin(a) * 0.3, 0.13, 1.55 + cos(a) * 0.3], [-1 + s * 0.9 + sin(a + 0.4) * 0.42, 0.16, 1.55 + cos(a + 0.4) * 0.42]], [0.012, 0.005], 3, '#E3C46E'); } } });
  mesh('trung', (b) => b.lathe(0, 0, 0, [[0, 0], [0.06, 0.02], [0.082, 0.07], [0.06, 0.14], [0, 0.18]], 12, '#FFF3DF'));
  mesh('mang', (b) => { b.box(0, 0.08, 0, 1.3, 0.05, 0.36, '#8A6234'); for (const s of [1, -1]) { b.box(0, 0.08, s * 0.19, 1.3, 0.18, 0.04, '#A07444'); b.box(s * 0.65, 0, 0, 0.06, 0.26, 0.42, '#7A5028'); } for (let i = 0; i < 40; i++) b.ball((b.rand() - 0.5) * 1.15, 0.15, (b.rand() - 0.5) * 0.28, 0.03, 0.022, 0.03, '#F2C94C', 5); });
  mesh('den', (b) => { b.cyl(0, -0.3, 0, 0.07, 0.05, 2.6, 7, POST); b.tube([[0, 2.2, 0], [0.45, 2.35, 0]], [0.035, 0.025], 5, POST); b.ball(0.45, 2, 0, 0.2, 0.26, 0.2, '#E8402C', 10); b.cyl(0.45, 2.22, 0, 0.09, 0.09, 0.07, 8, GOLD); b.cyl(0.45, 1.7, 0, 0.07, 0.07, 0.06, 8, GOLD); b.tube([[0.45, 1.7, 0], [0.45, 1.45, 0]], [0.03, 0.045], 5, '#F2B02C', 0.3); }, { far: 70 });

  /* ---------- Tinh thể ---------- */
  const TINH = { trang: '#DDEBFF', xanh: '#3FE06A', vang: '#FFC52C', tim: '#B05CFF', do: '#FF3A3A' };
  for (const [k, c] of Object.entries(TINH)) {
    // Khối tinh thể mài cạnh: mỗi mặt một sắc độ, nên khi xoay sẽ chớp sáng từng mặt.
    const cut = (b, r, h, n = 6, off = 0) => { const P = (j, q, y) => [sin((j + off) / n * PI * 2) * q, y, cos((j + off) / n * PI * 2) * q], tone = [0.1, 0.62, 0, 0.38, 0.85, 0.2]; for (let j = 0; j < n; j++) { const A = P(j, r * 0.62, h * 0.12), B = P(j + 1, r * 0.62, h * 0.12), C = P(j + 1, r, h * 0.62), D = P(j, r, h * 0.62), hi = blend(c, '#FFFFFF', tone[j % 6]), lo = shade(c, 0.62 + tone[(j + 3) % 6] * 0.5); b.tri([0, 0, 0], B, A, lo); b.quad(A, B, C, D, hi); const M = [(C[0] + D[0]) / 2 * 0.55, h * 0.86, (C[2] + D[2]) / 2 * 0.55]; b.tri(D, C, M, blend(c, '#FFFFFF', tone[(j + 2) % 6] * 0.9)); b.tri(C, [0, h, 0], M, blend(c, '#FFFFFF', 0.75)); b.tri(M, [0, h, 0], D, blend(c, '#FFFFFF', 0.3)); } };
    mesh('ngoc-' + k, (b) => { cut(b, 0.23, 0.98); for (let q = 0; q < 5; q++) { const a = q / 5 * PI * 2 + 0.4; b.at({ x: sin(a) * 0.16, y: 0.06, z: cos(a) * 0.16, rx: cos(a) * 0.62, rz: -sin(a) * 0.62 }, () => cut(b, 0.085 + (q % 2) * 0.03, 0.4 + (q % 3) * 0.1, 5, q * 0.3)); } }, { mat: 'lit' });
    // Tia lấp lánh bốn cánh, nhìn từ hướng nào cũng thấy.
    mesh('lap-' + k, (b) => { const w = [1, 1, 1], col = DM.g3.rgb(blend(c, '#FFFFFF', 0.45)); for (const turn of [0, PI / 2]) for (let q = 0; q < 4; q++) { const a = q * PI / 2, long = 0.34, V = (u, v, C, al) => { const x = sin(a) * u + cos(a) * v, y = cos(a) * u - sin(a) * v; b.vert([x * cos(turn), y, x * sin(turn)], [0, 1, 0], C, al); }; for (const e of [1, -1]) { V(0, 0, w, 1); V(0, 0.045 * e, col, 0.5); V(long, 0, col, 0.001); V(0, 0, w, 1); V(long, 0, col, 0.001); V(0, 0.045 * e, col, 0.5); } } }, { mat: 'glow' });
    mesh('cot-' + k, (b) => { const col = DM.g3.rgb(c); for (let i = 0; i < 12; i++) { const P = (j, r, y, w) => b.vert([sin(j / 12 * PI * 2) * r, y, cos(j / 12 * PI * 2) * r], [0, 1, 0], col, w); P(i, 0.34, 0, 0.42); P(i + 1, 0.34, 0, 0.42); P(i + 1, 0.2, 13, 0.001); P(i, 0.34, 0, 0.42); P(i + 1, 0.2, 13, 0.001); P(i, 0.2, 13, 0.001); P(i, 0, 0.05, 0.55); P(i + 1, 1.1, 0.05, 0.001); P(i, 1.1, 0.05, 0.001); P(i, 0, 0.05, 0.55); P(i + 1, 0, 0.05, 0.55); P(i + 1, 1.1, 0.05, 0.001); } }, { mat: 'glow' });
  }
  mesh('dich', (b) => { for (let i = 0; i < 28; i++) { const P = (j, r) => b.vert([sin(j / 28 * PI * 2) * r, 0.09, cos(j / 28 * PI * 2) * r], [0, 1, 0], [1, 0.85, 0.35], 0.9); P(i, 0.35); P(i + 1, 0.35); P(i + 1, 0.46); P(i, 0.35); P(i + 1, 0.46); P(i, 0.46); } }, { mat: 'glow' });

  // Đàn gà tự đi: đi dạo, dừng lại mổ đất, vỗ cánh. free(x, z) cho biết chỗ nào đi được.
  function flock(rand, spot, free) {
    const list = [], kinds = ['ga-mai', 'ga-trang', 'ga-den'];
    return {
      list,
      fit(n, chick = 0) { while (list.length > n + chick) list.pop(); while (list.length < n + chick) { const [x, z] = spot(), young = list.length >= n; list.push({ x, z, yaw: rand() * 6.3, kind: young ? 'ga-con' : kinds[list.length % 3], young, mode: 'peck', left: rand() * 3, phase: rand() * 6, peck: 0, v: 0 }); } },
      move(dt, t) {
        list.forEach((h, i) => {
          h.left -= dt;
          if (h.left <= 0) { const k = rand(); if (h.mode !== 'walk' && k < 0.7) { h.mode = 'walk'; [h.tx, h.tz] = h.young && list[0] ? [list[i % max(1, list.length >> 1)].x + rand() - 0.5, list[i % max(1, list.length >> 1)].z + rand() - 0.5] : spot(); h.left = 9; } else { h.mode = k < 0.93 ? 'peck' : 'flap'; h.left = h.mode === 'flap' ? 0.8 : 1.5 + rand() * 3.5; } }
          let go = 0;
          if (h.mode === 'walk') { const dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz); if (d < 0.15) h.left = 0; else { let turn = Math.atan2(dx, dz) - h.yaw; turn = Math.atan2(sin(turn), cos(turn)); h.yaw += max(-3.5 * dt, min(3.5 * dt, turn)); go = abs(turn) < 1 ? (h.young ? 0.8 : 0.62) : 0.12; const nx = h.x + sin(h.yaw) * go * dt, nz = h.z + cos(h.yaw) * go * dt; if (free(nx, nz) && list.every((o) => o === h || o.young || Math.hypot(o.x - nx, o.z - nz) > 0.35 || Math.hypot(o.x - nx, o.z - nz) > Math.hypot(o.x - h.x, o.z - h.z))) { h.x = nx; h.z = nz; } else h.left = 0; } }
          h.v += (min(1, go * 1.7) - h.v) * min(1, dt * 8); h.phase += dt * 11 * h.v * (h.young ? 1.7 : 1);
          const want = h.mode === 'peck' && sin(t * 7 + i * 1.7) > -0.1 && (t * 0.45 + i * 0.37) % 1 < 0.72 ? 1 : 0; h.peck += (want - h.peck) * min(1, dt * 16);
        });
      },
      draw(put, t, high, s = 1) { for (const h of list) pet(put, h.kind, h.x, high(h.x, h.z), h.z, h.yaw, h.phase, h.v, t, { peck: h.peck, flap: h.mode === 'flap', ground: true, seed: h.phase0 || (h.phase0 = 1 + list.indexOf(h) * 1.7), s }); }
    };
  }
  // Bước đi của người chơi bằng cần điều khiển (stick), phím mũi tên, WASD hoặc chỗ vừa chạm (to). push(x, z) đẩy ra khỏi vật cản.
  function walker({ push, run = 6.3, stride = 11.5, x = 0, z = 0, yaw = PI }) {
    const me = { x, z, yaw, phase: 0, v: 0 }, stick = { x: 0, y: 0 }, keys = new Set(); let target = null;
    const key = (e) => { if (/INPUT|TEXTAREA/.test(document.activeElement.nodeName)) return keys.clear(); const k = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }[e.code]; if (!k) return; e.preventDefault(); if (e.type === 'keydown') keys.add(k); else keys.delete(k); };
    addEventListener('keydown', key); addEventListener('keyup', key);
    return {
      me, stick, get target() { return target; },
      to(a, c) { [a, c] = push(a, c); target = { x: a, z: c, t: 1e9 }; },
      // cam: góc máy quay, để đẩy cần lên là đi ra xa. Trả về m (độ mạnh của cần) và ix (lệch ngang).
      step(dt, t, cam) {
        let ix = stick.x + (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), iz = stick.y + (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0), dx = 0, dz = 0; const m = Math.hypot(ix, iz);
        if (m > 0.12) { target = null; if (m > 1) { ix /= m; iz /= m; } dx = ix * cos(cam) + iz * sin(cam); dz = iz * cos(cam) - ix * sin(cam); }
        else if (target) { if (target.t > t) target.t = t; const a = target.x - me.x, c = target.z - me.z, d = Math.hypot(a, c); if (d < 0.25 || target.t < t - 0.8) target = null; else { dx = a / d; dz = c / d; } }
        const go = Math.hypot(dx, dz);
        if (go > 0.05) {
          const [nx, nz] = push(me.x + dx * run * dt, me.z + dz * run * dt), step = Math.hypot(nx - me.x, nz - me.z); if (target && step > run * dt * 0.25) target.t = t; me.x = nx; me.z = nz;
          let a = Math.atan2(dx, dz) - me.yaw; a = Math.atan2(sin(a), cos(a)); me.yaw += a * min(1, dt * 11);
        }
        me.v += (go - me.v) * min(1, dt * 10); me.phase += dt * stride * me.v;
        return { go, m, ix };
      },
      end() { removeEventListener('keydown', key); removeEventListener('keyup', key); }
    };
  }
  // Pet chạy theo chủ. o: người chủ, s: cỡ người, push: tránh vật cản nếu có.
  function follow(o, dt, s = 1, push = null) {
    const p = o.pet3 || (o.pet3 = { x: o.x - s, z: o.z - s, yaw: 0, phase: 0, v: 0 }); let bx = o.x + (cos(o.yaw) * 0.95 - sin(o.yaw) * 0.9) * s, bz = o.z - (cos(o.yaw) * 0.9 + sin(o.yaw) * 0.95) * s; if (push) [bx, bz] = push(bx, bz);
    const d = Math.hypot(bx - p.x, bz - p.z); let go = 0;
    if (d > 12) { p.x = bx; p.z = bz; } else if (d > 0.35 * s) { go = min(d * 2.6, 8); p.x += (bx - p.x) / d * go * dt; p.z += (bz - p.z) / d * go * dt; if (push) [p.x, p.z] = push(p.x, p.z); let a = Math.atan2(bx - p.x, bz - p.z) - p.yaw; a = Math.atan2(sin(a), cos(a)); p.yaw += a * min(1, dt * 9); }
    p.v += (min(1, go / 3) - p.v) * min(1, dt * 8); p.phase += dt * (5 + go * 2.4) * p.v; return p;
  }
  // Sân khấu nhỏ nền trong: anh hùng và pet đang ra trận đứng thở, thỉnh thoảng vung vũ khí. Chạm để ra đòn.
  function stage(host, { size = 1, pose = 0.12, at = 1.08, who = null, dog = true } = {}) {
    let hit = 2.5, turn = 0;
    const view = DM.g3.attach(host, {
      frame(dt, t, put) {
        const a = who ? who() : DM.net.team(), k = (t - hit) / 0.75; if (k > 1) hit = t + 4.5; turn *= 0.96;
        hero(put, a.hero, dog ? -0.42 : 0, 0, 0, pose + turn, 0, 0, t, { swing: k > 0 && k < 1 ? k : 0, look: a.look }); if (dog) pet(put, a.pet, 0.98, 0, 0.35, -0.3 + turn, t * 9, max(0, sin(t * 0.8) - 0.75) * 3, t);
        const x = dog ? 0.15 : 0; return { eye: [x, 1.75, 6.6 / size], at: [x, at, 0], fov: 0.42, shade: 3.2, bare: true };
      },
      drag(dx) { turn += dx * 0.012; }, tap() { hit = 0; if (host.dataset.tap) host.dispatchEvent(new CustomEvent('hit', { bubbles: true })); }
    });
    return view && { swing() { hit = 0; } };
  }
  // Ảnh người đang mặc đồ thật, dùng cho tháp, đấu trường và hồ sơ. Khổ 493 x 560 như ảnh thẻ, nhìn sang phải.
  const faces = new Map();
  function face(id, look = {}) {
    const key = id + JSON.stringify(Object.entries(look).sort()), old = faces.get(key);
    if (old) return old;
    let out = null;
    try {
      const s = DM.g3.shot(900, 900, { frame(dt, t, put) { hero(put, id, 0, 0, 0, -0.42, 0, 0, t, { calm: true, look }); return { eye: [0, 1.35, 7], at: [0, 1.2, 0], fov: 0.52, shade: 2.5, bare: true }; } });
      out = crop(s, 493, 560, true);
    } catch (err) { console.error(err); }
    const r = { canvas: out, src: out ? out.toDataURL('image/webp', 0.9) : DM.byId(DM.HEROES, id).src };
    if (faces.size > 40) faces.delete(faces.keys().next().value);
    if (out) faces.set(key, r);
    return r;
  }
  // Ảnh từng món đồ, chụp từ đúng mẫu 3D sẽ mặc lên người. Tự cắt sát mép.
  const PIECE = { kiem: [[['kiem', 0, 0, 0], ['sang', 0, 0, 0]], [0, 0, 0.3], 1.35, 0.5], khien: [[['khien', 0, 0, 0]], [0.05, -0.5, 0.2], 0.55, 0], mu: [[['mu', 0, 0, 0]], [0, 0.55, 0], 0.6, 0.35], ao: [[['ao', 0, 0, 0], ['ta', 0, 0.93, 0], ['tay-l', 0.31, 1.27, 0], ['tay-r', -0.31, 1.27, 0]], [0, 0.95, 0], 0.95, 0.3],
    quan: [[['quan', 0.1, 0.775, 0], ['quan', -0.1, 0.775, 0], ['hong', 0, 0, 0]], [0, 0.5, 0], 0.65, 0.3], giay: [[['giay', 0.12, 0.775, 0], ['giay', -0.12, 0.775, 0.06]], [0, 0.25, 0], 0.42, 0.7], choang: [[['choang', 0, 1.34, 0]], [0, 0.8, 0], 1, PI - 0.35] };
  const pieces = new Map();
  function crop(s, W, H, flip) {
    const w = s.width, h = s.height, d = s.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, c = -1, e = -1;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 20) { a = min(a, x); c = max(c, x); b = min(b, y); e = max(e, y); }
    if (c < a) return null;
    const bw = c - a + 4, bh = e - b + 4, k = min((W - 8) / bw, (H - 8) / bh), out = document.createElement('canvas'), q = out.getContext('2d'); out.width = W; out.height = H; q.imageSmoothingQuality = 'high';
    if (flip) { q.translate(W, 0); q.scale(-1, 1); }
    q.drawImage(s, a - 2, b - 2, bw, bh, (W - bw * k) / 2, flip ? H - 4 - bh * k : (H - bh * k) / 2, bw * k, bh * k);
    return out;
  }
  function piece(g) {
    if (pieces.has(g)) return pieces.get(g);
    const { slot, set } = DM.gear.info(g), [parts, at, r, yaw] = PIECE[slot]; let src = '';
    try {
      const c = cos(yaw), n = sin(yaw), o = crop(DM.g3.shot(420, 420, { frame(dt, t, put) { for (const [p, x, y, z] of parts) put('m-' + set + '-' + p, x * c + z * n, y, z * c - x * n, 1, yaw); return { eye: [0, at[1] + 0.5, 7], at: [at[0] * c + at[2] * n, at[1], 0], fov: 2 * Math.atan(r / 6.8), shade: 2.5, bare: true }; } }), 160, 160, false);
      if (o) src = o.toDataURL('image/webp', 0.85);
    } catch (err) { console.error(err); }
    pieces.set(g, src);
    return src;
  }
  return { hero, pet, flock, walker, follow, stage, face, piece, TINH };
})();
