// Hình dạng Đảo Mây: đồi, hồ, đường làng, nhà cửa, cây cối. Máy chủ và trình duyệt dùng chung,
// nên chỗ đứng được và chỗ thả tinh thể luôn khớp với cảnh 3D.
// Vị trí gửi qua mạng tính bằng đơn vị (0 tới 4800), 20 đơn vị là 1 mét. Cảnh 3D tính bằng mét, gốc ở quảng trường.
(() => {
  const U = 20, SIZE = 4800, SPEED = 140, HALF = SIZE / U / 2; // HALF: nửa bề rộng bản đồ, tính bằng mét
  const metre = (u) => (u - SIZE / 2) / U, unit = (m) => Math.round(m * U + SIZE / 2);
  const { sin, cos, hypot, atan2, exp, min, max, PI } = Math;
  const mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // r: đứng trong khoảng này thì hiện nút vào.
  const PLACES = [
    { id: 'ban-be', name: 'Cây đa cổ', icon: '💬', go: 'Bạn bè', x: 0, z: 0, r: 9, top: 13 },
    { id: 'vuon', name: 'Nông trại', icon: '🌱', go: 'Vào nông trại', x: -66, z: -26, r: 9, top: 7 },
    { id: 'leo-thap', name: 'Tháp Mây', icon: '⚔️', go: 'Leo tháp', x: 48, z: -70, r: 8, top: 19 },
    { id: 'cho-p2p', name: 'Chợ P2P', icon: '🏪', go: 'Vào chợ', x: 70, z: 14, r: 10, top: 6 },
    { id: 'dau-truong', name: 'Đấu trường', icon: '🥊', go: 'Vào đấu', x: 28, z: 74, r: 9, top: 6 },
    { id: 'cua-hang', name: 'Tiệm quý', icon: '🛍️', go: 'Vào tiệm', x: 34, z: -24, r: 7, top: 7 }
  ];
  const LAKE = { x: -42, z: 48, r: 20 }, RICE = { x: -22, z: -76, r: 16 };
  // x, z, hướng: cửa nhà nhìn về phía quảng trường.
  const HOUSES = [[24, 18], [54, 32], [40, 46], [-6, 32], [-26, 8], [-70, 22], [-80, 8], [-74, 46], [62, -26], [78, -34], [74, -54], [-14, 84], [6, 90], [-46, -58], [-52, -8], [80, 42]].map(([x, z]) => [x, z, atan2(-x, -z) + sin(x) * 0.25]);
  const STALLS = [...Array(8)].map((_, i) => { const a = i / 8 * PI * 2 + 0.6; return [70 + cos(a) * 9, 14 + sin(a) * 9, atan2(-cos(a), -sin(a))]; });
  const HILLS = [[48, -80, 6, 24], [-74, -64, 7, 18], [-74, 66, 6, 17], [78, 62, 6, 16], [92, -14, 5, 14], [8, 50, 3, 12], [-40, -34, 3, 12]];
  const FLAT = [[0, 0, 13], [-66, -26, 13], [48, -71, 9], [70, 14, 13], [28, 74, 11], [RICE.x, RICE.z, RICE.r - 1], [-5, -20, 7], [34, -26, 7], ...HOUSES.map(([x, z]) => [x, z, 4])];

  const edge = (x, z) => { const a = atan2(z, x); return 108 + 6 * sin(3 * a + 1) + 4 * sin(5 * a); };
  const wild = (x, z) => 1 + 0.7 * sin(x * 0.09 + 1) * cos(z * 0.08) + 0.35 * sin(x * 0.21 + z * 0.17) + HILLS.reduce((s, [a, b, h, w]) => s + h * exp(-((x - a) ** 2 + (z - b) ** 2) / (w * w)), 0);
  const flats = FLAT.map(([x, z, r]) => [x, z, r, wild(x, z)]);
  function height(x, z) {
    let h = wild(x, z);
    for (const [a, b, r, y] of flats) { const d = hypot(x - a, z - b); if (d < r + 7) h = mix(h, y, smooth(r + 7, r, d)); }
    const w = hypot(x - LAKE.x, z - LAKE.z);
    if (w < LAKE.r + 9) { h = mix(h, 0.5, smooth(LAKE.r + 9, LAKE.r + 1, w)); h = mix(h, -1.8, smooth(LAKE.r + 1, LAKE.r - 4, w)); }
    const r = hypot(x, z), R = edge(x, z);
    if (r > R - 2) h -= 20 * smooth(R - 2, R + 9, r) - 0.8 * sin(x * 0.9) * sin(z * 0.8) * smooth(R, R + 3, r);
    return h;
  }
  // Khoảng cách tới con đường gần nhất.
  const ROADS = [...PLACES.slice(1).map((p) => [0, 0, p.x, p.z]), [-66, -26, -22, -62], [70, 14, 54, 28], [28, 74, -4, 36], [-14, -6, -26, 12], [-26, 12, -70, 26], [48, -70, 66, -30], [66, -30, 70, 14], [-4, 36, 4, 84]];
  function road(x, z) {
    x += sin(z * 0.16) * 1.3; z += sin(x * 0.14) * 1.3;
    let d = 99;
    for (const [a, b, c, e] of ROADS) { const u = c - a, v = e - b, k = min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = min(d, hypot(x - a - u * k, z - b - v * k)); }
    return d;
  }

  // Vật cản hình tròn: [x, z, bán kính].
  const solid = [[0, 0, 2.3], [LAKE.x, LAKE.z, LAKE.r - 1.5], [48, -77, 5], [-71, -33, 4.4], [-5, -20, 5.2], [34, -29, 3.6], ...HOUSES.map(([x, z]) => [x, z, 3.6]), ...STALLS.map(([x, z]) => [x, z, 1.7])];
  // Cây và đá luôn mọc ở cùng một chỗ trên mọi máy.
  const TREES = [], ROCKS = [];
  {
    const rand = rng(20261), open = (x, z, gap) => hypot(x, z) < edge(x, z) - 4 && road(x, z) > 3.2 && FLAT.every(([a, b, r]) => hypot(x - a, z - b) > r + 0.5) && hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 1.5 && TREES.every((t) => hypot(x - t.x, z - t.z) > gap);
    for (let i = 0; i < 7000 && TREES.length < 380; i++) {
      const x = (rand() * 2 - 1) * (HALF - 4), z = (rand() * 2 - 1) * (HALF - 4);
      if (!open(x, z, 3.6)) continue;
      const near = hypot(x + 62, z - 78) < 18, k = rand();
      TREES.push({ x, z, kind: near ? 'tre' : k < 0.5 ? 'cay' : k < 0.66 ? 'cay2' : k < 0.78 ? 'phuong' : k < 0.9 ? 'cau' : 'chuoi', s: 0.8 + rand() * 0.5, a: rand() * 6.28 });
    }
    for (let i = 0; i < 1200 && ROCKS.length < 100; i++) { const x = (rand() * 2 - 1) * (HALF - 4), z = (rand() * 2 - 1) * (HALF - 4); if (open(x, z, 1.6)) ROCKS.push({ x, z, s: 0.4 + rand() * 1.1, a: rand() * 6.28 }); }
  }
  for (const t of TREES) solid.push([t.x, t.z, t.kind === 'tre' ? 1 : 0.5]);
  for (const r of ROCKS) if (r.s > 0.7) solid.push([r.x, r.z, r.s * 0.8]);

  // Đẩy một điểm (mét) về chỗ đứng được gần nhất.
  function push(x, z) {
    for (let n = 0; n < 3; n++) {
      const r = hypot(x, z), R = edge(x, z) - 3;
      if (r > R) { x *= R / r; z *= R / r; }
      for (const [a, b, q] of solid) { const d = hypot(x - a, z - b), w = q + 0.35; if (d < w) { if (d < 0.01) x += w; else { x = a + (x - a) / d * w; z = b + (z - b) / d * w; } } }
    }
    return [x, z];
  }
  const fix = (x, y) => { const [a, b] = push(metre(x), metre(y)); return { x: unit(a), y: unit(b) }; };
  // Một chỗ trống ngẫu nhiên để thả tinh thể.
  function spot(rand) {
    for (let i = 0; i < 300; i++) { const x = (rand() * 2 - 1) * (HALF - 5), z = (rand() * 2 - 1) * (HALF - 5); if (hypot(x, z) < edge(x, z) - 6 && solid.every(([a, b, r]) => hypot(x - a, z - b) > r + 1)) return { x: unit(x), y: unit(z) }; }
    return { x: unit(7), y: unit(7) };
  }

  const api = { U, SIZE, HALF, SPEED, PLACES, LAKE, RICE, HOUSES, STALLS, TREES, ROCKS, metre, unit, rng, mix, smooth, edge, height, road, push, fix, spot, solid };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.land = api;
})();
