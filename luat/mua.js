// Mùa giải: tuần chốt 00:00 thứ Hai (UTC), tháng chốt 00:00 ngày 1 (UTC).
const { MUA: C, NGAY } = require('./cau-hinh.js');
const monthKey = (t) => new Date(t).toISOString().slice(0, 7);
// Khóa tuần là ngày thứ Hai mở đầu tuần. 1970-01-01 là thứ Năm nên lệch 3 ngày.
const weekKey = (t) => { const d = Math.floor(t / NGAY); return new Date((d - ((d + 3) % 7)) * NGAY).toISOString().slice(0, 10); };
module.exports = { monthKey, weekKey };

module.exports.create = ({ players, book, now, test }) => {
  const A = require('../js/account.js'), P = require('../js/pvp.js');
  const seen = (p) => test || !p.test;
  const live = () => Object.entries(players).filter(([, p]) => seen(p));

  function give(p, prize, why) {
    const a = p.acct;
    for (const [k, n] of Object.entries(prize)) {
      if (k === 'hub') A.move(a, 'hub', n, why, C.H_RUT_DUOC ? 0 : n); else if (k === 'xu') A.move(a, 'xu', n, why); else a.cr[k] += n;
    }
    a.log = [{ at: now(), text: `${why}: ${say(prize)}` }, ...(a.log || [])].slice(0, 50);
  }
  const NAMES = { hub: 'Hub', xu: 'xu', trang: 'tinh thể trắng', xanh: 'tinh thể xanh lá', vang: 'tinh thể vàng', tim: 'tinh thể tím', do: 'tinh thể đỏ' };
  const say = (z) => Object.entries(z).map(([k, n]) => `${n} ${NAMES[k]}`).join(', ');
  const prizeAt = (table, i) => (table.find(([upTo]) => i < upTo) || [])[1];

  // Tiến độ điều kiện nhận thưởng: mỗi mục là [đang có, cần].
  const old = (p) => Math.floor((now() - p.born) / NGAY);
  function goal(p, kind) {
    const N = C.NEED[kind], s = kind === 'week' ? p.wk : p.ms, foes = Object.entries(s.foes || {}).filter(([id]) => players[id] && old(players[id]) >= C.AGE);
    return { match: [foes.reduce((n, [, k]) => n + Math.min(k, N.same), 0), N.match], foes: [foes.length, N.foes], days: [(s.days || []).length, N.days], age: [old(p), C.AGE] };
  }
  const fit = (p, kind) => Object.values(goal(p, kind)).every(([have, need]) => have >= need);

  const items = (key) => live().flatMap(([id, p]) => Object.entries(p.ms[key]).map(([item, r]) => ({ id, item, name: p.name, win: r.win, n: r.n }))).filter((x) => x.win).sort((a, b) => b.win - a.win || b.win / b.n - a.win / a.n);

  function close(kind, key) {
    const week = kind === 'week';
    const list = live().filter(([, p]) => (week ? p.wk.n : p.ms.n) > 0)
      .map(([id, p]) => ({ id, name: p.name, rating: p.rating, score: week ? p.wk.pts : p.rating, win: week ? p.wk.win : p.ms.win, n: week ? p.wk.n : p.ms.n, real: week ? p.wk.real : p.ms.real, hero: A.team(p.acct).hero }))
      .sort((a, b) => b.score - a.score || b.win - a.win);
    const label = week ? `tuần ${key}` : `mùa ${key}`;
    // Chỉ người đủ điều kiện mới nhận thưởng; người không đủ vẫn có tên trên bảng, giải chuyển cho người kế tiếp.
    list.filter((x) => fit(players[x.id], kind)).forEach((x, i) => { const z = prizeAt(week ? C.WEEKLY : C.MONTHLY, i); if (z) { x.prize = say(z); give(players[x.id], z, `Thưởng hạng ${i + 1} ${label}`); } });
    const rec = { kind, key, at: now(), players: list.slice(0, 50) };
    if (!week) for (const k of ['heroes', 'pets']) { rec[k] = items(k).slice(0, 10); const top = rec[k].find((x) => fit(players[x.id], kind)); if (top) { top.prize = say(C.ITEM); give(players[top.id], C.ITEM, `${k === 'heroes' ? 'Anh hùng' : 'Pet'} đứng đầu ${label}`); } }
    if (list.length) book.seasons = [rec, ...book.seasons].slice(0, 80);
    for (const p of Object.values(players)) {
      if (week) p.wk = { pts: 0, win: 0, n: 0, real: 0, foes: {}, days: [] };
      else { p.ms = { n: 0, real: 0, win: 0, heroes: {}, pets: {}, foes: {}, days: [] }; p.rating = P.START; }
    }
  }

  const due = () => book.week !== weekKey(now()) || book.month !== monthKey(now());
  // Trận đang đánh lúc chốt vẫn tính cho mùa cũ: máy chủ ngừng ghép trận mới cho tới khi các trận đó xong (dưới 75 giây).
  function roll(fighting) {
    if (!due()) return false;
    if (fighting) return true;
    if (book.week !== weekKey(now())) { close('week', book.week); book.week = weekKey(now()); }
    if (book.month !== monthKey(now())) { close('month', book.month); book.month = monthKey(now()); }
    return false;
  }

  function record(p, { win, bot, hero, pet, delta, foe, foeId }) {
    const W = C.WEEK, day = new Date(now()).toISOString().slice(0, 10);
    let over = false; // đã đấu quá nhiều với người này trong tuần thì không cộng điểm tuần nữa
    if (!bot && foeId) for (const s of [p.wk, p.ms]) {
      if (!s.foes) s.foes = {};
      if (!s.days) s.days = [];
      s.foes[foeId] = (s.foes[foeId] || 0) + 1;
      if (!s.days.includes(day)) s.days.push(day);
      if (s === p.wk) over = s.foes[foeId] > C.NEED.week.same;
    }
    p.wk.n++; p.ms.n++; if (win) { p.wk.win++; p.ms.win++; }
    if (!bot) { p.wk.real++; p.ms.real++; p.st.match++; }
    p.wk.pts += bot ? (win ? W.botWin : 0) : over ? 0 : win ? W.win : W.loss;
    for (const [b, id] of [[p.ms.heroes, hero], [p.ms.pets, pet]]) { const r = b[id] || (b[id] = { win: 0, n: 0 }); r.n++; if (win) r.win++; }
    p.hist = [{ at: now(), win, bot, delta, foe: bot ? 'Máy tập luyện' : foe }, ...p.hist].slice(0, 30);
  }

  const nextWeek = () => Date.parse(weekKey(now())) + 7 * NGAY, nextMonth = () => { const d = new Date(now()); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };
  const pub = (id) => (r) => ({ ...r, players: r.players.map(({ id: x, ...q }) => ({ ...q, me: x === id })), heroes: (r.heroes || []).map(({ id: x, ...q }) => ({ ...q, me: x === id })), pets: (r.pets || []).map(({ id: x, ...q }) => ({ ...q, me: x === id })) });
  const past = (id) => book.seasons.map(pub(id));
  const weekTop = (id) => live().filter(([, p]) => p.wk.n).map(([x, p]) => ({ me: x === id, name: p.name, rating: p.rating, pts: p.wk.pts, win: p.wk.win, n: p.wk.n, hero: A.team(p.acct).hero, pet: A.team(p.acct).pet })).sort((a, b) => b.pts - a.pts || b.win - a.win).slice(0, 50);
  const prizes = { week: C.WEEKLY.map(([n, z]) => [n, say(z)]), month: C.MONTHLY.map(([n, z]) => [n, say(z)]), need: C.NEED, age: C.AGE };
  const goals = (id) => ({ week: goal(players[id], 'week'), month: goal(players[id], 'month') });
  return { goals, roll, record, past, weekTop, nextWeek, nextMonth, prizes };
};
