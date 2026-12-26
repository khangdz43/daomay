// Chợ P2P phía máy chủ: đăng bán, đăng mua, khớp lệnh. Vật phẩm và tiền được giữ ngay khi đăng.
// Mọi lệnh mới đều tính bằng xu. Lệnh bằng H đăng từ trước vẫn giữ đúng loại tiền tới khi khớp, hủy hoặc hết hạn.
const A = require('./js/account.js'), G = require('./js/trang-bi.js'), { CHO: C, NGAY } = require('./luat/cau-hinh.js');
const { fail, money } = A;

module.exports = ({ players, book, now }) => {
  const acct = (id) => players[id].acct, name = (id) => players[id].name;
  const note = (pid, text) => { const a = acct(pid); a.log = [{ at: now(), text }, ...(a.log || [])].slice(0, 50); };
  const vi = (n) => money(n).toLocaleString('vi-VN');
  const unit = { hub: 'H', xu: 'xu' };
  const pull = (o) => { const i = book.orders.indexOf(o); if (i >= 0) book.orders.splice(i, 1); };

  /* ---------- Loại hàng ---------- */
  const crystal = (id) => G.CRYSTALS.find((c) => c.id === id);
  const foods = global.DM.CROPS, fishes = global.DM.FISH;
  function kindOf(item) {
    if (Object.hasOwn(foods, item)) return 'food'; // 'ngo' là Bắp ngô; con Ngựa ở Chợ luôn kèm độ hiếm (ngo:D)
    if (A.kindOf(item)) return A.kindOf(item);
    if (G.info(item)) return 'gear';
    if (item === 'egg') return 'egg';
    if (Object.hasOwn(fishes, item)) return 'fish';
    if (typeof item === 'string' && item.startsWith('cr-') && crystal(item.slice(3))) return 'cr';
    return null;
  }
  const single = (kind) => kind === 'pet' || kind === 'gear' || kind === 'hero';
  const CUR = 'xu', cheap = (kind) => kind === 'egg' || kind === 'food' || kind === 'fish';
  const nameOf = (item, x) => {
    const k = kindOf(item);
    if (k === 'cr') return `tinh thể ${crystal(item.slice(3)).name}`;
    if (k === 'egg') return 'trứng';
    if (k === 'food') return foods[item].name;
    if (k === 'fish') return fishes[item].name.toLowerCase();
    if (k === 'gear') return G.info(item).name + (x ? ` ${x.s} sao` : '');
    return A.info(item).name + (k === 'pet' ? ` ${global.DM.tierName(A.info(item).tier)}` : '') + (x ? (k === 'pet' ? ` cấp ${x.lv}, ${x.star} sao` : ` cấp ${x.lv}`) : '');
  };
  const stock = (a, item) => { const k = kindOf(item); return k === 'cr' ? a.cr[item.slice(3)] : k === 'egg' ? a.egg : k === 'fish' ? a.fish[item] : a.food[item]; };
  const addStock = (a, item, n) => { const k = kindOf(item); if (k === 'cr') a.cr[item.slice(3)] += n; else if (k === 'egg') a.egg += n; else if (k === 'fish') a.fish[item] += n; else a.food[item] += n; };

  function bounds(item, x) {
    const k = kindOf(item);
    if (k === 'pet' || k === 'hero') return A.bounds(item, x ? x.star || 1 : A.MAX_STAR, x ? x.lv : 20);
    if (k === 'gear') return G.bounds(item, x ? x.s : undefined, C);
    const base = k === 'cr' ? crystal(item.slice(3)).price : C.BASE[item];
    return { min: Math.max(1, Math.ceil(base * C.RANGE[0])), max: Math.ceil(base * C.RANGE[1]), base: Math.max(1, Math.round(base)) };
  }
  function checkPrice(item, price, x) {
    const { min, max } = bounds(item, x);
    if (!Number.isInteger(price) || price < min || price > max) fail(`Giá phải từ ${vi(min)} tới ${vi(max)} ${unit[CUR]}`);
  }
  const checkQty = (kind, n) => (single(kind) ? 1 : Number.isInteger(n) && n >= 1 && n <= C.MAX_QTY ? n : fail(`Số lượng từ 1 tới ${C.MAX_QTY}`));

  /* ---------- Phí ---------- */
  // Bậc phí tính theo ngày chơi, thu hoạch, trận với người thật và số bạn hàng khác nhau.
  function progress(pid) { const p = players[pid]; return { days: Math.floor((now() - p.born) / NGAY), harvest: p.st.harvest, match: p.st.match, partner: Object.keys(p.st.partners).length }; }
  function tier(pid) { const g = progress(pid); let i = 0; while (i + 1 < C.TIERS.length && ['days', 'harvest', 'match', 'partner'].every((k) => g[k] >= (C.TIERS[i + 1][k] || 0))) i++; return i; }
  const rateFor = (pid, kind) => (cheap(kind) ? C.TIERS[tier(pid)].fee : C.FLAT);
  const feeOf = (total, rate) => Math.min(total, Math.ceil(Math.round(total * rate * 1e4) / 100) / 100); // làm tròn lên 0,01
  const feeInfo = (pid) => ({ flat: C.FLAT, now: C.TIERS[tier(pid)].fee, tiers: C.TIERS, at: tier(pid), have: progress(pid) });

  /* ---------- Trao hàng ---------- */
  function sellable(pid, item, u) {
    const a = acct(pid), kind = kindOf(item);
    if (kind === 'gear') {
      const g = A.piece(a, Number(u));
      if (g.g !== item) fail('Người này cần món khác');
      if (A.isWorn(a, g.u)) fail('Trang bị đang mặc, hãy tháo ra trước');
      if (g.s < C.GEAR_MIN) fail(`Trang bị từ ${C.GEAR_MIN} sao mới bán được`);
      return g;
    }
    const c = A.card(a, Number(u)) || fail('Bạn không có thẻ này');
    if (A.keyOf(c) !== item) fail('Người này cần thẻ khác');
    if (c.lock) fail('Thẻ này bị khóa, không bán được');
    if (a.hero === c.u || a.pet === c.u) fail('Thẻ đang ra trận, hãy đổi đội hình trước');
    if (kind === 'pet' && c.lv < A.SELL_LV) fail(`Pet từ cấp ${A.SELL_LV} mới bán được, pet này cấp ${c.lv}`);
    return c;
  }
  // Lấy hàng khỏi kho người bán để giữ chỗ.
  function hold(pid, item, u, n) {
    const a = acct(pid), kind = kindOf(item);
    if (!single(kind)) { if (stock(a, item) < n) A.miss(`Kho chỉ còn ${stock(a, item)} ${nameOf(item)}`, item, n - stock(a, item)); addStock(a, item, -n); return null; }
    const x = sellable(pid, item, u), list = kind === 'gear' ? a.gear : a.cards;
    list.splice(list.indexOf(x), 1);
    return x;
  }
  // Trao hàng. Trả đúng thẻ cũ khi hủy, hoặc cấp mã mới khi sang chủ khác.
  function hand(pid, item, x, n, own) {
    const a = acct(pid), kind = kindOf(item);
    if (!single(kind)) return addStock(a, item, n);
    const list = kind === 'gear' ? a.gear : a.cards;
    if (own) return list.push(x);
    return list.push({ ...x, u: ++a.uid });
  }
  function space(pid, kind) {
    const a = acct(pid), wait = book.orders.filter((o) => o.pid === pid && o.side === 'buy' && (kind === 'gear' ? o.kind === 'gear' : o.kind === 'pet' || o.kind === 'hero')).length;
    if (kind === 'gear' && a.gear.length + wait >= A.MAX_GEAR) fail('Kho trang bị đã đầy');
    if ((kind === 'pet' || kind === 'hero') && a.cards.length + wait >= A.MAX_CARDS) fail('Kho thẻ đã đầy');
  }
  const real = (pid) => { const g = progress(pid); return g.days >= C.PARTNER.days && g.match >= C.PARTNER.match; };

  // Hàng và tiền đã được lấy khỏi hai bên từ trước, ở đây chỉ trao. `promo` là phần Hub tặng trong số tiền đó.
  function settle(seller, buyer, item, x, n, price, rate, promo, cur) {
    const total = money(price * n), fee = feeOf(total, rate), net = money(total - fee), what = `${single(kindOf(item)) ? '' : n + ' '}${nameOf(item, x)}`;
    A.move(acct(seller), cur, net, `Bán ${what}`, Math.max(0, promo - fee));
    hand(buyer, item, x, n);
    note(seller, `Đã bán ${what} cho ${name(buyer)}, nhận ${vi(net)} ${unit[cur]} (phí ${vi(fee)})`);
    note(buyer, `Đã mua ${what} của ${name(seller)}, trả ${vi(total)} ${unit[cur]}`);
    if (real(buyer)) players[seller].st.partners[buyer] = 1;
    if (real(seller)) players[buyer].st.partners[seller] = 1;
  }
  const room = (pid) => { if (book.orders.filter((o) => o.pid === pid).length >= C.MAX_ORDERS) fail(`Mỗi người tối đa ${C.MAX_ORDERS} lệnh`); };
  // Lấy tiền từ lệnh mua đã giữ sẵn, theo đúng số lượng khớp.
  function draw(o, n) { const total = money(o.price * n), promo = Math.min(o.promo || 0, total); o.promo = money((o.promo || 0) - promo); o.hold = money(o.hold - total); o.qty -= n; if (o.qty <= 0) pull(o); return promo; }

  function sell(pid, { item, u, price, n }) {
    if (kindOf(item) === 'pet') item = A.keyOf({ id: String(item).split(':')[0], r: String(item).split(':')[1] });
    const kind = kindOf(item) || fail('Không có vật phẩm này');
    if (kind === 'hero') fail('Anh hùng không bán được ở Chợ');
    n = checkQty(kind, n);
    const x = single(kind) ? sellable(pid, item, u) : null;
    checkPrice(item, price, x);
    const rate = rateFor(pid, kind);
    const wants = book.orders.filter((o) => o.side === 'buy' && o.item === item && o.cur === CUR && o.pid !== pid && o.price >= price).sort((p, q) => q.price - p.price || p.id - q.id);
    if (wants.reduce((s, o) => s + o.qty, 0) < n) room(pid);
    hold(pid, item, u, n);
    // Có người đang cần mua với giá cao hơn hoặc bằng thì khớp luôn theo giá của họ.
    let left = n;
    for (const o of wants) { if (!left) break; const k = Math.min(left, o.qty); left -= k; settle(pid, o.pid, item, x, k, o.price, o.rate || rate, draw(o, k), o.cur); }
    if (!left) return 'Đã khớp ngay với người cần mua';
    book.orders.push({ id: ++book.next, side: 'sell', pid, kind, item, cur: CUR, card: x || undefined, price, qty: left, exp: now() + C.LIVE });
    return left < n ? `Đã khớp ${n - left}, còn ${left} đang bán` : 'Đã đăng bán';
  }
  function buy(pid, { item, price, n }) {
    if (kindOf(item) === 'pet') item = A.keyOf({ id: String(item).split(':')[0], r: String(item).split(':')[1] });
    const kind = kindOf(item) || fail('Không có vật phẩm này');
    if (kind === 'hero') fail('Anh hùng chỉ có ở Cửa hàng');
    n = checkQty(kind, n);
    checkPrice(item, price, null);
    const asks = book.orders.filter((o) => o.side === 'sell' && o.item === item && o.cur === CUR && o.pid !== pid && o.price <= price).sort((p, q) => p.price - q.price || p.id - q.id);
    const quick = asks.reduce((s, o) => s + o.qty, 0);
    if (quick < n) room(pid);
    space(pid, kind);
    const cur = CUR;
    A.lack(acct(pid), cur, price * n);
    let left = n;
    for (const o of asks) { if (!left) break; const k = Math.min(left, o.qty); left -= k; fill(pid, o, k); }
    if (!left) return 'Đã khớp ngay với người đang bán';
    const promo = A.move(acct(pid), cur, -price * left, `Giữ để mua ${nameOf(item)}`);
    book.orders.push({ id: ++book.next, side: 'buy', pid, kind, item, cur, price, qty: left, hold: money(price * left), promo, exp: now() + C.LIVE });
    return `Đã đăng mua${left < n ? ` ${left} còn lại` : ''}, ${unit[cur]} được giữ tới khi khớp, hủy hoặc hết hạn`;
  }
  // Mua từ một lệnh đang bán.
  function fill(pid, o, n) {
    const promo = A.move(acct(pid), o.cur, -o.price * n, `Mua ${nameOf(o.item, o.card)}`);
    o.qty -= n; if (o.qty <= 0) pull(o);
    settle(o.pid, pid, o.item, o.card || null, n, o.price, o.rate || rateFor(o.pid, o.kind), promo, o.cur);
  }
  function take(pid, { id, u, n }) {
    sweep();
    const o = book.orders.find((x) => x.id === Number(id)) || fail('Lệnh này vừa hết');
    if (o.pid === pid) fail('Đây là lệnh của bạn');
    n = single(o.kind) ? 1 : checkQty(o.kind, n);
    if (n > o.qty) fail(`Lệnh này chỉ còn ${o.qty}`);
    if (o.side === 'sell') { space(pid, o.kind); fill(pid, o, n); return 'Mua thành công'; }
    const x = hold(pid, o.item, u, n);
    settle(pid, o.pid, o.item, x, n, o.price, o.rate || rateFor(pid, o.kind), draw(o, n), o.cur);
    return 'Bán thành công';
  }
  function release(o, why) {
    pull(o);
    if (o.side === 'sell') hand(o.pid, o.item, o.card, o.qty, true); else A.move(acct(o.pid), o.cur, o.hold, `Trả lại tiền giữ (${why})`, o.promo || 0);
    note(o.pid, `Lệnh ${o.side === 'sell' ? 'bán' : 'mua'} ${nameOf(o.item, o.card)} ${why}, ${o.side === 'sell' ? 'hàng về kho' : 'tiền về ví'}`);
  }
  function cancel(pid, id) { const o = book.orders.find((x) => x.id === Number(id) && x.pid === pid) || fail('Lệnh này vừa hết'); release(o, 'đã hủy'); return o.side === 'sell' ? 'Đã hủy, hàng về kho' : 'Đã hủy, tiền về ví'; }
  function sweep() { const old = book.orders.filter((o) => o.exp <= now()); old.forEach((o) => release(o, 'hết hạn')); return old.length; }

  function run(pid, body) {
    if (body.do === 'list') return '';
    if (body.do === 'cancel') return cancel(pid, body.id);
    if (body.do === 'sell') return sell(pid, body);
    if (body.do === 'buy') return buy(pid, body);
    if (body.do === 'take') return take(pid, body);
    return fail('Không hiểu yêu cầu');
  }
  // Không gửi độ tốt `q` của trang bị cho người khác.
  const list = (pid) => book.orders.map((o) => ({ id: o.id, side: o.side, kind: o.kind, item: o.item, cur: o.cur, lv: o.card && o.card.lv, star: o.card && (o.kind === 'gear' ? o.card.s : o.card.star), price: o.price, qty: o.qty, exp: o.exp, name: name(o.pid), mine: o.pid === pid, rate: o.mine ? o.rate : undefined })).sort((x, y) => (x.side === 'sell' ? x.price - y.price : y.price - x.price));
  // Khoảng giá để trình duyệt gợi ý.
  const limits = () => ({ items: Object.fromEntries(['egg', ...Object.keys(foods), ...Object.keys(fishes), ...G.CRYSTALS.map((c) => 'cr-' + c.id)].map((i) => [i, bounds(i)])), gear: { GEAR_BASE: C.GEAR_BASE, GEAR_MIN: C.GEAR_MIN, RANGE: C.RANGE } });
  // Chợ không còn bán anh hùng: lệnh anh hùng từ bản cũ được gỡ, thẻ và tiền giữ trả về đúng chủ.
  for (const o of book.orders.filter((x) => x.kind === 'hero')) release(o, 'đã gỡ vì Chợ không bán anh hùng nữa');
  return { limits, run, sell, buy, take, cancel, list, sweep, feeInfo, feeOf, bounds, tier };
};
