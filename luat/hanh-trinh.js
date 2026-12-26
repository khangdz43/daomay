// Hành trình tân thủ ở phía máy chủ: đếm việc đã làm, trao quà đúng một lần, chặn tính năng chưa mở.
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), J = require('../js/hanh-trinh.js'), { VUON } = require('./cau-hinh.js');

// Lệnh thuộc tính năng nào. Việc chỉ xem và rút, xem ví thì không bao giờ bị chặn.
const NEED = {
  acct: { buy: 'cua-hang', gear: 'cua-hang', hatch: 'mo-trung', wear: 'trang-bi', gearup: 'trang-bi', toxu: 'vi' },
  farm: { '*': 'vuon', hen: 'ga', feed: 'ga', eggs: 'ga', openCoop: 'ga', stock: 'ao', fishing: 'ao', fishFeed: 'ao', openPond: 'ao', house: 'nha' },
  map: { '*': 'ban-do' }, social: { '*': 'ban-be' }, market: { '*': 'cho-p2p' }, fight: { '*': 'dau-truong' }
};
const FREE = new Set(['view', 'list', 'chat', 'cancel']);

module.exports = ({ players, now }) => {
  function gate(id, name, what) {
    if (FREE.has(what) || !NEED[name]) return;
    const a = players[id].acct, all = NEED[name], own = Object.hasOwn(all, what) ? all[what] : null;
    for (const f of [all['*'], own]) if (f && !J.has(a, f)) A.fail(`${J.FEATURES[f]} mở khi xong bước "${J.STEPS[J.opener(f)].title}"`);
  }

  // Gọi sau khi lệnh đã thành công.
  function on(id, name, body = {}) {
    const p = players[id], j = p.acct.jr;
    if (!j || !j.ev) return;
    const add = (k, n = 1) => { j.ev[k] = Math.min(1000, (j.ev[k] || 0) + n); };
    if (name === 'farm' && (body.do === 'harvest' || body.do === 'harvestAll')) j.ev['farm.harvest'] = p.st.harvest; // thu gộp vẫn tính đủ từng cây
    else if (name === 'market' && (body.do === 'sell' || body.do === 'buy')) add('cho');
    else if (name === 'dau') add('dau');
    else if (J.STEPS.some((s) => s.ev === `${name}.${body.do}`)) add(`${name}.${body.do}`);
  }

  function give(p, g, why) {
    const a = p.acct, out = { ...g, gear: [] };
    if (g.xu) A.move(a, 'xu', g.xu, why);
    if (g.exp) out.up = A.addExp(a, g.exp);
    if (g.ve) a.ve += g.ve;
    for (const [k, n] of Object.entries(g.cr || {})) a.cr[k] += n;
    if (g.food) for (const k of Object.keys(a.food)) a.food[k] += g.food;
    if (g.seed) for (const k of Object.keys(a.seed)) a.seed[k] += g.seed;
    for (const id of g.gear || []) { const real = id.replace('*', A.card(a, a.hero).id); A.addGear(a, real, 0, 1); out.gear.push(real); }
    // Gà tặng chịu đói được 3 ngày cho tới bữa ăn đầu tiên; ăn rồi thì theo luật chung.
    for (let i = 0; i < (g.ga || 0); i++) if (p.farm.hens.length < p.farm.coops) p.farm.hens.push({ u: ++p.farm.uid, fed: now(), lay: 0, max: 3 * VUON.STARVE }); else A.move(a, 'xu', VUON.HEN, why);
    if (g.q) { a.jr.q = a.jr.q || {}; for (const [k, n] of Object.entries(g.q)) a.jr.q[k] = (a.jr.q[k] || 0) + n; }
    return out;
  }

  const acts = {
    // `id` là bước trình duyệt đang thấy: bấm lặp hay gửi lại không nhận nhầm quà bước sau.
    claim(p, body) {
      const a = p.acct, s = J.step(a);
      if (!s || s.id !== body.id) A.fail('Quà này đã nhận rồi');
      if (!J.ready(a)) A.fail(`Chưa xong: ${s.title}`);
      a.jr.i++;
      return { title: s.title, gift: give(p, s.gift, 'Quà Hành trình'), open: s.open || [], last: !J.step(a) };
    },
    day(p) {
      const a = p.acct;
      if (!J.dayReady(a, now())) A.fail('Hôm nay đã nhận quà rồi, mai quay lại nhé');
      const d = a.jr.d; d.day = J.day(now()); d.n++;
      return { title: `Quà ngày ${d.n}/${J.DAYS.length}`, gift: give(p, J.DAYS[d.n - 1], 'Quà 7 ngày đầu'), open: [] };
    },
    moc(p) {
      const a = p.acct;
      if (!J.mocReady(a)) A.fail(`Qua tầng ${((a.jr.m || 0) + 1) * 5} để nhận quà mốc`);
      const k = a.jr.m = (a.jr.m || 0) + 1;
      return { title: `Mốc tầng ${k * 5}`, gift: give(p, J.milestone(k), 'Quà mốc tháp'), open: [] };
    },
    all(p) { if (!J.step(p.acct)) A.fail('Mọi tính năng đã mở rồi'); p.acct.jr.all = true; return ''; }
  };
  const run = (id, body) => (Object.hasOwn(acts, body.do) ? acts[body.do](players[id], body) : A.fail('Không hiểu yêu cầu'));
  return { gate, on, run, give };
};
