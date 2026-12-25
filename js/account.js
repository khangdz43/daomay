// Tài khoản: Hub (chính là H), xu, thẻ anh hùng, pet, trang bị, tinh thể, lương thực.
// Máy chủ và trình duyệt dùng chung. Khi có máy chủ, chỉ bản của máy chủ được tính.
(() => {
  const isServer = typeof module !== 'undefined', D = isServer ? global.DM : window.DM, P = isServer ? require('./pvp.js') : D.pvp, G = isServer ? require('./trang-bi.js') : D.gear;
  const V = 2;
  const STAR_COST = [10, 50, 200, 500]; // Hub để pet lên 2, 3, 4, 5 sao
  const MAX_STAR = 5, MAX_CARDS = 80, MAX_GEAR = 80, SELL_LV = 10, EGG_PRICE = 10;
  const FIGHT_EN = 10; // năng lượng pet mất mỗi trận

  const fail = (text) => { throw Object.assign(new Error(text), { friendly: true }); };
  const kindOf = (id) => (Object.hasOwn(P.HERO, id) ? 'hero' : Object.hasOwn(P.PET, id) ? 'pet' : null);
  const info = (id) => D.byId([...D.HEROES, ...D.PETS], id);
  const money = (n) => Math.round(n * 100) / 100;
  const zero = (ids) => Object.fromEntries(ids.map((x) => [x, 0]));

  const api = { onMove: null };

  // Mọi thay đổi Hub và xu đi qua đây để luôn có lịch sử.
  // `promo` là phần Hub được tặng, tiêu được nhưng không rút được. Khi tiêu thì trừ phần này trước.
  // Trả về phần Hub tặng đã tiêu, để người bán nhận lại đúng loại Hub đó.
  function move(a, cur, delta, why, promo = 0) {
    delta = money(delta);
    if (!Number.isFinite(delta)) throw new Error('số tiền sai');
    if (a[cur] + delta < 0) fail(cur === 'hub' ? 'Thiếu Hub' : 'Thiếu xu');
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

  function give(a, id, extra = {}) {
    const c = { u: ++a.uid, id, ...(kindOf(id) === 'hero' ? { lv: 1, exp: 0 } : { lv: 1, star: 1, en: 100, bond: 0 }), ...extra };
    a.cards.push(c);
    return c;
  }
  const extras = () => ({ v: V, xu: 0, promo: 0, lockH: 0, payH: 0, paidH: 0, gear: [], wear: {}, cr: zero(G.CRYSTALS.map((c) => c.id)), food: zero(Object.keys(D.CROPS)), seed: zero(Object.keys(D.CROPS)), egg: 0, hist: [] });

  function fresh(test) {
    const a = { hub: 0, uid: 0, cards: [], hero: 0, pet: 0, log: [], ...extras() };
    if (!test) { a.hub = a.promo = D.BALANCE; a.xu = D.STARTER_XU; a.needHero = true; for (const f of Object.keys(a.food)) a.food[f] = 2; return a; }
    a.hub = 50000;
    for (const x of D.HEROES) give(a, x.id, { lv: P.MAX_LEVEL });
    for (const x of D.PETS) if (x.kind !== 'db') give(a, x.id, { star: MAX_STAR, lv: SELL_LV });
    a.hero = a.cards.find((c) => c.id === 'van').u;
    a.pet = a.cards.find((c) => c.id === 'rong-con').u;
    return a;
  }

  // Nâng tài khoản bản cũ: chỉ thêm phần còn thiếu, không đổi Hub, thẻ, cấp hay sao đang có.
  function up(a) {
    if (!a || a.v === V) return a;
    const add = extras();
    for (const k of Object.keys(add)) if (a[k] === undefined) a[k] = add[k];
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
  const power = (c) => (c.star || 0) * 1000 + c.lv;
  const owned = (a, id) => a.cards.filter((c) => c.id === id);
  const best = (a, id) => owned(a, id).sort((x, y) => power(y) - power(x))[0];
  const worn = (a) => Object.values(a.wear).map((u) => a.gear.find((g) => g.u === u)).filter(Boolean);
  function team(a) {
    const h = card(a, a.hero), p = card(a, a.pet);
    if (!h || !p) return { hero: 'moc', level: 1, pet: 'meo-may', star: 1, x: {} };
    return { hero: h.id, level: h.lv, pet: p.id, star: p.star, x: { plv: p.lv, tired: p.en < FIGHT_EN, g: G.total(worn(a)) } };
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
    if (kindOf(id) === 'hero' && best(a, id)) fail(`Bạn đã có ${x.name} rồi, không trừ Hub`);
    if (a.cards.length >= MAX_CARDS) fail('Kho thẻ đã đầy');
    move(a, 'hub', -x.price, `Mua ${kindOf(id) === 'hero' ? 'anh hùng' : 'pet'} ${x.name}`);
    return give(a, id);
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
    move(a, 'hub', -cost, `Nâng ${info(c.id).name} lên ${c.star + 1} sao`);
    c.star++;
    return cost;
  }

  // Lương thực: lấy loại đang có nhiều nhất trước.
  const foods = (a) => Object.values(a.food).reduce((x, y) => x + y, 0);
  function eat(a, n) {
    if (foods(a) < n) fail('Thiếu lương thực');
    for (; n > 0; n--) { const id = Object.keys(a.food).sort((x, y) => a.food[y] - a.food[x])[0]; a.food[id]--; }
  }
  // Mỗi cấp pet tốn Hub và lương thực; từ cấp 10 cần thêm trứng.
  const petCost = (lv) => ({ hub: 1 + Math.floor(lv / 3), food: 1 + Math.floor(lv / 4), egg: lv >= SELL_LV ? 1 + Math.floor((lv - SELL_LV) / 10) : 0 });
  function petLevel(a, u) {
    const c = petCard(a, u), k = petCost(c.lv);
    if (c.lv >= P.PET_MAX) fail('Pet đã tối đa cấp');
    if (a.hub < k.hub) fail('Thiếu Hub');
    if (foods(a) < k.food) fail('Thiếu lương thực');
    if (a.egg < k.egg) fail('Thiếu trứng');
    move(a, 'hub', -k.hub, `Nâng ${info(c.id).name} lên cấp ${c.lv + 1}`);
    eat(a, k.food); a.egg -= k.egg; c.lv++;
  }
  function feedPet(a, u, what) {
    const c = petCard(a, u);
    if (c.en >= 100) fail('Pet đang no rồi');
    if (what === 'egg') { if (a.egg < 1) fail('Thiếu trứng'); a.egg--; } else eat(a, 1);
    c.en = Math.min(100, c.en + (what === 'egg' ? 60 : 25));
    c.bond = Math.min(100, c.bond + 1);
  }

  /* ---------- Trang bị ---------- */
  const piece = (a, u) => a.gear.find((g) => g.u === u) || fail('Không có trang bị này');
  const isWorn = (a, u) => Object.values(a.wear).includes(u);
  function addGear(a, g, s = 0, q = 1) { const it = { u: ++a.uid, g, s, q }; a.gear.push(it); return it; }
  function wear(a, u) { const it = piece(a, u); a.wear[G.info(it.g).slot] = u; }
  function unwear(a, slot) { delete a.wear[slot]; }
  function gearUp(a, u) {
    const it = piece(a, u);
    if (it.s >= G.MAX_STAR) fail('Trang bị đã tối đa 5 sao');
    const c = G.colorFor(it.s), cost = G.UP_HUB[it.s];
    if (a.cr[c.id] < G.NEED) fail(`Cần ${G.NEED} tinh thể ${c.name}, bạn có ${a.cr[c.id]}`);
    move(a, 'hub', -cost, `Nâng ${G.info(it.g).name} lên ${it.s + 1} sao`);
    a.cr[c.id] -= G.NEED;
    it.s++;
  }

  // Quả thứ 10 chắc chắn từ Epic nếu 9 quả trước chưa có. Trùng pet thì đổi thành lương thực.
  function hatch(a, rng = Math.random) {
    if (a.cards.length >= MAX_CARDS) fail('Kho thẻ đã đầy');
    move(a, 'hub', -EGG_PRICE, 'Mở Trứng Bí Ẩn');
    const high = (p) => p.tier === 'Epic' || p.tier === 'Legacy' || p.tier === 'Legendary';
    a.pity = (a.pity || 0) + 1;
    const pool = D.PETS.filter((p) => p.rate && (a.pity < 10 || high(p)));
    let left = rng() * pool.reduce((s, p) => s + p.rate, 0);
    const got = pool.find((p) => (left -= p.rate) < 0) || pool[0];
    if (high(got)) a.pity = 0;
    if (best(a, got.id)) { a.food['ca-chua'] += 2; a.food['khoai-tay'] += 2; a.food.ngo += 2; return { id: got.id, dup: true }; }
    give(a, got.id, { lock: true });
    return { id: got.id, dup: false };
  }
  function toXu(a, n) {
    n = Number(n);
    if (!Number.isInteger(n) || n < 1) fail('Số Hub phải là số nguyên từ 1');
    move(a, 'hub', -n, 'Đổi sang xu');
    move(a, 'xu', n, 'Đổi từ Hub');
  }

  // Giá đăng pet ở Chợ: từ nửa giá tới gấp đôi giá cửa hàng, cộng phần đã nâng.
  function bounds(id, star = 1, lv = 1) {
    const p = info(id).price, spent = STAR_COST.slice(0, star - 1).reduce((x, y) => x + y, 0) + Math.round(lv * lv / 4);
    return { min: Math.ceil(p / 2), max: p * 2 + spent * 2, base: p + spent };
  }

  Object.assign(api, { V, STAR_COST, MAX_STAR, MAX_CARDS, MAX_GEAR, SELL_LV, EGG_PRICE, FIGHT_EN, fail, kindOf, info, money, move, free, give, fresh, up, petUp, choose, valid, card, owned, best, worn, team, statsOf, tire, need, addExp, buy, equip, starUp, foods, petCost, petLevel, feedPet, piece, isWorn, addGear, wear, unwear, gearUp, hatch, toXu, bounds });
  if (isServer) module.exports = api; else D.account = api;
})();
