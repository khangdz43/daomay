// Tài khoản: Hub (chính là H), xu, thẻ anh hùng, pet, trang bị, tinh thể, lương thực.
// Máy chủ và trình duyệt dùng chung. Khi có máy chủ, chỉ bản của máy chủ được tính.
(() => {
  const isServer = typeof module !== 'undefined', D = isServer ? global.DM : window.DM, P = isServer ? require('./pvp.js') : D.pvp, G = isServer ? require('./trang-bi.js') : D.gear, J = isServer ? require('./hanh-trinh.js') : D.jr;
  const V = 2;
  const STAR_COST = [15, 70, 260, 650]; // xu để pet lên 2, 3, 4, 5 sao
  const MAX_STAR = 5, MAX_CARDS = 80, MAX_GEAR = 160, SELL_LV = 10, EGG_PRICE = 200; // giá trứng lúc mở bán, máy chủ tính giá đang áp dụng (luat/trung.js)
  const FIGHT_EN = 10; // năng lượng pet mất mỗi trận

  const fail = (text, more) => { throw Object.assign(new Error(text), { friendly: true }, more); };
  // Thiếu tiền: báo kèm loại tiền và số còn thiếu, để trình duyệt mời đổi hoặc nạp thêm.
  // Trong HubPi chỉ có một loại tiền: mọi khoản xu tính vào Hub.
  const one = () => (isServer ? process.env.THU_NGHIEM === '1' : D.HUB), purse = (cur) => (one() ? 'hub' : cur);
  const lack = (a, cur, need) => { cur = purse(cur); if (a[cur] < need) fail(cur === 'hub' ? 'Thiếu H' : 'Thiếu xu', { lack: { cur, n: money(need - a[cur]) } }); };
  // Thiếu đồ: báo kèm mã món và số còn thiếu, để trình duyệt chỉ chỗ mua, chỗ kiếm. item: food, egg, cr-tim, seed-ngo, chep, ao-may…
  const miss = (text, item, n = 1) => fail(text, { lack: { item, n } });
  // Con giáp có 5 độ hiếm nên mã hàng là `rong-con:Epic`; pet khác và anh hùng chỉ có mã thường.
  const cut = (key) => String(key).split(':');
  const kindOf = (key) => { const [id, r, more] = cut(key); if (more !== undefined) return null; if (Object.hasOwn(P.HERO, id)) return r === undefined ? 'hero' : null; if (!Object.hasOwn(P.PET, id)) return null; return r === undefined || (D.rarity(r) && D.byId(D.PETS, id).kind === 'giap') ? 'pet' : null; };
  const info = (key) => { const [id, r] = cut(key), x = D.byId([...D.HEROES, ...D.PETS], id), t = r && D.rarity(r); return x && t ? { ...x, tier: r, price: t.price, exp: t.exp } : x; };
  const tierOf = (c) => c.r || info(c.id).tier;
  const keyOf = (c) => (kindOf(c.id) === 'pet' && info(c.id).kind === 'giap' ? `${c.id}:${tierOf(c)}` : c.id);
  // Lợi ích nông trại riêng của một thẻ pet: theo loài, độ hiếm và sao. Rồng tăng đều mọi thứ.
  function petFarm(c) {
    const f = info(c.id).farm; if (!f) return {};
    const v = f[1] * D.rarity(tierOf(c)).farm * (1 + 0.1 * ((c.star || 1) - 1));
    return Object.fromEntries((f[0] === 'all' ? Object.keys(D.FARM) : [f[0]]).map((k) => [k, +v.toFixed(1)]));
  }
  const money = (n) => Math.round(n * 100) / 100;
  const zero = (ids) => Object.fromEntries(ids.map((x) => [x, 0]));

  const api = { onMove: null };

  // Mọi thay đổi Hub và xu đi qua đây để luôn có lịch sử.
  // `promo` là phần Hub được tặng, tiêu được nhưng không rút được. Khi tiêu thì trừ phần này trước.
  // Trả về phần Hub tặng đã tiêu, để người bán nhận lại đúng loại Hub đó.
  function move(a, cur, delta, why, promo = 0) {
    delta = money(delta);
    if (cur === 'xu' && one()) { cur = 'hub'; promo = Math.max(promo, delta, 0); } // kiếm từ nguồn xu: vẫn ghi là phần không rút được
    if (!Number.isFinite(delta)) throw new Error('số tiền sai');
    lack(a, cur, -delta);
    let used = 0;
    a[cur] = money(a[cur] + delta);
    if (cur === 'hub') {
      if (delta < 0) { used = Math.min(a.promo, -delta); a.promo = money(a.promo - used); } else a.promo = money(a.promo + Math.min(promo, delta));
    }
    const row = { at: Date.now(), cur, d: delta, bal: a[cur], why };
    a.hist = [row, ...(a.hist || [])].slice(0, 60);
    if (api.onMove) api.onMove(a, row);
    return money(used);
  }
  const free = (a) => money(Math.max(0, a.hub - a.promo)); // Hub rút được

  function give(a, key, extra = {}) {
    const [id, r] = cut(key), c = { u: ++a.uid, id, ...(r ? { r } : {}), ...(kindOf(id) === 'hero' ? { lv: 1, exp: 0 } : { lv: 1, star: 1, en: 100, bond: 0 }), ...extra };
    a.cards.push(c);
    return c;
  }
  const extras = () => ({ v: V, xu: 0, promo: 0, lockH: 0, payH: 0, paidH: 0, gear: [], wear: {}, cr: zero(G.CRYSTALS.map((c) => c.id)), food: zero(Object.keys(D.CROPS)), seed: zero(Object.keys(D.CROPS)), egg: 0, fish: zero(Object.keys(D.FISH)), hist: [], tower: 0, ve: 0 }); // tower: tầng cao nhất đã qua, ve: vé mở Trứng Bí Ẩn miễn phí

  function fresh(test) {
    const a = { hub: 0, uid: 0, cards: [], hero: 0, pet: 0, log: [], ...extras() };
    if (!test) { a.hub = a.promo = D.BALANCE; a.xu = D.STARTER_XU; a.needHero = true; a.jr = J.start(); for (const f of Object.keys(a.food)) a.food[f] = 2; return a; }
    a.hub = 1500; a.jr = J.old();
    for (const id of ['van', 'moc']) give(a, id, { lv: 10 });
    for (const id of ['meo-may', 'cu-den', 'ty']) give(a, id, { lv: 5 });
    a.hero = a.cards.find((c) => c.id === 'van').u;
    a.pet = a.cards.find((c) => c.id === 'meo-may').u;
    return a;
  }

  // Nâng tài khoản bản cũ: chỉ thêm phần còn thiếu, không đổi Hub, thẻ, cấp hay sao đang có.
  function up(a) {
    if (!a) return a;
    const add = extras();
    for (const k of Object.keys(add)) if (a[k] === undefined) a[k] = add[k];
    if (!a.jr) a.jr = a.needHero ? J.start() : J.old(a.tower); // người chơi cũ: mọi tính năng mở sẵn
    if (a.v === V) return a; // phần thiếu thì luôn bổ sung, còn pet chỉ nâng một lần
    a.v = V;
    // Pet cũ chưa có cấp: sao càng cao cấp càng cao, 5 sao thành cấp 10 nên vẫn bán được.
    for (const c of a.cards) if (kindOf(c.id) === 'pet') petUp(c);
    return a;
  }
  const petUp = (c) => { if (!c.lv) c.lv = c.star * 2; if (c.en === undefined) c.en = 100; if (!c.bond) c.bond = 0; return c; };

  // Người mới chọn đúng một anh hùng, chỉ một lần.
  function choose(a, id) {
    if (!a.needHero) fail('Bạn đã chọn anh hùng rồi');
    if (kindOf(id) !== 'hero') fail('Không có anh hùng này');
    a.hero = give(a, id, { lock: true }).u;
    for (const p of D.STARTER_PETS) give(a, p, { lock: true });
    a.pet = a.cards.find((c) => c.id === D.STARTER_PETS[0]).u;
    delete a.needHero;
  }

  const valid = (a) => !!a && Number.isFinite(a.hub) && Array.isArray(a.cards) && a.cards.every((c) => c && kindOf(c.id)) && (a.needHero === true || (!!card(a, a.hero) && !!card(a, a.pet)));

  const card = (a, u) => a.cards.find((c) => c.u === u);
  const power = (c) => (c.star ? P.tierK(c.id, c.r) * (1 + 0.25 * (c.star - 1)) * (1 + 0.008 * (c.lv - 1)) : c.lv);
  const owned = (a, key) => { const [id, r] = cut(key); return a.cards.filter((c) => c.id === id && (!r || tierOf(c) === r)); };
  const best = (a, id) => owned(a, id).sort((x, y) => power(y) - power(x))[0];
  const worn = (a) => Object.values(a.wear).map((u) => a.gear.find((g) => g.u === u)).filter(Boolean);
  function team(a) {
    const h = card(a, a.hero), p = card(a, a.pet);
    if (!h || !p) return { hero: 'moc', level: 1, pet: 'meo-may', star: 1, look: {}, x: {} };
    return { hero: h.id, level: h.lv, pet: p.id, star: p.star, look: G.look(worn(a)), x: { plv: p.lv, pr: tierOf(p), tired: p.en < FIGHT_EN, g: G.total(worn(a)) } };
  }
  // Tổng lợi ích nông trại: pet đang đi cùng, đồ đang mặc và nhà. house: { khóa: % } do máy chủ quy định.
  function farm(a, house = {}) {
    const p = card(a, a.pet), out = {};
    for (const f of [p ? petFarm(p) : {}, G.total(worn(a)).farm, house]) for (const [k, v] of Object.entries(f)) out[k] = (out[k] || 0) + v;
    for (const k of Object.keys(out)) out[k] = +Math.min(D.FARM[k].max, out[k]).toFixed(1);
    return out;
  }
  const statsOf = (a) => { const t = team(a); return P.stats(t.hero, t.pet, t.level, t.star, 1, t.x); };
  const tire = (a) => { const p = card(a, a.pet); if (p && p.en >= FIGHT_EN) p.en -= FIGHT_EN; };

  // EXP vào anh hùng đang ra trận.
  const need = (lv) => 200 + 60 * (lv - 1);
  function addExp(a, n) {
    const h = card(a, a.hero);
    let ups = 0;
    if (!h || h.lv >= P.MAX_LEVEL) return 0;
    h.exp += Math.max(0, Math.round(n));
    while (h.lv < P.MAX_LEVEL && h.exp >= need(h.lv)) { h.exp -= need(h.lv); h.lv++; ups++; }
    if (h.lv >= P.MAX_LEVEL) h.exp = 0;
    return ups;
  }

  function buy(a, id) {
    const x = kindOf(id) && info(id);
    if (!x) fail('Không có thẻ này');
    if (kindOf(id) === 'hero' && best(a, id)) fail(`Bạn đã có ${x.name} rồi, không trừ H`);
    if (a.cards.length >= MAX_CARDS) fail('Kho thẻ đã đầy');
    move(a, kindOf(id) === 'hero' ? 'hub' : 'xu', -x.price, `Mua ${kindOf(id) === 'hero' ? 'anh hùng' : 'pet'} ${x.name}`);
    return give(a, id);
  }
  // Đồ theo hệ ở Cửa hàng, mua bằng xu.
  function buyGear(a, g) {
    const x = G.info(g);
    if (!x || !x.price) fail('Cửa hàng không bán món này');
    if (a.gear.length >= MAX_GEAR) fail('Kho trang bị đã đầy');
    move(a, 'xu', -x.price, `Mua ${x.name}`);
    return addGear(a, g, 0, 1);
  }
  function equip(a, u) {
    const c = card(a, u) || fail('Không có thẻ này');
    a[kindOf(c.id)] = u;
  }
  const petCard = (a, u) => { const c = card(a, u); return c && kindOf(c.id) === 'pet' ? c : fail('Không có pet này'); };
  function starUp(a, u) {
    const c = petCard(a, u);
    if (c.star >= MAX_STAR) fail('Pet đã tối đa 5 sao');
    const cost = STAR_COST[c.star - 1];
    move(a, 'xu', -cost, `Nâng ${info(c.id).name} lên ${c.star + 1} sao`);
    c.star++;
    return cost;
  }

  // Lương thực: lấy loại đang có nhiều nhất trước.
  const foods = (a) => Object.values(a.food).reduce((x, y) => x + y, 0);
  function eat(a, n) {
    if (foods(a) < n) miss('Thiếu lương thực', 'food', n - foods(a));
    for (; n > 0; n--) { const id = Object.keys(a.food).sort((x, y) => a.food[y] - a.food[x])[0]; a.food[id]--; }
  }
  // Mỗi cấp pet tốn xu và lương thực; từ cấp 10 cần thêm trứng.
  const petCost = (lv) => ({ xu: 1 + Math.floor(lv / 3), food: 1 + Math.floor(lv / 4), egg: lv >= SELL_LV ? 1 + Math.floor((lv - SELL_LV) / 10) : 0 });
  function petLevel(a, u) {
    const c = petCard(a, u), k = petCost(c.lv);
    if (c.lv >= P.PET_MAX) fail('Pet đã tối đa cấp');
    lack(a, 'xu', k.xu);
    if (foods(a) < k.food) miss('Thiếu lương thực', 'food', k.food - foods(a));
    if (a.egg < k.egg) miss('Thiếu trứng', 'egg', k.egg - a.egg);
    move(a, 'xu', -k.xu, `Nâng ${info(c.id).name} lên cấp ${c.lv + 1}`);
    eat(a, k.food); a.egg -= k.egg; c.lv++;
  }
  function feedPet(a, u, what) {
    const c = petCard(a, u);
    if (c.en >= 100) fail('Pet đang no rồi');
    if (Object.hasOwn(D.FISH, what)) {
      const f = D.FISH[what];
      if (a.fish[what] < 1) miss(`Hết ${f.name.toLowerCase()}`, what);
      a.fish[what]--; c.en = Math.min(100, c.en + f.en); c.bond = Math.min(100, c.bond + f.bond);
      return;
    }
    if (what === 'egg') { if (a.egg < 1) miss('Thiếu trứng', 'egg'); a.egg--; } else eat(a, 1);
    c.en = Math.min(100, c.en + (what === 'egg' ? 60 : 25));
    c.bond = Math.min(100, c.bond + 1);
  }

  /* ---------- Trang bị ---------- */
  const piece = (a, u) => a.gear.find((g) => g.u === u) || fail('Không có trang bị này');
  const isWorn = (a, u) => Object.values(a.wear).includes(u);
  function addGear(a, g, s = 0, q = 1) { const it = { u: ++a.uid, g, s, q }; a.gear.push(it); return it; }
  function wear(a, u) { const it = piece(a, u); a.wear[G.info(it.g).slot] = u; }
  function unwear(a, slot) { delete a.wear[slot]; }
  // Các món cùng tên đem ghép được: không đang mặc, sao không cao hơn món được nâng. Món ít sao và kém tốt bị dùng trước.
  const spare = (a, it) => a.gear.filter((g) => g.g === it.g && g.u !== it.u && g.s <= it.s && !isWorn(a, g.u)).sort((x, y) => x.s - y.s || (x.q || 1) - (y.q || 1));
  function gearUp(a, u) {
    const it = piece(a, u);
    if (it.s >= G.MAX_STAR) fail('Trang bị đã tối đa 5 sao');
    const c = G.colorFor(it.s), cost = G.UP_XU[it.s], need = G.NEED[it.s], more = G.COPIES[it.s], same = spare(a, it);
    if (a.cr[c.id] < need) miss(`Cần ${need} tinh thể ${c.name}, bạn có ${a.cr[c.id]}`, 'cr-' + c.id, need - a.cr[c.id]);
    if (same.length < more) miss(`Cần thêm ${more} món ${G.info(it.g).name} để ghép, bạn có ${same.length}`, it.g, more - same.length);
    move(a, 'xu', -cost, `Nâng ${G.info(it.g).name} lên ${it.s + 1} sao`);
    a.cr[c.id] -= need;
    const used = new Set(same.slice(0, more).map((g) => g.u)); a.gear = a.gear.filter((g) => !used.has(g.u));
    it.s++;
  }

  // Tỉ lệ cố định theo D.RARITY, mười hai con giáp chia đều. Đã có con đó ở độ hiếm bằng hoặc cao hơn thì con đang có lên 1 sao;
  // đã 5 sao thì nhận 5 tinh thể Tím.
  function hatch(a, price = EGG_PRICE, rng = Math.random) {
    if (a.cards.length >= MAX_CARDS) fail('Kho thẻ đã đầy');
    if (price) move(a, 'hub', -price, 'Mở Trứng Bí Ẩn');
    let left = rng() * 100;
    const r = (D.RARITY.find((x) => (left -= x.rate) < 0) || D.RARITY[0]).id, all = D.PETS.filter((p) => p.kind === 'giap'), id = all[Math.min(all.length - 1, Math.floor(rng() * all.length))].id;
    const key = `${id}:${r}`, rank = (t) => D.RARITY.findIndex((x) => x.id === t), same = owned(a, id).filter((c) => rank(tierOf(c)) >= rank(r)).sort((x, y) => power(y) - power(x))[0];
    if (!same) { const c = give(a, key, { lock: true }); return { id: key, u: c.u, dup: '' }; }
    if (same.star < MAX_STAR) { same.star++; return { id: key, u: same.u, dup: 'star', star: same.star, tier: tierOf(same) }; }
    a.cr.tim += 5;
    return { id: key, u: same.u, dup: 'gem' };
  }
  function toXu(a, n) {
    if (one()) fail('Game chỉ còn một loại tiền là Hub, không cần đổi');
    n = Number(n);
    if (!Number.isInteger(n) || n < 1) fail('Số H phải là số nguyên từ 1');
    move(a, 'hub', -n, 'Đổi sang xu');
    move(a, 'xu', n, 'Đổi từ H');
  }

  // Giá đăng pet ở Chợ: từ nửa giá tới gấp đôi giá cửa hàng, cộng phần đã nâng.
  function bounds(id, star = 1, lv = 1) {
    const p = info(id).price, spent = STAR_COST.slice(0, star - 1).reduce((x, y) => x + y, 0) + Math.round(lv * lv / 4);
    return { min: Math.ceil(p / 2), max: p * 2 + spent * 2, base: p + spent };
  }

  Object.assign(api, { V, one, STAR_COST, MAX_STAR, MAX_CARDS, MAX_GEAR, SELL_LV, EGG_PRICE, FIGHT_EN, fail, lack, miss, kindOf, info, tierOf, keyOf, petFarm, farm, buyGear, money, move, free, give, fresh, up, petUp, choose, valid, card, owned, best, worn, team, statsOf, tire, need, addExp, buy, equip, starUp, foods, eat, petCost, petLevel, feedPet, piece, isWorn, addGear, wear, unwear, spare, gearUp, hatch, toXu, bounds });
  if (isServer) module.exports = api; else D.account = api;
})();
