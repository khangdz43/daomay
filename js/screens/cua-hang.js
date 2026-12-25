(() => {
  const { card, header, balance, nav, buffs, scroll, num, sheet, row, note, run } = DM.ui;
  const { net, account: A } = DM;
  const heroes = (x) => A.kindOf(x.id) === 'hero';

  function shopCard(item) {
    const kind = A.kindOf(item.id), low = net.acct().hub < item.price, own = A.owned(net.acct(), item.id).length, have = kind === 'hero' && own;
    return card({
      item, kind, note: own ? `Đang có ${own}` : kind === 'hero' ? `Khắc ${A.info(item.beats).el}` : `+${item.exp}% EXP`, cls: 'card--shop',
      footer: `${buffs(item.id)}<button class="buy${have ? ' is-own' : low ? ' is-low' : ''}" data-act="ask" data-arg="${item.id}"${low || have ? ' disabled' : ''}>${have ? 'Đã có' : low ? 'Thiếu Hub' : num(item.price) + ' H'}</button>`
    });
  }
  function confirm(s) {
    const x = A.info(s.id), hub = net.acct().hub;
    return sheet(heroes(x) ? `Mua anh hùng hệ ${x.el}?` : `Mua pet ${x.name}?`, `
      <div class="tier-${x.tier.toLowerCase()} choose__art" style="margin: 0 auto"><i class="aura"></i><img src="${x.src}" alt="" style="object-fit: contain"></div>
      ${heroes(x) ? row('Hệ', `${x.el}, khắc ${A.info(x.beats).el}`) + row('Kỹ năng P2P', DM.pvp.ULT[x.id].name) + `<div class="muted">${DM.pvp.ULT[x.id].text}. Trong tháp: ${DM.battle.KITS[x.id].trait.toLowerCase()}.</div>` : row('Độ hiếm', x.tier) + row('Trong tháp', DM.battle.PETKITS[x.id].text)}
      ${row('Giá', `${num(x.price)} H`)}${row('Số dư hiện tại', `${num(hub)} H`)}${row('Số dư sau khi mua', `${num(hub - x.price)} H`, 'checkout__total')}
      <div class="muted">${heroes(x) ? 'Mỗi người chỉ mua một thẻ mỗi hệ, mua trùng không bị trừ H.' : 'Pet mới bắt đầu từ cấp 1, lên cấp 10 thì bán lại được.'}</div>`, 'Mua', { busy: s.busy });
  }
  const shelf = (list) => `<div class="shelf">${list.map(shopCard).join('')}</div>`;

  DM.screen('cua-hang', {
    title: 'Cửa hàng',
    state: () => ({ id: '', busy: false, note: '', bad: false, n: 0 }),
    actions: {
      ask: (ctx, id) => ctx.set({ id, note: '' }),
      close: (ctx) => ctx.set({ id: '' }),
      ok: (ctx) => run(ctx, 'acct', { do: 'buy', id: ctx.state.id }, (r) => ({ id: '', note: r.error || `Đã mua ${A.info(ctx.state.id).name}` }))
    },
    view(s) {
      const odds = ['Common', 'Rare', 'Epic', 'Legacy'].map((t) => [t, DM.PETS.filter((p) => p.tier === t).reduce((n, p) => n + p.rate, 0)]);
      return `
      ${header('Cửa hàng', balance())}
      ${scroll(`${s.note ? `<div class="stack" style="padding-bottom: 10px">${note(s)}</div>` : ''}<section class="panel egg-offer">
        <div class="egg-offer__top">
          <div class="egg-offer__art"><img src="assets/trung-bi-an.webp" alt="Trứng Bí Ẩn"></div>
          <div class="egg-offer__text"><h2>Trứng Bí Ẩn</h2><div>Pet ngẫu nhiên, khóa theo tài khoản. Quả thứ 10 chắc chắn từ Epic nếu 9 quả trước chưa có.</div></div>
        </div>
        <div class="odds">${odds.map(([t, n]) => `<div class="tier-${t.toLowerCase()}"><div class="odds__rate">${n}%</div><div class="odds__tier">${t}</div></div>`).join('')}</div>
        <a class="btn-gold" href="#/mo-trung">Mở trứng, 10 H</a>
      </section>
      <div class="shop-title"><h2>Anh hùng ngũ hành</h2><span>1.000 H mỗi hệ</span></div>${shelf(DM.HEROES)}
      <div class="shop-title"><h2>Pet đặc biệt</h2><span>Bán lại được từ cấp 10</span></div>${shelf(DM.PETS.filter((p) => p.kind === 'db'))}
      <div class="shop-title"><h2>12 con giáp</h2></div>${shelf(DM.PETS.filter((p) => p.kind === 'giap'))}`)}
      ${nav('cua-hang')}
      ${s.id ? confirm(s) : ''}`;
    }
  });
})();
