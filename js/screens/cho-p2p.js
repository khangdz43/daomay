// Chợ P2P: đăng bán, đăng mua, mua bán với lệnh của người khác. Khớp lệnh ở cho.js trên máy chủ.
(() => {
  const { header, balance, nav, num, row, esc, rank, stars, scroll, tabs, note, sheet, thing, left, run } = DM.ui;
  const { net, account: A, gear: G } = DM;
  let timer = 0;
  const KINDS = [['pet', 'Pet'], ['gear', 'Trang bị'], ['cr', 'Tinh thể'], ['egg', 'Trứng'], ['food', 'Lương thực'], ['fish', 'Cá']];
  const one = (k) => k === 'pet' || k === 'gear', unit = (cur) => (cur === 'hub' ? 'H' : 'xu'), cheap = (k) => k === 'egg' || k === 'food' || k === 'fish'; // lệnh mới đều bằng xu, lệnh H cũ vẫn hiện đúng H
  const money = (n) => Math.round(n * 100) / 100, feeOf = (t, r) => Math.min(t, Math.ceil(Math.round(t * r * 1e4) / 100) / 100);
  const whole = (v, max) => Math.min(max, Math.floor(Number(String(v).replace(/\D/g, '')) || 0));
  const stock = (item) => { const a = net.acct(); return item === 'egg' ? a.egg : item.startsWith('cr-') ? a.cr[item.slice(3)] : DM.FISH[item] ? a.fish[item] : a.food[item]; };
  const rate = (s, k) => (cheap(k) ? s.fee.now : s.fee.flat);
  const badge = (o) => (o.kind === 'gear' ? stars(o.star) : o.kind === 'pet' ? rank(o) : '');

  // Thẻ hoặc đồ của mình bán được, theo đúng luật của máy chủ.
  function spare(kind) {
    const a = net.acct();
    if (kind === 'gear') return a.gear.filter((g) => g.s >= 2 && !A.isWorn(a, g.u)).map((g) => ({ key: String(g.u), u: g.u, item: g.g, x: g, sub: stars(g.s) }));
    if (kind === 'pet') return a.cards.filter((c) => A.kindOf(c.id) === 'pet' && !c.lock && c.u !== a.pet && c.lv >= A.SELL_LV).map((c) => ({ key: String(c.u), u: c.u, item: A.keyOf(c), x: c, sub: rank(c) }));
    return goods(kind).filter((x) => stock(x.item) > 0);
  }
  const goods = (kind) => (kind === 'pet' ? DM.PETS.flatMap((p) => (p.kind === 'giap' ? DM.RARITY.map((t) => `${p.id}:${t.id}`) : [p.id])) : kind === 'gear' ? Object.keys(G.ITEMS) : kind === 'cr' ? G.CRYSTALS.map((c) => 'cr-' + c.id) : kind === 'egg' ? ['egg'] : Object.keys(kind === 'fish' ? DM.FISH : DM.CROPS)).map((item) => ({ key: item, item, sub: kind === 'pet' ? `<small class="tier-text">${DM.tierName(A.info(item).tier)}</small>` : kind === 'gear' ? '' : `<small>Có ${stock(item)}</small>` }));
  function limit(s, kind, it, side) {
    if (kind === 'pet') return side === 'sell' ? A.bounds(it.item, it.x.star, it.x.lv) : A.bounds(it.item, A.MAX_STAR, 20);
    if (kind === 'gear') return G.bounds(it.item, side === 'sell' ? it.x.s : undefined, s.lim.gear);
    return s.lim.items[it.item];
  }

  function order(o) {
    const x = thing(o.item), dead = !o.mine && o.side === 'buy' && (one(o.kind) ? !spare(o.kind).some((c) => c.item === o.item) : stock(o.item) < 1);
    return `<div class="listing tier-${x.tier.toLowerCase()}${o.mine ? ' is-mine' : ''}">
      <span class="listing__art stage" data-tip="i:${o.item}|${o.star === undefined ? '' : o.star}|${o.lv || ''}">${x.art}</span>
      <span class="listing__text"><span class="listing__name">${x.name}${o.kind === 'pet' || o.kind === 'gear' ? ` <small class="tier-text">${DM.tierName(x.tier)}</small>` : ''}</span><span>${badge(o)}${one(o.kind) ? (o.side === 'buy' ? 'Cấp, sao bất kỳ' : '') : `Còn ${o.qty}`}</span>
        <span class="listing__seller">${o.mine ? 'Lệnh của bạn' : esc(o.name)}, còn ${left(o.exp - Date.now())}</span></span>
      <span class="listing__side"><span class="listing__price">${num(o.price)} ${unit(o.cur)}</span>
        <button class="buy" data-act="${o.mine ? 'cancel' : 'take'}" data-arg="${o.id}"${dead ? ' ' : ''}>${o.mine ? 'Hủy' : dead ? 'Tìm hàng' : o.side === 'sell' ? 'Mua' : 'Bán'}</button></span></div>`;
  }
  const chips = (s) => `<div class="chips">${KINDS.map(([k, label]) => `<button data-act="kind" data-arg="${k}" aria-pressed="${k === s.kind}">${label}</button>`).join('')}</div>`;

  function browse(s) {
    const list = s.orders.filter((o) => o.side === s.tab && o.kind === s.kind).sort((x, y) => (y.item === s.want) - (x.item === s.want));
    return `${chips(s)}${s.want && s.tab === 'sell' ? `<div class="muted">Bạn đang cần ${thing(s.want).name}. ${list.some((o) => o.item === s.want && !o.mine) ? 'Các lệnh đúng loại nằm trên cùng.' : 'Chưa ai bán loại này.'}</div>${list.some((o) => o.item === s.want && !o.mine) ? '' : `<button class="btn-gold" data-act="form" data-arg="buy">＋ Đăng mua ${thing(s.want).name}</button>`}` : ''}<button class="${s.want && s.tab === 'sell' ? 'btn-blue' : 'btn-gold'}" data-act="form" data-arg="${s.tab}">${s.tab === 'sell' ? '＋ Đăng bán' : '＋ Đăng mua'}</button>
      ${list.length ? list.map(order).join('') : `<div class="panel board__empty"><b>${s.tab === 'sell' ? 'Kệ này đang trống' : 'Chưa ai tìm mua loại này'}</b><span class="muted">${s.tab === 'sell' ? 'Bấm Đăng bán để là người đầu tiên, hoặc chọn loại khác ở trên.' : 'Chọn loại khác ở trên, hoặc đăng món bạn đang cần.'}</span></div>`}`;
  }
  function mine(s) {
    const list = s.orders.filter((o) => o.mine), f = s.fee, next = f.tiers[f.at + 1], h = f.have, need = next && [['days', 'ngày chơi'], ['harvest', 'lần thu hoạch'], ['match', 'trận với người chơi khác'], ['partner', 'bạn hàng khác nhau']].filter(([k]) => next[k]).map(([k, t]) => `${Math.min(h[k], next[k])}/${next[k]} ${t}`).join(', ');
    return `<div class="panel fee">${row('Phí bán pet, trang bị, tinh thể', `${f.flat * 100}%`)}${row('Phí bán trứng, lương thực, cá', `${Math.round(f.now * 100)}%`)}${next ? `<div class="muted">Xuống ${Math.round(next.fee * 100)}%: ${need}</div>` : '<div class="muted">Bạn đang ở mức phí thấp nhất.</div>'}</div>
      <h2 class="team__title">Lệnh đang chờ (${list.length}/10)</h2>${list.map(order).join('') || '<div class="panel board__empty">Bạn chưa có lệnh nào.</div>'}`;
  }
  const history = () => { const log = net.acct().log || []; return log.length ? `<div class="panel market-log">${log.map((x) => `<div>${esc(DM.words(x.text))}<br><small class="muted">${DM.ui.when(x.at)}</small></div>`).join('')}</div>` : '<div class="muted">Chưa có giao dịch.</div>'; };

  function form(s) {
    const f = s.form, sell = f.side === 'sell', list = sell ? spare(s.kind) : goods(s.kind), it = list.find((x) => x.key === f.key);
    const b = it && limit(s, s.kind, it, f.side), off = !it || f.price < b.min || f.price > b.max || f.n < 1 || (sell && !one(s.kind) && f.n > stock(it.item));
    return `<h2 class="team__title">${sell ? 'Đăng bán' : 'Đăng mua'}</h2>${chips(s)}
      ${list.length ? `<div class="shelf shelf--pick">${list.map((x) => { const t = thing(x.item); return `<button class="pick-card tier-${t.tier.toLowerCase()}" data-act="pick" data-arg="${x.key}" data-tip="${x.u ? (s.kind === 'gear' ? 'g:' : 'c:') + x.u : 'i:' + x.item}" aria-pressed="${x.key === f.key}">${t.art}<span>${t.name}</span>${x.sub}</button>`; }).join('')}</div>` : `<div class="panel board__empty">${{ pet: 'Pet phải từ cấp 10, không khóa và không đang ra trận.', gear: 'Trang bị phải từ 2 sao và đã tháo ra.' }[s.kind] || 'Kho đang trống.'}</div>`}
      ${it ? `<div class="panel sell"><div class="muted">Giá cho phép: ${num(b.min)} tới ${num(b.max)} xu${one(s.kind) ? '' : ' mỗi đơn vị'}</div>
        <div class="sell__price"><button data-act="adjust" data-arg="-1" aria-label="Giảm giá">−</button><input class="price-input" inputmode="numeric" data-input="price" value="${f.price || ''}" aria-label="Giá"><button data-act="adjust" data-arg="1" aria-label="Tăng giá">+</button></div>
        ${one(s.kind) ? '' : `<label class="field" style="width: 100%">Số lượng<input inputmode="numeric" data-input="qty" value="${f.n || ''}"></label>`}</div>
      <button class="btn-gold" data-act="review"${off ? ' disabled' : ''}>Xem lại lệnh</button>` : ''}
      <button class="btn-blue" data-act="back">Quay lại chợ</button>`;
  }

  // Bảng xác nhận: đủ vật phẩm, số lượng, giá, phí, tiền nhận, thời hạn và số dư sau giao dịch.
  function confirm(s) {
    const c = s.sure, k = c.kind, cur = c.cur || 'xu', u = unit(cur), total = money(c.price * c.n), selling = c.sell, r = c.rate === undefined ? rate(s, k) : c.rate, fee = feeOf(total, r), have = net.acct()[cur];
    return sheet(selling ? 'Xác nhận bán' : 'Xác nhận mua', `
      ${row('Vật phẩm', `${thing(c.item).name}${k === 'pet' ? ' ' + DM.tierName(thing(c.item).tier) : ''} ${c.sub || ''}`)}
      ${c.max > 1 ? `<label class="field">Số lượng (tối đa ${c.max})<input inputmode="numeric" data-input="sureQty" value="${c.n || ''}"></label>` : row('Số lượng', c.n)}
      ${row('Giá', `${num(c.price)} ${u}`)}${row('Tổng', `${num(total)} ${u}`)}
      ${selling ? row(`Phí bán ${Math.round(r * 100)}%`, `${num(fee)} ${u}`) + row(c.post ? 'Bạn nhận khi bán được' : 'Bạn thực nhận', `${num(total - fee)} ${u}`, 'checkout__total') : row('Phí', 'Người bán trả') + row(c.post ? `${u} bị giữ` : 'Bạn trả', `${num(total)} ${u}`, 'checkout__total')}
      ${row(`${u} sau giao dịch`, num(selling ? (c.post ? have : have + total - fee) : have - total))}
      ${one(k) ? '' : row('Kho sau giao dịch', selling ? stock(c.item) - c.n : c.post ? `${stock(c.item)} (+${c.n} khi khớp)` : stock(c.item) + c.n)}
      ${c.post ? row('Thời hạn', '3 ngày, hết hạn tự trả lại') : ''}`, selling ? 'Bán' : 'Mua', { busy: s.busy, off: c.n < 1 || c.n > c.max });
  }

  const pick = (r) => (r.orders ? { orders: r.orders, fee: r.fee, lim: r.lim } : {});
  const load = async (ctx) => { const r = await net.market({ do: 'list' }); ctx.set({ ...pick(r), ready: !!r.fee, off: net.online() === false }); };
  // Chọn sẵn món và giá gợi ý.
  function start(s, side, kind, key) {
    const list = side === 'sell' ? spare(kind) : goods(kind), it = key === undefined ? list[0] : list.find((x) => x.key === key);
    return { side, key: it ? it.key : null, price: it ? limit(s, kind, it, side).base : 0, n: 1 };
  }

  DM.screen('cho-p2p', {
    title: 'Chợ P2P',
    state() { const q = new URLSearchParams(location.hash.split('?')[1] || ''), k = q.get('kind'), want = q.get('item') || ''; return { want: G.CRYSTALS.some((c) => 'cr-' + c.id === want) ? want : '', tab: 'sell', kind: KINDS.some(([x]) => x === k) ? k : 'pet', orders: [], fee: null, lim: null, ready: false, off: false, form: null, sure: null, busy: false, note: '', bad: false, n: 0 }; },
    enter(ctx) { load(ctx); timer = setInterval(() => { if (!ctx.state.busy) load(ctx); }, 4000); },
    leave() { clearInterval(timer); },
    actions: {
      tab: (ctx, tab) => ctx.set({ tab, form: null, sure: null, note: '' }),
      kind: (ctx, kind) => ctx.set((s) => ({ kind, note: '', form: s.form && start(s, s.form.side, kind) })),
      form: (ctx, side) => ctx.set((s) => ({ form: start(s, side, s.kind, side === 'buy' && s.kind === 'cr' && s.want ? s.want : undefined), note: '' })),
      back: (ctx) => ctx.set({ form: null, note: '' }),
      close: (ctx) => ctx.set({ sure: null }),
      pick: (ctx, key) => ctx.set((s) => ({ form: start(s, s.form.side, s.kind, key) })),
      price: (ctx, v) => ctx.set((s) => ({ form: { ...s.form, price: whole(v, 999999) } })),
      qty: (ctx, v) => ctx.set((s) => ({ form: { ...s.form, n: whole(v, 99) } })),
      sureQty: (ctx, v) => ctx.set((s) => ({ sure: { ...s.sure, n: whole(v, 99) } })),
      adjust: (ctx, dir) => ctx.set((s) => { const list = s.form.side === 'sell' ? spare(s.kind) : goods(s.kind), { min, max } = limit(s, s.kind, list.find((x) => x.key === s.form.key), s.form.side), p = s.form.price, by = p >= 1000 ? 50 : p >= 100 ? 10 : 1; return { form: { ...s.form, price: Math.min(max, Math.max(min, p + dir * by)) } }; }),
      review: (ctx) => ctx.set((s) => { const f = s.form, sell = f.side === 'sell', it = (sell ? spare(s.kind) : goods(s.kind)).find((x) => x.key === f.key); return { sure: { post: true, sell, kind: s.kind, item: it.item, u: it.u, sub: it.x ? it.sub : '', price: f.price, n: f.n, max: f.n } }; }),
      take: (ctx, id) => ctx.set((s) => {
        const o = s.orders.find((x) => x.id === Number(id));
        if (!o) return null;
        if (o.side === 'buy' && !one(o.kind) && stock(o.item) < 1) return { note: '', lack: { item: o.item, n: 1 } };
        if (o.side === 'buy' && one(o.kind) && !spare(o.kind).some((c) => c.item === o.item)) return { note: '', lack: { item: o.item, n: 1 } };
        const sell = o.side === 'buy', give = sell && one(o.kind) ? spare(o.kind).filter((c) => c.item === o.item).sort((x, y) => (x.x.s || x.x.star || 0) - (y.x.s || y.x.star || 0) || (x.x.lv || 0) - (y.x.lv || 0))[0] : null; // đưa món yếu nhất trước để không bán nhầm đồ xịn
        return { note: '', sure: { sell, cur: o.cur, kind: o.kind, id: o.id, item: o.item, u: give ? give.u : undefined, sub: give ? give.sub : badge(o), price: o.price, n: 1, max: one(o.kind) ? 1 : sell ? Math.min(o.qty, stock(o.item)) : o.qty } };
      }),
      ok(ctx) { const c = ctx.state.sure; run(ctx, 'market', c.post ? { do: c.sell ? 'sell' : 'buy', item: c.item, u: c.u, price: c.price, n: c.n } : { do: 'take', id: c.id, u: c.u, n: c.n }, (r) => ({ ...pick(r), sure: null, ...(r.error ? {} : { form: null, ...(c.post ? { tab: 'mine' } : {}) }) })); },
      cancel: (ctx, id) => run(ctx, 'market', { do: 'cancel', id: Number(id) }, pick)
    },
    view: (s) => `
      ${header('Chợ P2P', balance())}
      ${scroll(`<div class="stack stack--market">
        ${tabs('tab', [['sell', 'Đang bán'], ['buy', 'Đăng mua'], ['mine', 'Của tôi'], ['log', 'Lịch sử']], s.tab, 'tabs--4')}
        ${note(s)}
        ${s.off ? '<div class="panel board__empty">Chợ cần nối máy chủ để gặp người mua và người bán khác.</div>' : !s.ready ? '<div class="muted">Đang mở chợ…</div>' : s.form ? form(s) : s.tab === 'mine' ? mine(s) : s.tab === 'log' ? history() : browse(s)}
      </div>`)}
      ${nav('cho-p2p')}
      ${s.sure ? confirm(s) : ''}`
  });
})();
