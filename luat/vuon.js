// Vườn: ô đất, cây trồng, chuồng gà, trứng, ao cá. Mọi mốc thời gian lấy từ đồng hồ máy chủ.
const A = require('../js/account.js'), C = require('./cau-hinh.js').VUON, GIO = require('./cau-hinh.js').GIO;
const { fail } = A;

module.exports = ({ players, now, rng = Math.random }) => {
  const log = (p, text) => { p.acct.log = [{ at: now(), text }, ...(p.acct.log || [])].slice(0, 50); };
  const crop = (id) => (Object.hasOwn(C.CROPS, id) ? C.CROPS[id] : fail('Không có hạt giống này'));
  const names = global.DM.CROPS, FISH = global.DM.FISH;
  const house = (lv) => Object.fromEntries(Object.entries(C.HOUSE).map(([k, v]) => [k, v * (lv - 1)]));
  const bonus = (p) => ({ ...none, ...A.farm(p.acct, house(p.farm.house)) }), none = Object.fromEntries(Object.keys(global.DM.FARM).map((k) => [k, 0]));
  // Giá sau khi giảm, luôn tính ở máy chủ. Giá lẻ làm tròn tới 0,01 xu.
  const less = (p, n, k) => A.money(n * (1 - bonus(p)[k] / 100)), hungry = (h) => h.max || C.STARVE; // max: mức chịu đói của bữa gần nhất

  // Lượt làm nhanh tặng người mới (acct.jr.q: cay, ga, ca).
  const fast = (p, k) => ((p.acct.jr && p.acct.jr.q) || {})[k] > 0, use = (p, k, ms) => { if (!fast(p, k)) return ms; p.acct.jr.q[k]--; return Math.min(ms, C.FAST); };

  // Gà đói quá 24 giờ (thêm phần chịu đói nếu có) thì chết. Gọi trước mọi thao tác nên kết quả luôn khớp giờ hiện tại.
  function sweep(p) {
    // Thời gian lớn vừa được rút ngắn trong cấu hình: cây, cá, gà đang nuôi dở cũng được hưởng ngay.
    for (const x of p.farm.plots) if (x) x.done = Math.min(x.done, x.at + C.CROPS[x.c].time);
    for (const x of p.farm.pond.fish) x.done = Math.min(x.done, x.at + C.FISH[x.k].time);
    for (const h of p.farm.hens) if (h.gap > C.LAY) h.gap = C.LAY;
    const t = now(), f = p.farm, dead = f.hens.filter((h) => t - h.fed >= hungry(h));
    if (!dead.length) return;
    f.hens = f.hens.filter((h) => t - h.fed < hungry(h));
    // Trứng gà đã đẻ trước khi chết vẫn được giữ lại.
    const left = dead.reduce((n, h) => n + laid(h, h.fed + hungry(h)), 0);
    p.acct.egg += left;
    log(p, `${dead.length} con gà đã chết vì đói lâu quá${left ? `, nhặt lại ${left} trứng` : ''}`);
  }
  const laid = (h, t) => (h.lay ? Math.min(C.NEST, Math.max(0, Math.floor((t - h.lay) / (h.gap || C.LAY)))) : 0); // gap: nhịp đẻ tính lúc cho ăn

  // Máy chủ tắt bao lâu thì giờ ăn của gà lùi lại bấy lâu: không con gà nào chết vì máy chủ nghỉ.
  function pause(ms) { if (ms > 0) for (const p of Object.values(players)) for (const h of p.farm.hens) h.fed = Math.min(now(), h.fed + ms); }

  function view(p) {
    sweep(p);
    const t = now(), f = p.farm, b = bonus(p);
    return {
      now: t, plots: f.plots.map((x) => x && { c: x.c, at: x.at, done: x.done }), eggs: f.eggs, coops: f.coops, bonus: b, house: { lv: f.house, max: C.HOUSE_COST.length + 1, now: house(f.house), next: house(f.house + 1), cost: f.house <= C.HOUSE_COST.length ? less(p, C.HOUSE_COST[f.house - 1], 'cost') : 0 },
      hens: f.hens.map((h) => { const left = Math.max(0, hungry(h) - (t - h.fed)); return { u: h.u, full: Math.round((left / hungry(h)) * 100), left, max: hungry(h), warn: C.WARN.filter((x) => left <= x * GIO).length, eggs: laid(h, t), next: h.lay ? h.lay + (laid(h, t) + 1) * (h.gap || C.LAY) : 0 }; }),
      starve: C.STARVE, pond: { size: f.pond.size, fish: f.pond.fish.map((x) => ({ ...x })), cost: f.pond.size < C.MAX_POND ? less(p, C.POND_COST(f.pond.size), 'cost') : 0, add: C.POND_ADD }, fry: Object.fromEntries(Object.entries(C.FISH).map(([k, x]) => [k, { seed: x.seed, time: fast(p, 'ca') ? C.FAST : Math.round(x.time * (1 - b.fish / 100)) }])),
      cost: { plot: f.plots.length < C.MAX_PLOTS ? less(p, C.PLOT_COST(f.plots.length), 'cost') : 0, coop: f.coops < C.MAX_COOPS ? less(p, C.COOP_COST(f.coops), 'cost') : 0, coopEggs: C.COOP_EGGS(f.coops), hen: C.HEN },
      crops: Object.fromEntries(Object.entries(C.CROPS).map(([id, c]) => [id, { seed: less(p, c.seed, 'seed'), time: fast(p, 'cay') ? C.FAST : Math.round(c.time * (1 - b.time / 100)), yield: c.yield }]))
    };
  }
  // Khách chỉ thấy những gì nhìn thấy được ngoài vườn.
  const peek = (p) => { sweep(p); const t = now(); return { now: t, plots: p.farm.plots.map((x) => x && { c: x.c, at: x.at, done: x.done }), hens: p.farm.hens.length, coops: p.farm.coops, house: { lv: p.farm.house }, pond: { size: p.farm.pond.size, fish: p.farm.pond.fish.map(({ u, k, at, done }) => ({ u, k, at, done })) } }; };

  const plot = (p, i) => (Number.isInteger(i) && i >= 0 && i < p.farm.plots.length ? i : fail('Không có ô đất này'));
  const acts = {
    seed(p, { c, n }) {
      const x = crop(c), a = p.acct;
      if (!Number.isInteger(n) || n < 1 || n > 50) fail('Số hạt từ 1 tới 50');
      A.move(a, 'xu', -A.money(less(p, x.seed, 'seed') * n), `Mua ${n} hạt ${names[c].name}`); a.seed[c] += n;
      return `Đã mua ${n} hạt ${names[c].name}`;
    },
    plant(p, { i, c }) {
      const x = crop(c), a = p.acct;
      if (p.farm.plots[plot(p, i)]) fail('Ô này đang có cây');
      if (a.seed[c] < 1) A.miss(`Hết hạt ${names[c].name}`, 'seed-' + c);
      const kept = rng() * 100 < bonus(p).back; if (!kept) a.seed[c]--;
      const t = now();
      p.farm.plots[i] = { c, at: t, done: t + use(p, 'cay', Math.round(x.time * (1 - bonus(p).time / 100))) };
      return kept ? 'Trồng xong, còn giữ lại được hạt' : '';
    },
    harvest(p, { i }) {
      const x = p.farm.plots[plot(p, i)];
      if (!x) fail('Ô này đã thu hoạch rồi');
      if (now() < x.done) fail('Cây chưa lớn xong');
      p.farm.plots[i] = null; // dọn ô trước, nên bấm lặp không thu được lần hai
      let left = rng() * 100, n = crop(x.c).yield.findIndex((w) => (left -= w) < 0) + 1;
      if (!n) n = 1;
      if (rng() * 100 < bonus(p).crop) n++;
      p.acct.food[x.c] += n; p.st.harvest++;
      return `Thu được ${n} ${names[x.c].name}`;
    },
    // Thu mọi ô đã chín trong một lần bấm.
    harvestAll(p) {
      const t = now(), sum = {}; let any = 0;
      p.farm.plots.forEach((x, i) => { if (!x || t < x.done) return; any++; const was = p.acct.food[x.c]; acts.harvest(p, { i }); sum[x.c] = (sum[x.c] || 0) + p.acct.food[x.c] - was; });
      if (!any) fail('Chưa có cây nào chín');
      return `Thu được ${Object.entries(sum).map(([c, n]) => `${n} ${names[c].name}`).join(', ')}`;
    },
    house(p) {
      const f = p.farm;
      if (f.house > C.HOUSE_COST.length) fail('Nhà đã tối đa cấp');
      A.move(p.acct, 'xu', -less(p, C.HOUSE_COST[f.house - 1], 'cost'), `Nâng nhà lên cấp ${f.house + 1}`); f.house++;
      return `Nhà đã lên cấp ${f.house}`;
    },
    openPlot(p) {
      const f = p.farm;
      if (f.plots.length >= C.MAX_PLOTS) fail('Vườn đã đủ ô');
      A.move(p.acct, 'xu', -less(p, C.PLOT_COST(f.plots.length), 'cost'), 'Mở ô đất'); f.plots.push(null);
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
      if (now() - h.fed < hungry(h) * 0.1 && h.lay) fail('Gà còn no lắm');
      const miss = Object.keys(a.food).filter((id) => a.food[id] < 1);
      if (miss.length) A.miss(`Gà cần đủ 3 loại, còn thiếu ${miss.map((id) => names[id].name).join(', ')}`, miss[0]);
      const b = bonus(p), t = now(), free = rng() * 100 < b.feed, n = laid(h, t), gap = Math.round(C.LAY * (1 - b.lay / 100));
      if (!free) for (const id of Object.keys(a.food)) a.food[id]--;
      // Đổi nhịp đẻ mà vẫn giữ trứng đã đẻ và phần đang ấp dở.
      if (h.lay && gap !== (h.gap || C.LAY)) { const old = h.gap || C.LAY, part = Math.min(1, (t - h.lay - n * old) / old); h.lay = Math.round(t - (n + (n >= C.NEST ? 0 : part)) * gap); }
      h.gap = gap; h.fed = t; h.max = Math.round(C.STARVE * (1 + b.guard / 100)); if (!h.lay) h.lay = t + use(p, 'ga', gap) - gap;
      return free ? 'Gà đã no mà không tốn thức ăn' : 'Gà đã no';
    },
    eggs(p) {
      const t = now(), b = bonus(p);
      let n = 0, got = 0;
      for (const h of p.farm.hens) { const k = laid(h, t); if (!k) continue; h.lay = k >= C.NEST ? t : h.lay + k * (h.gap || C.LAY); n += k; for (let i = 0; i < k; i++) got += rng() * 100 < b.egg ? 2 : 1; }
      if (!n) fail('Chưa có trứng');
      p.acct.egg += got; p.farm.eggs += n;
      return `Nhặt được ${got} trứng`;
    },
    stock(p, { k, n }) {
      const x = Object.hasOwn(C.FISH, k) ? C.FISH[k] : fail('Không có giống cá này'), q = p.farm.pond;
      if (!Number.isInteger(n) || n < 1) fail('Số cá phải từ 1');
      if (q.fish.length + n > q.size) fail(q.size > q.fish.length ? `Ao chỉ còn ${q.size - q.fish.length} chỗ` : 'Ao đã đầy, hãy vớt bớt hoặc nới ao');
      A.move(p.acct, 'xu', -x.seed * n, `Thả ${n} ${FISH[k].name.toLowerCase()}`);
      const t = now(), time = use(p, 'ca', Math.round(x.time * (1 - bonus(p).fish / 100)));
      for (let i = 0; i < n; i++) q.fish.push({ u: ++p.farm.uid, k, at: t, done: t + time, fed: false });
      return `Đã thả ${n} ${FISH[k].name.toLowerCase()} giống`;
    },
    fishFeed(p) {
      const t = now(), list = p.farm.pond.fish.filter((x) => !x.fed && t < x.done), n = Math.min(list.length, A.foods(p.acct));
      if (!list.length) fail('Cá đều đã ăn rồi');
      if (!n) A.miss('Thiếu lương thực', 'food', list.length);
      A.eat(p.acct, n);
      for (const x of list.slice(0, n)) { x.done = Math.round(t + (x.done - t) * (1 - C.FISH_FEED)); x.fed = true; }
      return `${n} con cá đã ăn, lớn nhanh hơn ${C.FISH_FEED * 100}%`;
    },
    fishing(p) {
      const t = now(), q = p.farm.pond, ripe = q.fish.filter((x) => t >= x.done), sum = {};
      if (!ripe.length) fail('Chưa có con nào đủ lớn');
      q.fish = q.fish.filter((x) => t < x.done);
      const luck = bonus(p).catch; for (const x of ripe) { const n = rng() * 100 < luck ? 2 : 1; p.acct.fish[x.k] += n; sum[x.k] = (sum[x.k] || 0) + n; }
      return `Vớt được ${Object.entries(sum).map(([k, n]) => `${n} ${FISH[k].name.toLowerCase()}`).join(', ')}`;
    },
    openPond(p) {
      const q = p.farm.pond;
      if (q.size >= C.MAX_POND) fail('Ao đã rộng hết cỡ');
      A.move(p.acct, 'xu', -less(p, C.POND_COST(q.size), 'cost'), 'Nới ao cá'); q.size = Math.min(C.MAX_POND, q.size + C.POND_ADD);
      return 'Đã nới ao rộng thêm';
    },
    openCoop(p) {
      const f = p.farm;
      if (f.coops >= C.MAX_COOPS) fail('Chuồng đã tối đa');
      if (f.eggs < C.COOP_EGGS(f.coops)) fail(`Cần thu tổng ${C.COOP_EGGS(f.coops)} trứng, bạn đã thu ${f.eggs}`);
      A.move(p.acct, 'xu', -less(p, C.COOP_COST(f.coops), 'cost'), 'Mở ô chuồng'); f.coops++;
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
  return { run, view: (id) => view(players[id]), peek: (id) => peek(players[id]), peekOf: peek, pause };
};
