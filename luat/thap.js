// Phần thưởng Tháp Mây. Trận leo tháp chạy ở trình duyệt, nên máy chủ tự quay đồ và chỉ tin số tầng hợp với thời gian đã chơi.
const crypto = require('crypto');
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), { THAP: C, GIO } = require('./cau-hinh.js');
const day = (t) => new Date(t + 7 * GIO).toISOString().slice(0, 10); // ngày Việt Nam

module.exports = ({ players, now, rng = Math.random }) => {
  const hit = (pct) => rng() * 100 < pct;
  const pick = (weights) => { let left = rng() * weights.reduce((x, y) => x + y, 0); const i = weights.findIndex((w) => (left -= w) < 0); return i < 0 ? 0 : i; };
  const today = (tw) => { if (tw.day !== day(now())) { tw.day = day(now()); tw.n = 0; tw.first = false; } return tw; };

  // from: tầng bắt đầu, từ 1 tới tầng kế tiếp của tầng cao nhất đã qua.
  function start(id, from = 1) {
    const p = players[id], tw = today(p.tw), top = p.acct.tower + 1;
    if (!Number.isInteger(from) || from < 1 || from > top) A.fail(`Bạn chọn được từ tầng 1 tới tầng ${top}`);
    tw.run = { id: crypto.randomBytes(6).toString('hex'), at: now(), from };
    A.tire(p.acct);
    return { run: tw.run.id, left: Math.max(0, C.RUNS - tw.n) };
  }
  // Số tầng đã qua trong lượt, chỉ tin tới mức thời gian cho phép.
  const passed = (r, n) => Math.max(0, Math.min(Math.floor(Number(n)) || 0, Math.floor((now() - r.at) / 1000 / C.MIN_SEC)));
  const save = (a, r, n) => { if (n) a.tower = Math.max(a.tower, r.from - 1 + n); };
  // Qua tầng nào ghi tầng đó, nên lỡ tắt máy giữa chừng vẫn không mất.
  function mark(id, { run, cleared }) { const p = players[id], r = p.tw.run; if (r && r.id === run) save(p.acct, r, passed(r, cleared)); return ''; }

  function roll(p, floors, from = 1) {
    const a = p.acct, out = { xu: 0, cr: {}, food: {}, gear: [] };
    for (let i = Math.max(0, floors - C.PER_RUN); i < floors; i++) {
      const real = from + i, f = Math.min(C.CAP, real);
      out.xu += C.XU(real);
      for (const [id, [at, base, per]] of Object.entries(C.CR)) if (f >= at && hit(base + per * f)) out.cr[id] = (out.cr[id] || 0) + 1;
      if (hit(C.FOOD)) { const ids = Object.keys(a.food), id = ids[Math.floor(rng() * ids.length)]; out.food[id] = (out.food[id] || 0) + 1; }
      if (hit(C.GEAR(f)) && a.gear.length + out.gear.length < A.MAX_GEAR) {
        const slot = G.SLOTS[Math.floor(rng() * G.SLOTS.length)].id, set = G.SETS[pick(G.SETS.map((s) => (s.tier === 'Common' ? s.w : s.w * (0.6 + 0.12 * f))))].id;
        out.gear.push({ g: `${slot}-${set}`, s: pick(C.STAR(f)), q: +(0.88 + rng() * 0.24).toFixed(3) });
      }
    }
    return out;
  }

  function end(id, { run, cleared }) {
    const p = players[id], tw = today(p.tw), r = tw.run, a = p.acct;
    if (!r || r.id !== run) A.fail('Lượt leo này đã nhận thưởng rồi');
    tw.run = null; // xóa trước khi trao, nên không nhận được hai lần
    const from = r.from || 1, floors = passed(r, cleared);
    save(a, { from }, floors);
    if (!floors) return null;
    if (tw.n >= C.RUNS) return { out: true };
    tw.n++;
    const got = roll(p, floors, from);
    A.move(a, 'xu', got.xu, 'Thưởng Tháp Mây');
    for (const [k, n] of Object.entries(got.cr)) a.cr[k] += n;
    for (const [k, n] of Object.entries(got.food)) a.food[k] += n;
    got.gear = got.gear.map((g) => A.addGear(a, g.g, g.s, g.q));
    if (!tw.first && from - 1 + floors >= C.FIRST.floor) { tw.first = true; got.hub = C.FIRST.hub; A.move(a, 'hub', got.hub, 'Lượt tháp đầu ngày', got.hub); }
    got.left = C.RUNS - tw.n;
    return got;
  }
  return { start, mark, end, roll };
};
