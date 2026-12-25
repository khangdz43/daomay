// Vườn: ô đất, cây trồng, chuồng gà, trứng. Mọi mốc thời gian lấy từ đồng hồ máy chủ.
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), C = require('./cau-hinh.js').VUON, GIO = require('./cau-hinh.js').GIO;
const { fail } = A;

module.exports = ({ players, now, rng = Math.random }) => {
  const log = (p, text) => { p.acct.log = [{ at: now(), text }, ...(p.acct.log || [])].slice(0, 50); };
  const crop = (id) => (Object.hasOwn(C.CROPS, id) ? C.CROPS[id] : fail('Không có hạt giống này'));
  const names = global.DM.CROPS;
  const bonus = (p) => G.total(A.worn(p.acct));

  // Gà đói quá 24 giờ thì chết. Gọi trước mọi thao tác nên kết quả luôn khớp giờ hiện tại.
  function sweep(p) {
    const t = now(), f = p.farm, dead = f.hens.filter((h) => t - h.fed >= C.STARVE);
    if (!dead.length) return;
    f.hens = f.hens.filter((h) => t - h.fed < C.STARVE);
    // Trứng gà đã đẻ trước khi chết vẫn được giữ lại.
    const left = dead.reduce((n, h) => n + laid(h, h.fed + C.STARVE), 0);
    p.acct.egg += left;
    log(p, `${dead.length} con gà đã chết vì đói 24 giờ${left ? `, nhặt lại ${left} trứng` : ''}`);
  }
  const laid = (h, t) => (h.lay ? Math.min(C.NEST, Math.max(0, Math.floor((t - h.lay) / C.LAY))) : 0);

  // Máy chủ tắt bao lâu thì giờ ăn của gà lùi lại bấy lâu: không con gà nào chết vì máy chủ nghỉ.
  function pause(ms) { if (ms > 0) for (const p of Object.values(players)) for (const h of p.farm.hens) h.fed = Math.min(now(), h.fed + ms); }

  function view(p) {
    sweep(p);
    const t = now(), f = p.farm, b = bonus(p);
    return {
      now: t, plots: f.plots.map((x) => x && { c: x.c, at: x.at, done: x.done }), eggs: f.eggs, coops: f.coops, bonus: { egg: b.egg, time: b.time },
      hens: f.hens.map((h) => { const left = Math.max(0, C.STARVE - (t - h.fed)); return { u: h.u, full: Math.round((left / C.STARVE) * 100), left, warn: C.WARN.filter((x) => left <= x * GIO).length, eggs: laid(h, t), next: h.lay ? h.lay + (laid(h, t) + 1) * C.LAY : 0 }; }),
      cost: { plot: f.plots.length < C.MAX_PLOTS ? C.PLOT_COST(f.plots.length) : 0, coop: f.coops < C.MAX_COOPS ? C.COOP_COST(f.coops) : 0, coopEggs: C.COOP_EGGS(f.coops), hen: C.HEN },
      crops: Object.fromEntries(Object.entries(C.CROPS).map(([id, c]) => [id, { seed: c.seed, time: Math.round(c.time * (1 - b.time / 100)), yield: c.yield }]))
    };
  }
  // Khách chỉ thấy những gì nhìn thấy được ngoài vườn.
  const peek = (p) => { sweep(p); const t = now(); return { now: t, plots: p.farm.plots.map((x) => x && { c: x.c, at: x.at, done: x.done }), hens: p.farm.hens.length, coops: p.farm.coops }; };

  const plot = (p, i) => (Number.isInteger(i) && i >= 0 && i < p.farm.plots.length ? i : fail('Không có ô đất này'));
  const acts = {
    seed(p, { c, n }) {
      const x = crop(c), a = p.acct;
      if (!Number.isInteger(n) || n < 1 || n > 50) fail('Số hạt từ 1 tới 50');
      A.move(a, 'xu', -x.seed * n, `Mua ${n} hạt ${names[c].name}`); a.seed[c] += n;
      return `Đã mua ${n} hạt ${names[c].name}`;
    },
    plant(p, { i, c }) {
      const x = crop(c), a = p.acct;
      if (p.farm.plots[plot(p, i)]) fail('Ô này đang có cây');
      if (a.seed[c] < 1) fail(`Hết hạt ${names[c].name}`);
      a.seed[c]--;
      const t = now();
      p.farm.plots[i] = { c, at: t, done: t + Math.round(x.time * (1 - bonus(p).time / 100)) };
      return '';
    },
    harvest(p, { i }) {
      const x = p.farm.plots[plot(p, i)];
      if (!x) fail('Ô này đã thu hoạch rồi');
      if (now() < x.done) fail('Cây chưa lớn xong');
      p.farm.plots[i] = null; // dọn ô trước, nên bấm lặp không thu được lần hai
      let left = rng() * 100, n = crop(x.c).yield.findIndex((w) => (left -= w) < 0) + 1;
      if (!n) n = 1;
      p.acct.food[x.c] += n; p.st.harvest++;
      return `Thu được ${n} ${names[x.c].name}`;
    },
    openPlot(p) {
      const f = p.farm;
      if (f.plots.length >= C.MAX_PLOTS) fail('Vườn đã đủ ô');
      A.move(p.acct, 'xu', -C.PLOT_COST(f.plots.length), 'Mở ô đất'); f.plots.push(null);
      return 'Đã mở thêm ô đất';
    },
    hen(p) {
      const f = p.farm;
      if (f.hens.length >= f.coops) fail('Chuồng đã đầy, hãy mở thêm ô');
      A.move(p.acct, 'xu', -C.HEN, 'Mua gà'); f.hens.push({ u: ++f.uid, fed: now(), lay: 0 });
      return 'Gà mới về chuồng, cho ăn để gà bắt đầu đẻ';
    },
    feed(p, { u }) {
      const a = p.acct, h = p.farm.hens.find((x) => x.u === u) || fail('Không có con gà này');
      if (now() - h.fed < C.STARVE * 0.1 && h.lay) fail('Gà còn no lắm');
      const miss = Object.keys(a.food).filter((id) => a.food[id] < 1);
      if (miss.length) fail(`Gà cần đủ 3 loại, còn thiếu ${miss.map((id) => names[id].name).join(', ')}`);
      for (const id of Object.keys(a.food)) a.food[id]--;
      h.fed = now(); if (!h.lay) h.lay = now();
      return 'Gà đã no';
    },
    eggs(p) {
      const t = now(), b = bonus(p);
      let n = 0, got = 0;
      for (const h of p.farm.hens) { const k = laid(h, t); if (!k) continue; h.lay = k >= C.NEST ? t : h.lay + k * C.LAY; n += k; for (let i = 0; i < k; i++) got += rng() * 100 < b.egg ? 2 : 1; }
      if (!n) fail('Chưa có trứng');
      p.acct.egg += got; p.farm.eggs += n;
      return `Nhặt được ${got} trứng`;
    },
    openCoop(p) {
      const f = p.farm;
      if (f.coops >= C.MAX_COOPS) fail('Chuồng đã tối đa');
      if (f.eggs < C.COOP_EGGS(f.coops)) fail(`Cần thu tổng ${C.COOP_EGGS(f.coops)} trứng, bạn đã thu ${f.eggs}`);
      A.move(p.acct, 'xu', -C.COOP_COST(f.coops), 'Mở ô chuồng'); f.coops++;
      return 'Đã mở thêm ô chuồng';
    }
  };
  function run(id, body) {
    const p = players[id];
    sweep(p);
    if (body.do === 'view') return '';
    if (!Object.hasOwn(acts, body.do)) fail('Không hiểu yêu cầu');
    return acts[body.do](p, body);
  }
  return { run, view: (id) => view(players[id]), peek: (id) => peek(players[id]), pause };
};
