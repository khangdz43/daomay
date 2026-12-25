// Nâng dữ liệu bản cũ lên bản ngũ hành. Chỉ thêm phần còn thiếu; bản cũ được chép riêng trước khi ghi.
const fs = require('fs'), path = require('path'), A = require('../js/account.js'), C = require('./cau-hinh.js'), M = require('./mua.js');
const V = 2;

module.exports = function upgrade({ players, book }, file, now) {
  if (book.v !== V && fs.existsSync(file)) {
    const keep = path.join(path.dirname(file), 'nguoi-choi.truoc-ngu-hanh.json');
    if (!fs.existsSync(keep)) fs.copyFileSync(file, keep);
  }
  for (const p of Object.values(players)) player(p, now);
  if (book.v !== V) {
    for (const o of book.orders) {
      if (o.kind) continue;
      o.kind = A.kindOf(o.item); o.cur = 'hub'; o.qty = 1; o.exp = now + C.CHO.LIVE;
      o.rate = 0.05; // lệnh cũ giữ phí 5% như lúc đăng
      if (o.card) { if (o.kind === 'pet') A.petUp(o.card); } else {
        // Bản cũ giữ thêm 5% phí của người mua. Nay chỉ người bán trả phí, nên trả lại phần đó.
        const back = Math.ceil(o.price * 5) / 100;
        o.hold = o.price; o.promo = 0;
        A.move(players[o.pid].acct, 'hub', back, 'Trả lại phí mua của lệnh cũ');
      }
    }
    book.v = V;
  }
  const add = { wd: [], wdNext: 0, msgs: {}, reports: [], seasons: [], month: M.monthKey(now), week: M.weekKey(now), hunt: null, beat: now };
  for (const k of Object.keys(add)) if (book[k] === undefined) book[k] = add[k];
};

// Phần dữ liệu người chơi nằm ngoài `acct`, trình duyệt không sửa được.
function player(p, now) {
  A.up(p.acct);
  const add = {
    born: now, rids: [], hist: [], wk: { pts: 0, win: 0, n: 0, real: 0 }, ms: { n: 0, real: 0, win: 0, heroes: {}, pets: {} },
    st: { harvest: 0, match: 0, partners: {} }, tw: { day: '', n: 0, asc: 0, best: 0, run: null },
    soc: { fr: [], req: [], bl: [], mute: false }, farm: { plots: Array(C.VUON.PLOTS).fill(null), coops: C.VUON.COOPS, hens: [], uid: 0, eggs: 0 }
  };
  for (const k of Object.keys(add)) if (p[k] === undefined) p[k] = add[k];
}
module.exports.player = player;
