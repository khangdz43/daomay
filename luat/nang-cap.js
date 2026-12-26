// Nâng dữ liệu bản cũ lên bản ngũ hành. Chỉ thêm phần còn thiếu; bản cũ được chép riêng trước khi ghi.
const fs = require('fs'), path = require('path'), A = require('../js/account.js'), C = require('./cau-hinh.js'), M = require('./mua.js');
const V = 4;

module.exports = function upgrade({ players, book }, file, now) {
  if (book.v !== V && fs.existsSync(file)) {
    const keep = path.join(path.dirname(file), { 2: 'nguoi-choi.truoc-do-mac.json', 3: 'nguoi-choi.truoc-hanh-trinh.json' }[book.v] || 'nguoi-choi.truoc-ngu-hanh.json');
    if (!fs.existsSync(keep)) fs.copyFileSync(file, keep);
  }
  for (const p of Object.values(players)) player(p, now);
  if (book.v !== V) {
    for (const o of book.orders) {
      if (o.kind) { rare(o); continue; }
      o.kind = A.kindOf(o.item); o.cur = 'hub'; o.qty = 1; o.exp = now + C.CHO.LIVE;
      o.rate = 0.05; // lệnh cũ giữ phí 5% như lúc đăng
      if (o.card) { if (o.kind === 'pet') A.petUp(o.card); } else {
        // Bản cũ giữ thêm 5% phí của người mua. Nay chỉ người bán trả phí, nên trả lại phần đó.
        const back = Math.ceil(o.price * 5) / 100;
        o.hold = o.price; o.promo = 0;
        A.move(players[o.pid].acct, 'hub', back, 'Trả lại phí mua của lệnh cũ');
      }
      rare(o);
    }
    book.v = V;
  }
  const add = { wd: [], wdNext: 0, dep: [], depNext: 0, msgs: {}, reports: [], seasons: [], month: M.monthKey(now), week: M.weekKey(now), hunt: null, beat: now, egg: { from: now, day: '', sold: 0 } };
  for (const k of Object.keys(add)) if (book[k] === undefined) book[k] = add[k];
};

// Con giáp có thêm độ hiếm, nên mã hàng trong Chợ ghi kèm độ hiếm của đúng thẻ đang bán. Giá và tiền giữ không đổi.
function rare(o) { if (o.kind === 'pet' && !o.item.includes(':')) o.item = A.keyOf(o.card || { id: o.item }); }

// Phần dữ liệu người chơi nằm ngoài `acct`, trình duyệt không sửa được.
function player(p, now) {
  const old = !p.acct.jr && !p.acct.needHero;
  A.up(p.acct);
  const add = {
    born: now, rids: [], hist: [], wk: { pts: 0, win: 0, n: 0, real: 0 }, ms: { n: 0, real: 0, win: 0, heroes: {}, pets: {} },
    st: { harvest: 0, match: 0, partners: {} }, tw: { day: '', n: 0, asc: 0, best: 0, run: null },
    soc: { fr: [], req: [], bl: [], mute: false }, farm: { plots: Array(C.VUON.PLOTS).fill(null), coops: C.VUON.COOPS, hens: [], uid: 0, eggs: 0 }
  };
  for (const k of Object.keys(add)) if (p[k] === undefined) p[k] = add[k];
  if (!p.farm.house) p.farm.house = 1;
  // Tầng đã qua của bản cũ (tháp 10 tầng): đã mở độ khó Mây nghĩa là từng qua cả 10 tầng.
  p.acct.tower = Math.max(p.acct.tower, p.tw.best || 0, p.tw.asc ? 10 : 0);
  if (old) p.acct.jr.m = Math.floor(p.acct.tower / 5); // chỉ tặng quà cho các mốc tháp vượt được từ nay
  if (C.THU_NGHIEM && !p.quaThu) {
    p.quaThu = 1;
    A.move(p.acct, 'hub', C.QUA_THU.hub, 'Quà chơi thử', C.QUA_THU.hub);
    A.move(p.acct, 'xu', C.QUA_THU.xu, 'Quà chơi thử');
  }
  if (A.one() && p.acct.xu > 0) { const n = p.acct.xu; p.acct.xu = 0; A.move(p.acct, 'hub', n, 'Gộp số dư cũ', n); }
  if (!p.farm.pond) p.farm.pond = { size: C.VUON.POND, fish: [] };
}
module.exports.player = player;

// Hạ acc thử về sức người chơi mới vài ngày. Giữ tên, trận thắng thua, vườn, bạn bè, lệnh rút và lệnh chợ.
module.exports.lower = function lower(p, rating) {
  if (p.low) return;
  const a = p.acct, CAP = { hub: 1500, xu: 300 };
  p.low = 1; p.rating = Math.min(p.rating, rating);
  for (const cur of ['hub', 'xu']) if (a[cur] > CAP[cur]) A.move(a, cur, CAP[cur] - a[cur], 'Hạ cấp acc thử');
  const kind = (k) => a.cards.filter((c) => A.kindOf(c.id) === k), heroes = kind('hero').sort((x, y) => (y.u === a.hero) - (x.u === a.hero)).slice(0, 2);
  if (!kind('pet').some((c) => c.id === 'meo-may')) A.give(a, 'meo-may');
  const seen = new Set(), pets = kind('pet').filter((c) => ['meo-may', 'cu-den', 'ty'].includes(c.id) && !seen.has(c.id) && seen.add(c.id));
  for (const h of heroes) { h.lv = Math.min(h.lv, 10); h.exp = 0; }
  for (const c of pets) { c.star = 1; c.lv = Math.min(c.lv, 5); }
  a.cards = [...heroes, ...pets]; a.pet = pets.find((c) => c.id === 'meo-may').u;
  a.gear = a.gear.slice(0, 3); for (const g of a.gear) g.s = Math.min(g.s, 1);
  for (const s of Object.keys(a.wear)) if (!a.gear.some((g) => g.u === a.wear[s])) delete a.wear[s];
  for (const [box, max] of [[a.cr, 10], [a.food, 10], [a.seed, 5]]) for (const k of Object.keys(box)) box[k] = Math.min(box[k], max);
  a.egg = Math.min(a.egg, 5);
};
