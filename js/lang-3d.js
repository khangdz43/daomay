// Cảnh thế giới 3D rộng: đi lại tự do, gặp người chơi khác, nói chuyện, nhặt tinh thể.
// Trình duyệt chỉ vẽ và dự đoán bước đi; vị trí thật, người khác và tinh thể do máy chủ gửi về.
// Người chơi và pet vẽ nhỏ lại còn 65% để làng rộng hẳn ra.
// DM.village(host, { onNear, onGem }) trả về { sync(map), go(x, z), pos(), stick, map(canvas) }.
(() => {
  const { mesh, labels, attach, blend, rgb } = DM.g3, { hero, pet, flock, walker, follow, TINH } = DM.m3, L = DM.land, { sin, cos, min, max, hypot, atan2, abs, PI } = Math;
  const TALL = new Set(['cay', 'cay2', 'phuong', 'tre', 'chuoi', 'sap-0', 'sap-1', 'sap-2', 'cong']);
  const WIDE = { dinh: 6.5, nha: 4.6, 'nha-tranh': 4.6, dai: 6, thap: 6.5 }; // nhà lớn cũng che tầm nhìn, bán kính theo cỡ nhà
  const MAN = 0.65, F = L.PLACES.find((p) => p.id === 'vuon'), T = L.PLACES.find((p) => p.id === 'leo-thap'), esc = (s) => DM.ui.esc(s);

  mesh('dao', (b) => {
    const n = 188, S = 1.37, V = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const x = (i - n / 2) * S, z = (j - n / 2) * S, h = L.height(x, z), e = 0.35, a = L.height(x - e, z) - L.height(x + e, z), c = L.height(x, z - e) - L.height(x, z + e), l = hypot(a, 2 * e, c);
      let col = blend('#6E9A40', '#8FB650', 0.5 + 0.5 * sin(x * 0.11) * cos(z * 0.13)); col = blend(col, '#A9A558', L.smooth(3, 7, h) * 0.5);
      col = blend(col, '#C7A070', L.smooth(2.1, 1.1, L.road(x, z)) * 0.95); const r = hypot(x, z); col = blend(col, '#BFA27C', L.smooth(8.6, 7.6, r)); for (const p of L.PLACES.slice(2)) col = blend(col, '#C4A57A', L.smooth(9.5, 7, hypot(x - p.x, z - p.z)) * 0.9);
      const w = hypot(x - L.LAKE.x, z - L.LAKE.z); col = blend(col, '#A08A5E', L.smooth(L.LAKE.r + 1.2, L.LAKE.r - 0.6, w)); if (hypot(x - L.RICE.x, z - L.RICE.z) < L.RICE.r - 1) col = blend(col, '#6E5B34', 0.85);
      V.push([[x, h, z], [a / l, 2 * e / l, c / l], col, r > L.edge(x, z) + 10]);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j].map((k) => V[k]); if (q.every((v) => v[3])) continue; for (const k of [0, 1, 2, 0, 2, 3]) b.vert(q[k][0], q[k][1], q[k][2]); }
  }, { mat: 'land' });
  mesh('bien-may', (b) => { const n = 24, S = 40; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const P = (a, c) => [(a - n / 2) * S, 0, (c - n / 2) * S]; b.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), '#FFFFFF'); } }, { mat: 'cloud' });
  mesh('ho', (b) => b.lathe(0, 0, 0, [[0, 0], [9, 0], [L.LAKE.r + 0.6, 0]], 56, '#3F8FA0'), { mat: 'water' });

  // Cỏ hoa chia thành từng mảng, mảng xa thì bỏ qua.
  let world = null;
  function build() {
    const rand = L.rng(5), things = [], tiles = new Map(), at = (k, x, z, s = 1, a = 0, dy = 0) => things.push([k, x, L.height(x, z) + dy, z, s, a, 0, x + z]);
    for (const t of L.TREES) at(t.kind, t.x, t.z, t.s, t.a, -0.05);
    for (const r of L.ROCKS) at('da', r.x, r.z, r.s, r.a);
    for (const [x, z, a] of L.HOUSES) at(x < 0 && z < 20 ? 'nha-tranh' : 'nha', x, z, 1, a);
    L.STALLS.forEach(([x, z, a], i) => at('sap-' + (i % 3), x, z, 1, a));
    at('co-thu', 0, 0, 1.25, 0.4); at('dinh', -5, -20, 1, 0.24); at('thap', T.x, T.z - 7, 1.05, -0.4); at('nha-tranh', F.x - 5, F.z - 7, 1.1, 1.05); at('dai', 28, 74, 1, PI - atan2(28, 74)); at('gieng', F.x + 4, F.z + 7.5, 1.1); at('rom', F.x - 9, F.z + 3.5, 1.1); at('rom', F.x + 6, F.z - 8, 0.9); at('chuong', F.x - 6.5, F.z, 1, 1.4); at('cong', 5.1, 13.5, 1, atan2(28, 74)); at('nha', 34, -29, 1.05, -0.2); at('den', 30.6, -23.5, 1); at('den', 38, -23.5, 1, PI);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; if (L.road(sin(a) * 9.6, cos(a) * 9.6) > 2) at('den', sin(a) * 9.6, cos(a) * 9.6, 1, a + 1.6); }
    for (const p of L.PLACES.slice(1)) for (const k of [0.24, 0.42, 0.6, 0.78]) at('den', p.x * k + 2.6, p.z * k + 1.4, 1, 1);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = F.x + 1.5 + i * 2.3, z = F.z - 2 + j * 2.3; if (hypot(x - F.x, z - F.z) < 3) continue; at('luong', x, z, 0.95); for (let q = 0; q < 9; q++) at(['ngo-1', 'ca-chua-1', 'khoai-tay-1'][j], x + (q % 3 - 1) * 0.56, z + (Math.floor(q / 3) - 1) * 0.56, 0.95, q * 2, 0.15); }
    for (let i = 0; i < 1150; i++) { const x = L.RICE.x + (rand() - 0.5) * 28, z = L.RICE.z + (rand() - 0.5) * 24; if (hypot(x - L.RICE.x, z - L.RICE.z) < L.RICE.r - 1.5 && L.road(x, z) > 1.8 && abs((x + 100) % 6 - 3) > 0.45) at('lua', x, z, 1.25 + rand() * 0.5, rand() * 6); }
    for (let i = 0; i < 46; i++) { const a = rand() * 6.3, r = 6 + rand() * 12, x = L.LAKE.x + sin(a) * r, z = L.LAKE.z + cos(a) * r; things.push([i % 4 ? 'sen' : 'hoa-sen', x, i % 4 ? 0.03 : 0, z, 0.9 + rand() * 0.8, a, 0, 0]); }
    for (let i = 0; i < 38000; i++) { const x = (rand() * 2 - 1) * (L.HALF - 4), z = (rand() * 2 - 1) * (L.HALF - 4); if (hypot(x, z) > L.edge(x, z) - 2 || L.road(x, z) < 2 || hypot(x, z) < 8.6 || hypot(x - L.LAKE.x, z - L.LAKE.z) < L.LAKE.r + 0.4 || hypot(x - L.RICE.x, z - L.RICE.z) < L.RICE.r - 1.4 || L.PLACES.slice(1).some((p) => hypot(x - p.x, z - p.z) < 8.5)) continue; const k = Math.floor(x / 9) + ',' + Math.floor(z / 9); if (!tiles.has(k)) tiles.set(k, { x: (Math.floor(x / 9) + 0.5) * 9, z: (Math.floor(z / 9) + 0.5) * 9, list: [] }); tiles.get(k).list.push([rand() < 0.09 ? 'hoa' : 'co', x, L.height(x, z) - 0.02, z, 0.8 + rand() * 0.8, rand() * 6.3, 0, rand() * 6]); }
    // Bản đồ nhỏ vẽ một lần.
    const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'), im = g.createImageData(192, 192);
    for (let j = 0; j < 192; j++) for (let i = 0; i < 192; i++) { const x = (i / 191 - 0.5) * 2 * L.HALF, z = (j / 191 - 0.5) * 2 * L.HALF, r = hypot(x, z), q = r > L.edge(x, z) ? null : hypot(x - L.LAKE.x, z - L.LAKE.z) < L.LAKE.r - 0.5 ? '#5CB8E0' : L.road(x, z) < 1.8 || r < 8 ? '#E8CC98' : hypot(x - L.RICE.x, z - L.RICE.z) < L.RICE.r - 1.5 ? '#C9C255' : blend('#5E9A45', '#86B85A', min(1, L.height(x, z) / 7)), k = (j * 192 + i) * 4; if (q) { rgb(q).forEach((v, n) => { im.data[k + n] = v * 255; }); im.data[k + 3] = 255; } }
    g.putImageData(im, 0, 0); g.fillStyle = '#2F6B2C'; for (const t of L.TREES) g.fillRect((t.x / L.HALF / 2 + 0.5) * 192 - 1, (t.z / L.HALF / 2 + 0.5) * 192 - 1, 2, 2);
    return { things, tiles: [...tiles.values()], mini: c };
  }

  DM.village = (host, { onNear, onGem }) => {
    world = world || build();
    const levels = (lv, pet, plv) => `<small>Cấp ${lv} · ${DM.byId(DM.PETS, pet).name} cấp ${plv || 1}</small>`;
    const tag = labels(host), feet = walker({ push: L.push, stride: 15, x: 7, z: 5 }), me = feet.me, others = new Map();
    let cam = { yaw: 2.6, pitch: 0.46, dist: 21.6 }, drops = [], near = null, last = {}, mini = null, miniAt = 0, asked = 0, mine = null, off = 0;
    const pen = [F.x - 1, F.z + 4], hr = L.rng(3), hens = flock(hr, () => [pen[0] + (hr() - 0.5) * 9, pen[1] + (hr() - 0.5) * 5], (x, z) => hypot(x - pen[0], z - pen[1]) < 7 && L.push(x, z)[0] === x); hens.fit(5, 3);

    const scene = {
      wheel: true,
      frame(dt, t, put, view) {
        /* đi lại */
        const { go, m, ix } = feet.step(dt, t, cam.yaw);
        if (go > 0.05 && (m <= 0.12 || abs(ix) > 0.2)) { let c = me.yaw + PI - cam.yaw; c = atan2(sin(c), cos(c)); if (abs(c) < 2.4) cam.yaw += c * min(1, dt * 0.7); }
        const my = L.height(me.x, me.z);

        put('dao', 0, 0, 0); put('bien-may', me.x - me.x % 40, -7.5, me.z - me.z % 40); put('ho', L.LAKE.x, -0.05, L.LAKE.z);
        // Cây, nhà chắn giữa máy quay và người chơi thì tạm ẩn.
        const cx = me.x + sin(cam.yaw) * cos(cam.pitch) * cam.dist, cz = me.z + cos(cam.yaw) * cos(cam.pitch) * cam.dist, ux = me.x - cx, uz = me.z - cz, uu = ux * ux + uz * uz || 1;
        for (const q of world.things) { if (abs(q[1] - me.x) + abs(q[3] - me.z) > 200 && q[0] !== 'thap') continue; const wide = WIDE[q[0]] || (TALL.has(q[0]) ? 2.6 : 0); if (wide) { const k = ((q[1] - cx) * ux + (q[3] - cz) * uz) / uu, r = hypot(q[1] - cx - ux * max(0, min(1, k)), q[3] - cz - uz * max(0, min(1, k))); if (k > -0.35 && k < 0.93 && r < wide) continue; } put(...q); }
        for (const c of world.tiles) if (hypot(c.x - me.x, c.z - me.z) < 46) for (const q of c.list) put(...q);
        put('dinh-thap', T.x, L.height(T.x, T.z - 7) + 17.6, T.z - 7, 1, t * 0.3); hens.move(dt, t); if (hypot(me.x - pen[0], me.z - pen[1]) < 60) hens.draw(put, t, L.height, 0.85);

        /* người chơi */
        const team = DM.net.team(); hero(put, team.hero, me.x, my, me.z, me.yaw, me.phase, me.v, t, { s: MAN, look: team.look }); const mp = follow(me, dt, MAN); pet(put, team.pet, mp.x, L.height(mp.x, mp.z), mp.z, mp.yaw, mp.phase, mp.v, t, { s: MAN });
        tag.put(view, 'me', me.x, my + 2.55 * MAN, me.z, `${mine && mine.say ? `<q>${esc(mine.say)}</q>` : ''}<b>Bạn</b>${levels(team.level, team.pet, team.x.plv)}`, { cls: 'is-me' });
        for (const [id, o] of others) {
          const a = o.tx - o.x, c = o.tz - o.z, d = hypot(a, c), v = d > 15 ? 1e9 : min(9, d / 0.45); let run = 0;
          if (d > 0.05) { const s = min(d, v * dt); o.x += a / d * s; o.z += c / d * s; run = min(1, v / 5); let r = atan2(a, c) - o.yaw; r = atan2(sin(r), cos(r)); if (d > 0.2) o.yaw += r * min(1, dt * 9); }
          o.v += (run - o.v) * min(1, dt * 7); o.phase += dt * 15 * o.v; const y = L.height(o.x, o.z), far = hypot(o.x - me.x, o.z - me.z);
          if (far < 110) { hero(put, o.hero, o.x, y, o.z, o.yaw, o.phase, o.v, t + o.seed, { s: MAN, look: o.look }); if (far < 65) { const p = follow(o, dt, MAN); pet(put, o.pet, p.x, L.height(p.x, p.z), p.z, p.yaw, p.phase, p.v, t + o.seed, { s: MAN }); } }
          tag.put(view, 'p' + id, o.x, y + 2.55 * MAN, o.z, `${o.say ? `<q>${esc(o.say)}</q>` : ''}<b>${esc(o.name)}</b><small>Cấp ${o.level}</small>`, { shy: true, act: 'who', arg: id, far: 90, small: 30 });
        }

        /* tinh thể */
        let best = null;
        for (const g of drops) { const y = L.height(g.x, g.z), d = hypot(g.x - me.x, g.z - me.z); const up = y + 0.25 + sin(t * 2 + g.x) * 0.12; put('ngoc-' + g.k, g.x, up, g.z, 1.3, t * 1.4 + g.x); if (d < 70) for (let q = 0; q < 5; q++) { const a = q * 2.4 + g.x + t * 0.5, w = sin(t * (2.6 + q * 0.55) + q * 1.9 + g.z); if (w > 0.1) put('lap-' + g.k, g.x + sin(a) * (0.24 + q * 0.07), up + 0.3 + ((q * 0.618) % 1) * 1.05, g.z + cos(a) * (0.24 + q * 0.07), w * (q % 2 ? 0.85 : 1.35), t * 0.8 + q); } put('cot-' + g.k, g.x, y, g.z, 1, 0, 0, t, 0.9 + 0.1 * sin(t * 3 + g.z)); if (d < 1.7 && !g.full && (!best || d < best.d)) best = { ...g, d }; }
        if (best && t - asked > 0.7) { asked = t; onGem(best.id); }
        const target = feet.target; if (target) put('dich', target.x, L.height(target.x, target.z), target.z, 0.8 + 0.1 * sin(t * 6));

        /* địa điểm */
        let here = null;
        for (const p of L.PLACES) { const d = hypot(p.x - me.x, p.z - me.z); if (d < p.r) here = p; tag.put(view, 'n' + p.id, p.x, L.height(p.x, p.z) + p.top * (d < 22 ? 0.62 : 1), p.id === 'leo-thap' ? p.z - 7 : p.z, `${p.icon} ${p.name}`, { cls: 'is-place', act: 'walk', arg: p.id, far: 170, small: 52 }); }
        if (here !== near) { near = here; onNear(here); }
        tag.done();
        if (mini && t - miniAt > 0.12) { miniAt = t; drawMini(); }

        const P = cam.pitch, D = cam.dist, ex = me.x + sin(cam.yaw) * cos(P) * D, ez = me.z + cos(cam.yaw) * cos(P) * D, ey = max(my + 1.05 + sin(P) * D, L.height(ex, ez) + 0.7);
        return { eye: [ex, ey, ez], at: [me.x - sin(cam.yaw) * 1.2, my + 1.05, me.z - cos(cam.yaw) * 1.2], fov: 0.95, shade: 34, fog: 0.0048 };
      },
      drag(dx, dy) { cam.yaw -= dx * 0.0085; cam.pitch = max(0.12, min(1.15, cam.pitch + dy * 0.006)); },
      zoom(k) { cam.dist = max(4, min(38, cam.dist * k)); },
      tap(x, y, view) { const p = view.ground(x, y, L.height); if (p) feet.to(p[0], p[2]); },
      end: feet.end
    };
    function drawMini() {
      const g = mini.getContext('2d'), w = mini.width, S = 96, k = w / S, dot = (x, z, r, c, edge) => { let a = (x - me.x) * k, b = (z - me.z) * k; const d = hypot(a, b), R = w / 2 - 9; if (d > R) { if (!edge) return; a *= R / d; b *= R / d; } g.fillStyle = c; g.strokeStyle = '#0A1024'; g.lineWidth = 2; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); g.stroke(); };
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, w); g.save(); g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, 7); g.clip(); g.fillStyle = '#AFC6EA'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.rotate(cam.yaw); g.drawImage(world.mini, (-L.HALF - me.x) * k, (-L.HALF - me.z) * k, 2 * L.HALF * k, 2 * L.HALF * k);
      for (const p of L.PLACES) dot(p.x, p.z, 6, '#FFD25E', true); for (const q of drops) dot(q.x, q.z, 5, TINH[q.k], true); for (const o of others.values()) dot(o.x, o.z, 5, '#FFFFFF', false);
      g.rotate(-me.yaw + PI); g.fillStyle = '#FF5A3C'; g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    attach(host, scene);
    return {
      stick: feet.stick,
      sync(m, sent) {
        const x = L.metre(m.me.x), z = L.metre(m.me.y); mine = m.me;
        // Lần đầu lấy chỗ đứng từ máy chủ; sau đó chỉ kéo về khi lệch xa nhiều lần liên tiếp.
        if (!me.on) { me.on = true; me.x = x; me.z = z; cam.yaw = atan2(x, z); me.yaw = cam.yaw + PI; } else if (sent && hypot(x - sent.x, z - sent.z) > 4) { if (++off > 4) { me.x = x; me.z = z; off = 0; } } else off = 0;
        const live = new Set(); for (const q of m.others) { live.add(q.id); const tx = L.metre(q.x), tz = L.metre(q.y); let o = others.get(q.id); if (!o) others.set(q.id, o = { x: tx, z: tz, yaw: atan2(-tx, -tz), phase: 0, v: 0, seed: q.x % 7 }); Object.assign(o, { tx, tz, name: q.name, hero: q.hero, level: q.level, look: q.look, pet: q.pet, petLv: q.petLv, say: q.say }); } for (const id of others.keys()) if (!live.has(id)) others.delete(id);
        drops = m.hunt.items.map((q) => ({ id: q.id, k: q.k, x: L.metre(q.x), z: L.metre(q.y), full: (m.hunt.got[q.k] || 0) >= (m.hunt.cap[q.k] || 0) }));
      },
      pos: () => (me.on ? { x: me.x, z: me.z } : null),
      go: feet.to,
      mini(c) { mini = c; }, look: (y) => { cam.yaw = y; }, cam
    };
  };
})();
