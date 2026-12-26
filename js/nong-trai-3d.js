// Cảnh nông trại 3D: tự đi lại trong vườn, luống cây lớn dần theo giờ thật, đàn gà có thanh máu, ao cá.
// DM.farm3d(host, { own, onNear, onUse }) trả về { set(farm), stick }. onNear(chỗ) báo người đang đứng cạnh chỗ nào để màn hình hiện
// đúng việc làm được ở đó; chỗ là 'dat-<ô>', 'ga-<mã>', 'chuong', 'mang', 'ao', 'nha' hoặc rỗng. Khách ghé thăm đi dạo được, không có việc để làm.
(() => {
  const { mesh, labels, attach, shade, blend } = DM.g3, { hero, pet, flock, walker, follow } = DM.m3, L = DM.land, { sin, cos, min, max, abs, hypot, floor, PI } = Math;
  const BED = 0.7, STEP = 2.45 * BED, bed = (i) => [-4 + (i % 3) * STEP, 3.8 - floor(i / 3) * STEP]; // ô đất nhỏ còn 70%
  const BEDS = { x0: -5, x1: 0.4, z0: -2.4, z1: 4.8 }; // vùng luống, gà không giẫm vào
  const POND = { x: -12.6, z: 1.4, r: 4.1 }, YARD = { x0: -17.4, x1: 8.4, z0: -6.8, z1: 9.4 }, MAN = 0.85;
  const wet = (x, z) => hypot(x - POND.x, z - POND.z), pier = (x, z) => x > -11.4 && x < -7.9 && abs(z - POND.z) < 0.7;
  const high = (x, z) => (0.05 * sin(x * 0.7) * cos(z * 0.6) + 2.6 * L.smooth(13, 34, hypot(x, z + 2)) * (0.6 + 0.4 * sin(x * 0.13 + z * 0.09)) * L.smooth(6, -6, z)) * L.smooth(5, 8, wet(x, z));
  const stand = (x, z) => (pier(x, z) ? 0.36 : high(x, z));
  mesh('dat-nong-trai', (b) => {
    const n = 90, S = 1.1, P = (i, j) => { const x = (i - n / 2) * S, z = (j - n / 2) * S - 8, e = 0.4, h = high(x, z), l = hypot(high(x - e, z) - high(x + e, z), 2 * e, high(x, z - e) - high(x, z + e)); const yard = max(L.smooth(5.2, 3.4, abs(x - 5)) * L.smooth(8.5, 6.5, abs(z - 1)), L.smooth(1.7, 0.8, abs(z - 7.2 - 0.3 * sin(x))) * L.smooth(-18, -15, x), L.smooth(6.6, 5.4, wet(x, z)), L.smooth(1.3, 0.6, abs(x + 7.4)) * L.smooth(5, 3.4, abs(z - 3.4))); return [[x, h, z], [(high(x - e, z) - high(x + e, z)) / l, 2 * e / l, (high(x, z - e) - high(x, z + e)) / l], blend('#6F9A3E', '#AD8250', yard * 0.85)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)]; for (const k of [0, 1, 2, 0, 2, 3]) b.vert(...q[k]); }
  }, { mat: 'land' });
  mesh('ao', (b) => b.lathe(0, 0, 0, [[0, 0], [1, 0]], 40, '#3F8FA0'), { mat: 'water' });
  // Bờ ao đắp đất kè đá, cầu gỗ ra giữa ao.
  mesh('bo-ao', (b) => { const R = POND.r; b.lathe(0, 0, 0, [[R + 1, -0.06], [R + 0.5, 0.17], [R + 0.1, 0.22], [R - 0.12, 0.02]], 44, (k) => blend('#7D8F45', '#8A6A42', min(1, k * 1.6))); for (let i = 0; i < 38; i++) { const a = i / 38 * PI * 2, r = R + 0.04 + b.rand() * 0.16, q = 0.17 + b.rand() * 0.15; if (cos(a - PI / 2) > 0.985) continue; b.at({ x: sin(a) * r, y: 0.13, z: cos(a) * r, ry: i * 1.7 }, () => b.ball(0, 0, 0, q, q * 0.62, q * 0.8, shade('#9A9384', 0.8 + b.rand() * 0.35), 7)); } }, { seed: 21 });
  mesh('cau-ao', (b) => { for (let i = 0; i < 13; i++) b.box(-0.05 - i * 0.255, 0.3, 0, 0.23, 0.06, 1.3, shade('#A07444', 0.85 + b.rand() * 0.3)); for (const x of [-0.2, -1.7, -3.05]) for (const s of [1, -1]) b.cyl(x, -0.3, s * 0.6, 0.06, 0.055, x < -3 ? 1.15 : 0.72, 7, '#6B4A2C'); for (const s of [1, -1]) b.box(-1.6, 0.24, s * 0.5, 3.2, 0.07, 0.08, '#7A5028'); b.lathe(-2.7, 0.36, 0.38, [[0.12, 0], [0.17, 0.2], [0.15, 0.2]], 10, '#8A6234'); }, { seed: 6 });
  for (const [k, f] of Object.entries(DM.FISH)) mesh('con-ca-' + k, (b) => {
    const c = f.color, tall = k === 'ro' ? 1.25 : k === 'chep' ? 1.05 : 0.85; b.at({ rx: PI / 2 }, () => b.lathe(0, -0.26, 0, [[0.012, 0], [0.045, 0.1], [0.085, 0.24], [0.09, 0.34], [0.06, 0.46], [0, 0.53]], 12, (q, a) => (k === 'chep' && sin(q * 13 + a * 9) > 0.45 ? '#FFF1E0' : blend(shade(c, 1.15), shade(c, 0.8), abs(((q * 9) % 1) - 0.5))), { sz: tall }));
    for (const s of [1, -1]) { b.quad([0, 0, -0.24], [s * 0.02, 0.09 * s, -0.42], [0, 0.02 * s, -0.37], [0, 0, -0.25], shade(c, 0.85), 0.6); b.quad([s * 0.06, 0, 0.1], [s * 0.17, -0.02, 0.0], [s * 0.15, -0.02, -0.05], [s * 0.05, 0, 0.04], shade(c, 1.2), 0.3); b.ball(s * 0.05, 0.035, 0.2, 0.017, 0.017, 0.017, '#FFFFFF', 8); b.ball(s * 0.06, 0.037, 0.207, 0.01, 0.01, 0.01, '#120C10', 6); }
    b.quad([0, 0.07 * tall, 0.12], [0, 0.15 * tall, 0.02], [0, 0.12 * tall, -0.12], [0, 0.05 * tall, -0.12], shade(c, 0.75));
  }, { mat: 'soft' });

  const short = (ms) => { if (ms < 60e3) return Math.max(1, Math.ceil(ms / 10e3)) * 10 + ' giây'; const m = Math.max(1, Math.ceil(ms / 60e3)); return m < 60 ? m + ' phút' : Math.ceil(m / 60) + ' giờ'; };
  // Vật cản hình tròn trong sân.
  const SOLID = [[5.2, -3.9, 1.9], [7.6, 0.6, 0.95], [4.3, 1.2, 0.6], [-16.2, -5.4, 0.7]];
  function push(x, z) {
    x = max(YARD.x0, min(YARD.x1, x)); z = max(YARD.z0, min(YARD.z1, z));
    for (const [a, b, r] of SOLID) { const d = hypot(x - a, z - b), w = r + 0.3; if (d < w) { x = a + (x - a) / (d || 1) * w; z = b + (z - b) / (d || 1) * w; } }
    const d = wet(x, z), w = POND.r + 0.35;
    if (d < w) { if (pier(x, z)) { x = max(-11.05, x); if (d < w - 0.4) z = max(POND.z - 0.42, min(POND.z + 0.42, z)); } else { x = POND.x + (x - POND.x) / (d || 1) * w; z = POND.z + (z - POND.z) / (d || 1) * w; } }
    return [x, z];
  }

  DM.farm3d = (host, { own = true, onNear = null, onUse = null, name = '' } = {}) => {
    const rand = L.rng(77), tag = labels(host), feet = walker({ push, run: 4.6, x: 2.6, z: 6.6, yaw: 0 }), me = feet.me; let farm = null, near = '', skew = 0, yaw = 0, spin = 0, dist = 1; const eye = { x: 0.6, z: 3 };
    const inBeds = (x, z) => x > BEDS.x0 && x < BEDS.x1 && z > BEDS.z0 && z < BEDS.z1;
    const free = (x, z) => !inBeds(x, z) && x > -7.6 && x < 8.2 && z > -5.6 && z < 9 && hypot(x - 5.2, z + 3.9) > 2.3 && hypot(x - 7.6, z - 0.6) > 1.2;
    const spot = () => { for (;;) { const a = rand() < 0.3 ? [-5 + rand() * 11, 6.2 + rand() * 2.4] : [1.9 + rand() * 5, -1.4 + rand() * 7.4]; if (free(...a)) return a; } };
    const hens = flock(rand, spot, free);
    const deco = []; // cây cỏ quanh vườn
    for (let i = 0; i < 980; i++) { const x = -31 + rand() * 54, z = 11 - rand() * 36; if (x > BEDS.x0 - 0.3 && x < 8 && z > -5.2 && z < 8 || hypot(x - 1.8, z + 11) < 3.6 || wet(x, z) < POND.r + 0.9 || abs(z - 7.2) < 0.9 && x > -16 && x < 9) continue; deco.push([rand() < 0.16 ? 'hoa' : 'co', x, high(x, z), z, 0.9 + rand() * 0.9, rand() * 6.3, 0, rand() * 6]); }
    for (const [k, x, z, s] of [['cay', -15, -16, 1.4], ['cay2', 13, -15, 1.4], ['cau', 6.5, -11.5, 1], ['cau', 8.4, -12.6, 0.9], ['chuoi', 11.6, -6.5, 1.1], ['chuoi', -16.2, -5.4, 0.85], ['tre', 17, -10, 1.1], ['tre', 19, -14, 1.2], ['cay', 21, -22, 1.6], ['cay2', -22, -20, 1.5], ['phuong', -21.5, -7, 1.2], ['tre', -21, 5, 1], ['cay', 3, -26, 1.6], ['cay2', -7, -27, 1.5], ['cay', 12, -28, 1.7]]) deco.push([k, x, high(x, z) - 0.1, z, s, x, 0, x]);
    for (let x = -18; x < 9; x += 1) for (const z of [-7.4, 10]) deco.push(['rao', x + 1, high(x + 0.5, z), z, 1, 0, 0, 0]);
    for (let z = -7; z < 10; z += 1) for (const x of [9, -18]) deco.push(['rao', x, high(x, z), z, 1, PI / 2, 0, 0]);

    const fishes = (put, t, now) => {
      for (const f of farm.pond.fish) {
        const grow = min(1, max(0, (now - f.at) / (f.done - f.at))), ripe = now >= f.done, q = (f.u * 0.618) % 1, dir = f.u % 2 ? 1 : -1, sp = (0.16 + q * 0.12) * dir, a = t * sp + f.u * 2.4, r = 1 + q * (POND.r - 2.1) + sin(t * 0.4 + f.u) * 0.35, x = POND.x + sin(a) * r, z = POND.z + cos(a) * r, jump = ripe ? ((t * 0.16 + q) % 1) / 0.09 : 9;
        const w = (f.k === 'tram' ? 1.75 : f.k === 'chep' ? 1.45 : 1.1) * (0.45 + 0.55 * grow), up = jump < 1 ? sin(jump * PI) * 0.75 : 0;
        put('con-ca-' + f.k, x, 0.115 + up, z, w, a + dir * PI / 2 + sin(t * 7 + f.u) * 0.16, jump < 1 ? (jump - 0.5) * 1.9 : 0);
      }
    };
    // Các chỗ có việc: [mã, x, z, tầm, độ cao bảng tên, chữ, lớp]. Ưu tiên chỗ gần nhất tính theo tầm.
    function places() {
      if (!own || !Array.isArray(farm.hens)) return [];
      const now = Date.now() + skew, out = farm.plots.map((x, i) => { const [a, c] = bed(i), ripe = x && now >= x.done; return ['dat-' + i, a, c, 1.35, 0.95, !x ? '🌱 Đất trống' : ripe ? `${DM.CROPS[x.c].icon} Chín rồi` : `${DM.CROPS[x.c].icon} Còn ${short(x.done - now)}`, ripe ? 'is-ready' : '']; });
      if (farm.cost.plot) { const [a, c] = bed(farm.plots.length); out.push(['dat-' + farm.plots.length, a, c, 1.6, 2.75, `<b>➕ Mở ô đất</b>${farm.cost.plot} xu`, 'is-buy is-big']); }
      farm.hens.forEach((h, i) => { const q = hens.list[i]; if (q && (h.warn || !h.next)) out.push(['ga-' + h.u, q.x, q.z, 1.25, 1.35, h.next ? '🌽 Gà đói' : '🌽 Gà chờ ăn', 'is-warn']); });
      const eggs = farm.hens.reduce((s, h) => s + h.eggs, 0), ripe = farm.pond.fish.filter((f) => now >= f.done).length, wild = farm.hens.filter((h) => h.warn || !h.next).length;
      out.push(['chuong', 5.2, -3.9, 3.7, 2.7, eggs ? `🥚 Chuồng gà, ${eggs} trứng` : '🐔 Chuồng gà', eggs ? 'is-ready' : ''], ['mang', 4.3, 1.2, 1.7, 1, wild ? `🌽 Máng ăn, ${wild} gà đói` : '🌽 Máng ăn', wild ? 'is-warn' : ''], ['ao', POND.x, POND.z, POND.r + 1.7, 0.9, ripe ? `🎣 Ao cá, ${ripe} con vớt được` : '🐟 Ao cá', ripe ? 'is-ready' : ''], ['nha', 1.9, -7.6, 2.9, 3.4, `🏠 Nhà cấp ${farm.house.lv}`, '']);
      return out;
    }
    const nearest = (list) => { let best = '', k = 1; for (const [id, x, z, r] of list) { const d = hypot(x - me.x, z - me.z) / r; if (d < k) { k = d; best = id; } } return best; };
    const scene = {
      frame(dt, t, put, view) {
        yaw += spin * dt; spin *= 0.9; if (abs(yaw) > 0.95) { yaw = max(-0.95, min(0.95, yaw)); spin = 0; }
        feet.step(dt, t, yaw);
        put('dat-nong-trai', 0, 0, 0);
        put('co-thu', -5.7, high(-5.7, -9.8) - 0.1, -9.8, 1.05, 0.6); const hl = farm && farm.house ? farm.house.lv : 1; put('nha-tranh', 1.9, high(1.9, -11), -11, 0.84 + 0.035 * hl, 0.06); for (let i = 1; i < hl; i++) put('hoa', 1.9 + (i % 2 ? -1 : 1) * (1.5 + floor(i / 2) * 0.62), high(1.9, -7.9), -7.9, 1.5, i); put('chuong', 5.2, 0, -3.9, 1.12, -0.2); put('rom', 9.7, high(9.7, -8.6), -8.6, 0.95); put('gieng', 7.6, 0, 0.6, 0.85, -0.5); put('mang', 4.3, 0.02, 1.2, 1, 0.35);
        put('ao', POND.x, 0.1, POND.z, POND.r); put('bo-ao', POND.x, 0, POND.z); put('cau-ao', -7.95, 0, POND.z);
        for (let i = 0; i < 6; i++) put('sen', POND.x - 1 + sin(i * 2.4) * 2.2, 0.11, POND.z - 1.4 + cos(i * 2.4) * 1.5, 0.8, i); put('hoa-sen', POND.x - 2.6, 0.08, POND.z - 1.6, 1); put('hoa-sen', POND.x + 0.4, 0.08, POND.z - 2.9, 0.8);
        for (const d of deco) put(...d);
        const now = Date.now() + skew;
        if (farm) {
          const n = farm.plots.length, cost = farm.cost || {};
          farm.plots.forEach((x, i) => {
            const [a, c] = bed(i); put('luong', a, 0, c, BED);
            if (!x) return;
            const k = min(1, max(0, (now - x.at) / (x.done - x.at))), ripe = now >= x.done;
            for (let j = 0; j < 9; j++) { const u = a + (j % 3 - 1) * 0.6 * BED, v = c + (floor(j / 3) - 1) * 0.6 * BED, r = (0.9 + 0.2 * sin(j * 5 + i)) * 0.82; if (k < 0.12 && !ripe) put('mam', u, 0.12, v, (0.7 + k * 5) * r, j * 2, 0, j); else put(`${x.c}-${ripe ? 1 : 0}`, u, 0.12, v, (ripe ? 1 : 0.32 + k * 0.62) * r, j * 2.4 + i, 0, j + i); }
          });
          if (own && cost.plot) { const [a, c] = bed(n); put('coc', a, 0, c, BED); put('bien-mo', a, 0.03 + abs(sin(t * 2.4)) * 0.09, c, 1.25, sin(t * 1.3) * 0.22); if (near !== 'dat-' + n) tag.put(view, 'mo', a, 2.75, c, `<b>➕ Mở ô đất</b>${cost.plot} xu`, { cls: 'is-buy is-big', act: 'plotGo', arg: n }); }
          const count = Array.isArray(farm.hens) ? farm.hens.length : farm.hens; hens.fit(count, count >= 2 ? min(4, floor(count / 2)) : 0); hens.move(dt, t); hens.draw(put, t, high, 1.3);
          if (own && Array.isArray(farm.hens)) {
            // Thanh máu trên đầu từng con: tụt đều về 0 cho tới lúc chết đói.
            farm.hens.forEach((h, i) => { const q = hens.list[i]; if (!q) return; const hp = max(0, h.left - (now - farm.now)) / (h.max || farm.starve) * 100; tag.put(view, 'g' + h.u, q.x, 0.95, q.z, `<i class="hp${hp < 25 ? ' is-low' : hp < 50 ? ' is-mid' : ''}"><i style="width: ${Math.round(hp)}%"></i></i>`, { cls: 'is-hp' }); });
            const eggs = farm.hens.reduce((s, h) => s + h.eggs, 0); for (let i = 0; i < min(8, eggs); i++) put('trung', 3.7 + (i % 4) * 0.17 + (i > 3 ? 1 : 0), 0.14, -2.1 + (i % 2) * 0.16, 1, 0, 0.4);
          }
          if (farm.pond) fishes(put, t, now);
          const spots = places(), s = nearest(spots); if (s !== near) { near = s; if (onNear) onNear(s); }
          // Chỉ chỗ đang đứng gần mới có bảng tên.
          const here = spots.find((q) => q[0] === near); if (here) tag.put(view, 'day', here[1], here[4], here[2], here[5], { cls: here[6] || '' });
          if (!own) tag.put(view, 'nha', 1.9, 4.6, -10, `🏠 Nhà ${name}${farm.house ? ` cấp ${farm.house.lv}` : ''}`, { cls: 'is-place' });
        }
        const team = DM.net.acct() && !DM.net.acct().needHero && DM.net.team(); // lấy mỗi khung hình, vì tài khoản thật có thể về sau khi mở màn
        if (team) { hero(put, team.hero, me.x, stand(me.x, me.z), me.z, me.yaw, me.phase, me.v, t, { s: MAN, look: team.look }); const p = follow(me, dt, MAN, push); pet(put, team.pet, p.x, stand(p.x, p.z), p.z, p.yaw, p.phase, p.v, t, { s: MAN }); }
        if (feet.target) put('dich', feet.target.x, stand(feet.target.x, feet.target.z), feet.target.z, 1);
        tag.done();
        // Máy quay bám theo người, không đi quá mép vườn.
        const k = min(1, dt * 4), D = 14.2 * dist, a = yaw; eye.x += (max(-14.8, min(4.6, me.x)) - eye.x) * k; eye.z += (max(-2.5, min(4.5, me.z - 2.2)) - eye.z) * k;
        return { eye: [eye.x + sin(a) * D, 9.6 * dist, eye.z + cos(a) * D], at: [eye.x, 0.6, eye.z], fov: 0.93, shade: 17, fog: 0.006 };
      },
      drag(dx) { spin = -dx * 0.12; yaw -= dx * 0.004; }, zoom(k) { dist = max(0.5, min(1.15, dist * k)); },
      tap(x, y, view) { const p = view.ground(x, y, () => 0.15); if (!p) return; feet.to(p[0], p[2]); if (!farm || !own) return; const n = farm.plots.length + (farm.cost.plot ? 1 : 0); for (let i = 0; i < n; i++) { const [a, c] = bed(i); if (abs(p[0] - a) < 0.8 && abs(p[2] - c) < 0.8 && near === 'dat-' + i && onUse) return onUse(near); } }, // chạm lại vào ô đang đứng cạnh thì làm luôn
      end: feet.end
    };
    attach(host, scene);
    return { goPlot() { if (!farm) return; const [a, c] = bed(farm.plots.length); feet.to(a, c + 1.1); }, set(f) { farm = f; skew = f.now - Date.now(); }, host, stick: feet.stick, pos: () => ({ x: me.x, z: me.z }) };
  };
})();
