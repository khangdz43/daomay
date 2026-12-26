// Đếm nhiệm vụ ngày và điểm sự kiện từ những lệnh đã thành công, trao quà đúng một lần.
const A = require('../js/account.js'), N = require('../js/nhiem-vu.js'), { THAP } = require('./cau-hinh.js');

module.exports = ({ players, now, give }) => {
  // Chụp vài con số trước khi chạy lệnh, để biết lệnh vừa làm được bao nhiêu.
  const look = (id) => { const p = players[id]; return { harvest: p.st.harvest, eggs: p.farm.eggs, fish: p.farm.pond.fish.length, run: p.tw.run ? { ...p.tw.run } : null }; };

  function add(p, k, n = 1) {
    if (!(n > 0)) return;
    const t = now(), a = p.acct, q = a.nv = N.nv(a, t), e = a.sk = N.sk(a, t);
    q.n[k] = Math.min(9999, (q.n[k] || 0) + n);
    const pt = Math.min(N.rate(k, t) * n, Math.max(0, N.cap(t) - e.dp)); e.pt += pt; e.dp += pt;
  }

  function on(id, name, body = {}, was = null) {
    const p = players[id], d = body.do;
    if (name === 'farm' && was) {
      if (d === 'plant') add(p, 'plant'); if (d === 'feed') add(p, 'hen');
      add(p, 'harvest', p.st.harvest - was.harvest); if (d === 'eggs') add(p, 'eggs', p.farm.eggs - was.eggs); if (d === 'fishing') add(p, 'fish', was.fish - p.farm.pond.fish.length);
    } else if (name === 'tower' && d === 'end' && was && was.run) {
      const r = was.run, n = Math.max(0, Math.min(Math.floor(Number(body.cleared)) || 0, Math.floor((now() - r.at) / 1000 / THAP.MIN_SEC))), from = (r.from || 1) - 1, few = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
      add(p, 'run', n ? 1 : 0); add(p, 'floor', n); add(p, 'boss', Math.floor((from + n) / 5) - Math.floor(from / 5));
      add(p, 'perfect', few(body.perfects, 12 * (n + 1))); add(p, 'ult', few(body.ults, 3 * (n + 1))); // trình duyệt báo lên, nên giới hạn theo số tầng
    } else if (name === 'acct') { const k = { petfeed: 'pet', petup: 'petup', gearup: 'gearup' }[d]; if (k) add(p, k); }
    else if (name === 'map' && d === 'say') add(p, 'say');
    else if (name === 'dau') { add(p, 'dau'); if (body.win) add(p, 'win'); }
  }

  const take = (list, id) => { const x = list.find((q) => (q.id === undefined ? q.i : q.id) === id); if (!x) A.fail('Không có phần quà này'); if (x.got) A.fail('Quà này đã nhận rồi'); if (x.n < x.need) A.fail('Chưa đủ để nhận quà này'); return x; };
  function run(id, body) {
    const p = players[id], a = p.acct, t = now();
    if (body.do === 'nv') {
      const box = N.BOXES.some((b) => b.id === body.id), x = take(box ? N.boxes(a, t) : N.list(a, t), body.id);
      a.nv = N.nv(a, t); a.nv.c.push(x.id); if (!box) add(p, 'quest');
      return { title: x.text || `Rương ${x.need} nhiệm vụ`, gift: give(p, x.gift, 'Nhiệm vụ ngày'), open: [] };
    }
    if (body.do === 'sk') {
      const x = take(N.marks(a, t), body.i); a.sk = N.sk(a, t); a.sk.c.push(x.i);
      return { title: `${N.event(t).name}, mốc ${x.need} điểm`, gift: give(p, x.gift, 'Quà sự kiện'), open: [] };
    }
    return A.fail('Không hiểu yêu cầu');
  }
  return { look, on, run };
};
