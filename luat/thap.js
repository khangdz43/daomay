// Phần thưởng Tháp Mây. Trận leo tháp chạy ở trình duyệt, nên máy chủ tự quay đồ và chỉ tin số tầng hợp với thời gian đã chơi.
const crypto = require('crypto');
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), { THAP: C, GIO } = require('./cau-hinh.js');
const day = (t) => new Date(t + 7 * GIO).toISOString().slice(0, 10); // ngày Việt Nam

module.exports = ({ players, now, rng = Math.random }) => {
  const hit = (pct) => rng() * 100 < pct;
  const pick = (weights) => { let left = rng() * weights.reduce((x, y) => x + y, 0); const i = weights.findIndex((w) => (left -= w) < 0); return i < 0 ? 0 : i; };
  const today = (tw) => { if (tw.day !== day(now())) { tw.day = day(now()); tw.n = 0; tw.first = false; } return tw; };

  function start(id, asc) {
    const p = players[id], tw = today(p.tw);
    tw.run = { id: crypto.randomBytes(6).toString('hex'), at: now(), asc: Math.max(0, Math.min(tw.asc, Math.floor(Number(asc)) || 0)) };
    A.tire(p.acct);
    return { run: tw.run.id, left: Math.max(0, C.RUNS - tw.n) };
  }

  function roll(p, floors, asc) {
    const a = p.acct, luck = 1 + C.ASC * asc, out = { xu: 0, cr: {}, food: {}, gear: [] };
    for (let f = 1; f <= floors; f++) {
      out.xu += C.XU;
      for (const [id, [from, base, per]] of Object.entries(C.CR)) if (f >= from && hit((base + per * f) * luck)) out.cr[id] = (out.cr[id] || 0) + 1;
      if (hit(C.FOOD)) { const ids = Object.keys(a.food), id = ids[Math.floor(rng() * ids.length)]; out.food[id] = (out.food[id] || 0) + 1; }
      if (hit(C.GEAR(f) * luck) && a.gear.length + out.gear.length < A.MAX_GEAR) {
        const slot = G.SLOTS[Math.floor(rng() * G.SLOTS.length)].id, set = G.SETS[pick(G.SETS.map((s) => (s.tier === 'Common' ? s.w : s.w * (0.6 + 0.12 * f))))].id;
        out.gear.push({ g: `${slot}-${set}`, s: pick(C.STAR(f)), q: +(0.88 + rng() * 0.24).toFixed(3) });
      }
    }
    return out;
  }

  function end(id, { run, cleared, win }) {
    const p = players[id], tw = today(p.tw), r = tw.run, a = p.acct;
    if (!r || r.id !== run) A.fail('Lượt leo này đã nhận thưởng rồi');
    tw.run = null; // xóa trước khi trao, nên không nhận được hai lần
    const floors = Math.max(0, Math.min(10, Math.floor(Number(cleared)) || 0, Math.floor((now() - r.at) / 1000 / C.MIN_SEC)));
    tw.best = Math.max(tw.best, floors);
    if (win && floors === 10 && r.asc === tw.asc && tw.asc < 5) tw.asc++;
    if (!floors) return null;
    if (tw.n >= C.RUNS) return { out: true };
    tw.n++;
    const got = roll(p, floors, r.asc);
    A.move(a, 'xu', got.xu, 'Thưởng Tháp Mây');
    for (const [k, n] of Object.entries(got.cr)) a.cr[k] += n;
    for (const [k, n] of Object.entries(got.food)) a.food[k] += n;
    got.gear = got.gear.map((g) => A.addGear(a, g.g, g.s, g.q));
    if (!tw.first && floors >= C.FIRST.floor) { tw.first = true; got.hub = C.FIRST.hub; A.move(a, 'hub', got.hub, 'Lượt tháp đầu ngày', got.hub); }
    got.left = C.RUNS - tw.n;
    return got;
  }
  return { start, end, roll };
};
