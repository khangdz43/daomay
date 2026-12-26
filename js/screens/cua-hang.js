// Cửa hàng: Trứng Bí Ẩn và pet, quần áo theo hệ, anh hùng.
(() => {
  const { card, header, balance, nav, buffs, scroll, num, sheet, row, note, run, short, tabs, gearArt, gearAbout, cardAbout, left, tierClass, statText } = DM.ui;
  const { net, account: A, gear: G } = DM;
  const heroes = (x) => A.kindOf(x.id) === 'hero', cur = (x) => (heroes(x) ? 'hub' : 'xu'), unit = (x) => (heroes(x) ? 'H' : 'xu'); // chỉ anh hùng và trứng tính bằng H
  const SETS = G.SETS.filter((x) => x.shop), GIAP = (id) => DM.byId(DM.PETS, id).kind === 'giap';
  const face = (look) => { const t = net.team(); return DM.m3.face(t.hero, { ...t.look, ...look }).src; };

  function shopCard(item) {
    const kind = A.kindOf(item.id), low = net.acct()[cur(item)] < item.price, own = A.owned(net.acct(), item.id).length, have = kind === 'hero' && own;
    return card({
      item, kind, note: own ? `Đang có ${own}` : kind === 'hero' ? `Khắc ${A.info(item.beats).el}` : `+${item.exp}% EXP`, cls: 'card--shop', tip: 'i:' + item.id,
      footer: `${kind === 'hero' ? '' : buffs(item.id, 1, false, 1, 2)}<button class="buy${have ? ' is-own' : low ? ' is-low' : ''}" data-act="ask" data-arg="${item.id}"${have ? ' disabled' : ''}>${have ? 'Đã có' : `${num(item.price)} ${unit(item)}`}</button>`
    });
  }
  function confirm(s) {
    const [id] = s.id.split(':'), x = A.info(s.id), have = net.acct()[cur(x)], u = unit(x);
    return sheet(heroes(x) ? `Mua anh hùng hệ ${x.el}?` : `Mua pet ${x.name}?`, `
      <div class="${tierClass(x.tier)} choose__art" style="margin: 0 auto"><i class="aura"></i><img src="${x.src}" alt="" style="object-fit: contain"></div>
      ${!heroes(x) && GIAP(id) ? `<div class="chips chips--tier">${DM.RARITY.map((t) => `<button class="${tierClass(t.id)}" data-act="tier" data-arg="${t.id}" aria-pressed="${t.id === x.tier}">${t.name}</button>`).join('')}</div>` : ''}
      ${heroes(x) ? row('Hệ', `${x.el}, khắc ${A.info(x.beats).el}`) : row('Độ hiếm', `<span class="tier-text ${tierClass(x.tier)}">${DM.tierName(x.tier)}</span>`)}${cardAbout(s.id)}
      ${row('Giá', `${num(x.price)} ${u}`)}${have < x.price ? row('Bạn đang có', `${num(have)} ${u}`, 'checkout__total') : row('Số dư sau khi mua', `${num(have - x.price)} ${u}`, 'checkout__total')}
      <div class="muted">${heroes(x) ? 'Mỗi người chỉ mua một thẻ mỗi hệ. Anh hùng chỉ mặc áo lót, quần đùi; quần áo mua riêng.' : 'Pet mới bắt đầu từ cấp 1, lên cấp 10 thì bán lại được.'}</div>`, have < x.price ? `Thiếu ${num(x.price - have)} ${u}` : 'Mua', { busy: s.busy });
  }
  function tryOn(s) {
    const x = G.info(s.g), have = net.acct().xu, n = net.acct().gear.filter((g) => g.g === s.g).length;
    return sheet(x.name, `
      <div class="try ${tierClass(x.tier)}"><img src="${face({ [x.slot]: x.set })}" alt="Mặc thử ${x.name}"><div class="try__piece">${gearArt(s.g)}</div></div>
      ${gearAbout({ g: s.g, s: 0, q: 1 })}
      ${row('Giá', `${num(x.price)} xu`)}${have < x.price ? row('Bạn đang có', `${num(have)} xu`, 'checkout__total') : row('Xu sau khi mua', num(have - x.price), 'checkout__total')}
      ${n ? `<div class="muted">Bạn đang có ${n} món này.</div>` : ''}`, have < x.price ? `Thiếu ${num(x.price - have)} xu` : 'Mua', { busy: s.busy, act: 'okGear' });
  }
  const shelf = (list) => `<div class="shelf">${list.map(shopCard).join('')}</div>`;

  function eggs() {
    const e = net.egg(), ve = net.acct().ve || 0, out = e.day && !e.left && !ve;
    return `<section class="panel egg-offer">
        <div class="egg-offer__top">
          <div class="egg-offer__art"><img src="assets/trung-bi-an.webp" alt="Trứng Bí Ẩn"></div>
          <div class="egg-offer__text"><h2>Trứng Bí Ẩn</h2><div>Ra ngẫu nhiên một trong 12 con giáp theo tỉ lệ cố định bên dưới, khóa theo tài khoản.</div></div>
        </div>
        <div class="odds">${DM.RARITY.map((t) => `<div class="${tierClass(t.id)}"><div class="odds__rate">${t.rate}%</div><div class="odds__tier">${t.name}</div></div>`).join('')}</div>
        <div class="egg-offer__note">⏳ Do lượng trứng khan hiếm nên giá sẽ tăng dần theo thời gian.${e.day ? ` Hôm nay còn ${e.left}/${e.day} quả.` : ''}${e.next ? ` Sau ${left(e.next.at - Date.now())} nữa giá lên ${num(e.next.price)} H.` : ''}</div>
        ${out ? '<button class="btn-gold" disabled>Hôm nay đã hết trứng</button>' : `<a class="btn-gold" href="#/mo-trung">${ve ? `Mở miễn phí, còn ${ve} vé` : `Mở trứng, ${num(e.price)} H`}</a>`}
      </section>
      <div class="shop-title"><h2>12 con giáp</h2><span>Bấm giá để xem kỹ</span></div>${shelf(DM.PETS.filter((p) => p.kind === 'giap'))}
      <div class="shop-title"><h2>✨ Pet mới</h2><span>Vừa cập bến, giúp cả nông trại</span></div>${shelf(DM.PETS.filter((p) => p.kind === 'moi'))}
      <div class="shop-title"><h2>Pet đặc biệt</h2><span>Mua bằng xu, bán lại từ cấp 10</span></div>${shelf(DM.PETS.filter((p) => p.kind === 'db'))}`;
  }
  function clothes(s) {
    const set = G.setOf(s.set), a = net.acct(), list = Object.values(G.ITEMS).filter((x) => x.set === s.set).sort((x, y) => x.price - y.price);
    return `<div class="stack"><div class="chips">${SETS.map((x) => `<button data-act="set" data-arg="${x.id}" aria-pressed="${x.id === s.set}">${DM.byId(DM.HEROES, x.id).el}: ${x.name}</button>`).join('')}</div>
      <div class="muted">Ai mặc cũng được. ${set.text}.</div>
      <div class="wares">${list.map((x) => { const it = { g: x.id, s: 0, q: 1 }, n = a.gear.filter((g) => g.g === x.id).length; return `<button class="ware ${tierClass(x.tier)}" data-act="see" data-arg="${x.id}" data-tip="i:${x.id}">${gearArt(x.id)}<b>${x.name}</b><span>${statText(G.stats(it))}</span><span class="farm-line">${DM.farmText(G.farmOf(it)).join(', ')}</span><i class="buy${a.xu < x.price ? ' is-low' : ''}">${num(x.price)} xu</i>${n ? `<em>Có ${n}</em>` : ''}</button>`; }).join('')}</div>
      <a class="btn-blue" href="#/trang-bi">Mở Trang bị của bạn</a></div>`;
  }

  DM.screen('cua-hang', {
    title: 'Cửa hàng',
    state() { const q = new URLSearchParams(location.hash.split('?')[1] || ''), g = G.info(q.get('do')); return { tab: g ? 'do' : ['trung', 'do', 'tuong'].includes(q.get('muc')) ? q.get('muc') : 'trung', set: g && g.price ? g.set : (SETS.find((x) => x.id === net.team().hero) || SETS[0]).id, id: '', g: g && g.price ? g.id : '', busy: false, note: '', bad: false, n: 0 }; },
    enter: (ctx) => { net.send('acct', { do: 'view' }).then(() => ctx.set({})); },
    actions: {
      tab: (ctx, tab) => ctx.set({ tab, note: '' }),
      set: (ctx, set) => ctx.set({ set, note: '' }),
      ask: (ctx, id) => ctx.set({ id, note: '' }),
      tier: (ctx, t) => ctx.set((s) => ({ id: `${s.id.split(':')[0]}:${t}` })),
      see: (ctx, g) => ctx.set({ g, note: '' }),
      close: (ctx) => ctx.set({ id: '', g: '' }),
      ok(ctx) { const x = A.info(ctx.state.id); if (short(ctx, cur(x), x.price)) return ctx.set({ id: '' }); return run(ctx, 'acct', { do: 'buy', id: ctx.state.id }, (r) => ({ id: '', note: r.error || `Đã mua ${x.name}` })); },
      okGear(ctx) { const x = G.info(ctx.state.g); if (short(ctx, 'xu', x.price)) return ctx.set({ g: '' }); return run(ctx, 'acct', { do: 'gear', id: x.id }, (r) => ({ g: '', note: r.error || `Đã mua ${x.name}, vào Trang bị để mặc` })); }
    },
    view: (s) => `
      ${header('Cửa hàng', balance())}
      ${scroll(`<div class="stack" style="padding-bottom: 10px">${tabs('tab', [['trung', 'Trứng, pet'], ['do', 'Quần áo'], ['tuong', 'Anh hùng']], s.tab, 'tabs--3')}${note(s)}</div>
        ${s.tab === 'do' ? clothes(s) : s.tab === 'tuong' ? `<div class="shop-title"><h2>Anh hùng ngũ hành</h2><span>1.000 H mỗi hệ</span></div>${shelf(DM.HEROES)}<div class="stack"><div class="muted">Anh hùng mặc sẵn áo lót và quần đùi theo màu hệ. Mua thêm quần áo để tăng chỉ số và đổi dáng vẻ.</div></div>` : eggs()}`)}
      ${nav('cua-hang')}
      ${s.id ? confirm(s) : s.g ? tryOn(s) : ''}`
  });
})();
