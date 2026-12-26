// Dân làng: nhân vật do máy điều khiển đi lại trong Thế giới, có hồ sơ và nông trại để ghé thăm.
// Họ nằm ngoài `players`, nên không có mặt ở Chợ, bảng xếp hạng, ghép trận hay giải thưởng, và không nhặt tinh thể của người chơi.
// BAO_HIEU = true thì tên có thêm chữ "Dân làng" để người chơi biết đây là máy.
const crypto = require('crypto');
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), P = require('../js/pvp.js'), L = require('../js/dia-hinh.js');
const { VUON, KENH, GIO, DAN } = require('./cau-hinh.js');
const LINES = ['Chào cả làng', 'Hôm nay trời đẹp ghê', 'Ai săn tinh thể không?', 'Mới thu xong mẻ ngô', 'Tháp hôm nay leo sướng thật', 'Cá trong ao lớn nhanh quá', 'Gà nhà mình đẻ nhiều lắm', 'Đi dạo một vòng cho mát', 'Đồ mới xinh ghê', 'Chợ hôm nay đông vui', 'hihi', 'Ra hồ ngắm cảnh không', 'Pet của bạn dễ thương quá', 'Nghỉ tí rồi leo tháp tiếp'];

module.exports = ({ players, book, now, farm }) => {
  if (!book.dan) book.dan = crypto.randomBytes(8).toString('hex'); // giữ nguyên qua các lần khởi động lại, nên dân làng luôn là những người cũ
  const all = new Map(), rooms = [], used = new Set(Object.values(players).map((p) => p.name));

  function make(ch, i) {
    const h = crypto.createHash('sha256').update(`${book.dan}|${ch}|${i}`).digest(), r = L.rng(h.readInt32LE(0)), one = (l) => l[Math.floor(r() * l.length)];
    let name; do name = (DAN.BAO_HIEU ? 'Dân làng ' : 'Mây ') + (1000 + Math.floor(r() * 9000)); while (used.has(name)); used.add(name);
    const a = A.fresh(false), lv = 1 + Math.floor(r() ** 1.7 * 45); A.choose(a, one(Object.keys(P.HERO)));
    A.card(a, a.hero).lv = lv;
    const id = one(Object.keys(P.PET)), giap = A.info(id).kind === 'giap', pet = A.give(a, giap ? `${id}:${one(['Common', 'Common', 'Rare', 'Rare', 'Epic'])}` : id, { lv: 1 + Math.floor(r() * Math.min(30, lv)), star: 1 + Math.floor(r() * 3) }); a.pet = pet.u;
    const set = one(G.SETS).id; for (const s of G.SLOTS) if (r() < 0.3 + lv / 50) { const g = A.addGear(a, `${s.id}-${r() < 0.7 ? set : 'may'}`, Math.min(4, Math.floor(r() * (1 + lv / 12))), 1); a.wear[s.id] = g.u; }
    a.tower = Math.floor(lv * (0.8 + r()));
    const coops = 3 + Math.floor(r() * lv / 8), hens = Math.floor(r() * (coops + 1)), plots = 4 + Math.floor(r() * Math.min(8, lv / 4)), pond = 4 + 2 * Math.floor(r() * 3);
    return { id: h.toString('hex', 8, 16), ch, r, seed: h.readUInt16LE(4), p: { name, dan: true, acct: a, rating: 880 + Math.floor(r() * 12) * 10 + lv * 9, soc: { fr: [], req: [], bl: [], mute: false }, farm: { plots: Array(plots).fill(null), hens: Array.from({ length: hens }, (_, k) => ({ u: k + 1, fed: 0, lay: 0 })), coops, eggs: 0, uid: 99, house: 1 + Math.floor(r() * lv / 9), pond: { size: pond, fish: [] } } } };
  }
  for (let ch = 1; ch <= KENH.MAX; ch++) rooms[ch] = { t: 0, talk: 0, list: Array.from({ length: DAN.MOI_KENH }, (_, i) => { const b = make(ch, i); all.set(b.id, b); return b; }) };

  // Mỗi người vào ra theo giờ riêng: cứ 20 phút đổi một lần, khoảng 3/4 số người có mặt.
  const here = (b, t) => ((Math.imul(Math.floor(t / 12e5 + b.seed / 977) + b.seed * 31, 2654435761) >>> 0) % 100) < 75;
  const count = (ch, real, t = now()) => Math.min(rooms[ch].list.filter((b) => here(b, t)).length, Math.max(DAN.IT_NHAT, DAN.MOI_KENH - Math.floor(real / 2))); // đông người thật thì dân làng bớt đi

  function goal(b) {
    const k = b.r(), q = L.PLACES[Math.floor(b.r() * L.PLACES.length)], a = b.r() * 6.28, d = 3 + b.r() * q.r;
    [b.tx, b.tz] = k < 0.55 ? L.push(q.x + Math.cos(a) * d, q.z + Math.sin(a) * d) : k < 0.8 ? L.push(Math.cos(a) * (4 + b.r() * 16), Math.sin(a) * (4 + b.r() * 16)) : (({ x, y }) => [L.metre(x), L.metre(y)])(L.spot(b.r));
    b.v = 3.6 + b.r() * 2.6; b.stop = 0; b.stuck = 0;
  }
  function walk(b, dt, t) {
    if (b.x === undefined) { goal(b); b.x = b.tx; b.z = b.tz; b.stop = t + b.r() * 9e3; return; }
    if (b.stop) { if (t > b.stop) goal(b); return; }
    for (let left = dt; left > 0; left -= 0.25) {
      const s = Math.min(0.25, left), dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz), go = b.v * s;
      if (d < 0.6 || b.stuck > 6) { b.stop = t + 2e3 + b.r() ** 2 * 22e3; return; }
      const side = b.stuck ? (b.seed % 2 ? 1 : -1) * 0.9 : 0, c = Math.cos(side), n = Math.sin(side), k = Math.min(go, d) / d, [x, z] = L.push(b.x + (dx * c - dz * n) * k, b.z + (dx * n + dz * c) * k); // vướng nhà, cây thì lách sang bên
      b.stuck = Math.hypot(b.tx - x, b.tz - z) > d - go * 0.3 ? b.stuck + 1 : Math.max(0, b.stuck - 0.5); b.x = x; b.z = z;
    }
  }
  // Những người đang có mặt ở kênh, đã đi thêm một đoạn từ lần xem trước. talk(người, câu): báo một lời nói.
  function list(ch, real, talk) {
    const m = rooms[ch]; if (!m) return [];
    const t = now(), gap = t - m.t, live = m.list.filter((b) => here(b, t)).slice(0, count(ch, real, t));
    if (gap > 50) { for (const b of live) { if (gap > 6e4) b.x = undefined; walk(b, Math.min(4, gap / 1000), t); } m.t = t; }
    if (!m.talk || t - m.talk > 3e5) m.talk = t + 2e4 + Math.random() * 6e4;
    if (t > m.talk && live.length) { const b = live[Math.floor(Math.random() * live.length)]; b.say = LINES[Math.floor(Math.random() * LINES.length)]; b.said = t; talk(b.id, b.say); m.talk = t + 5e4 + Math.random() * 1e5; }
    return live.map((b) => ({ id: b.id, x: L.unit(b.x), y: L.unit(b.z), say: b.say, said: b.said || 0 }));
  }

  // Nông trại luôn đang làm dở: cây, cá lớn theo đồng hồ, mỗi ô một nhịp riêng, chín rồi một lúc sau thì trồng lứa mới.
  function tend(b) {
    const t = now(), f = b.p.farm, crops = Object.entries(VUON.CROPS), fish = Object.entries(VUON.FISH);
    const turn = (list, i) => { const [k, x] = list[(b.seed + i * 7) % list.length], all = x.time * 1.6, off = ((b.seed * 131 + i * 7919) % 1000) / 1000 * all, at = Math.floor((t - off) / all) * all + off; return { k, at, done: at + x.time, out: t > at + x.time * 1.45 }; };
    f.plots = f.plots.map((_, i) => { const x = turn(crops, i); return x.out ? null : { c: x.k, at: x.at, done: x.done }; });
    f.hens.forEach((h) => { h.fed = t - ((b.seed + h.u * 37) % 9) * GIO; });
    f.pond.fish = Array.from({ length: f.pond.size - (b.seed % 3) }, (_, i) => ({ u: i + 1, ...turn(fish, i) })).filter((x) => !x.out).map(({ u, k, at, done }) => ({ u, k, at, done, fed: false }));
    return b.p;
  }
  const get = (id) => (all.has(id) ? all.get(id).p : null);
  const where = (id) => { const b = all.get(id); return b && here(b, now()) ? b.ch : 0; };
  return { get, where, list, count, farm: (id) => farm.peekOf(tend(all.get(id))), size: all.size };
};
