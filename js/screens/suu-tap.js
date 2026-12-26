// Bộ sưu tập: anh hùng, pet và trang bị. Bấm vào thứ đang có để tới trang nâng cấp.
(() => {
  const { card, header, nav, buffs, rank, scroll, tabs, gearArt, stars, tierClass } = DM.ui;
  const { net, account: A, gear: G } = DM;

  const album = (items, kind) => `<div class="album">${items.map((item) => {
    const a = net.acct(), c = A.best(a, item.id), n = A.owned(a, item.id).length, key = c && A.keyOf(c);
    const got = item.kind === 'giap' ? `<span class="tiers">${DM.RARITY.map((t) => `<i class="${tierClass(t.id)}${A.owned(a, `${item.id}:${t.id}`).length ? ' is-on' : ''}" title="${t.name}"></i>`).join('')}</span>` : '';
    return card({ item: c ? A.info(key) : item, kind, cls: 'card--album', locked: !c, name: c ? item.name + (n > 1 ? ' x' + n : '') : '???', note: c ? rank(c) : 'Chưa sở hữu', footer: c ? got + buffs(key, c.star, false, c.lv) : '', tip: c ? 'c:' + c.u : '', href: c ? `#/doi-hinh?u=${c.u}` : '#/cua-hang' + (kind === 'hero' ? '?muc=tuong' : '') });
  }).join('')}</div>`;

  function gears() {
    const a = net.acct();
    return G.SETS.map((set) => { const list = Object.values(G.ITEMS).filter((x) => x.set === set.id), best = (id) => a.gear.filter((g) => g.g === id).sort((x, y) => y.s - x.s)[0], have = list.filter((x) => best(x.id)).length;
      return `<h2>Bộ ${set.name} <span class="muted">${have}/${list.length}, ${set.shop ? 'bán ở Cửa hàng' : 'nhặt trong Tháp Mây'}</span></h2>
        <div class="bag">${list.map((x) => { const it = best(x.id), n = a.gear.filter((g) => g.g === x.id).length; return `<a class="slot ${tierClass(x.tier)}${it ? '' : ' is-none'}" data-tip="${it ? 'g:' + it.u : 'i:' + x.id}" href="${it ? `#/trang-bi?u=${it.u}` : x.price ? `#/cua-hang?do=${x.id}` : '#/leo-thap'}">${gearArt(x.id)}${G.SLOTS.find((q) => q.id === x.slot).name}${n > 1 ? ' x' + n : ''}<br>${it ? stars(it.s) : '<small class="muted">Chưa có</small>'}</a>`; }).join('')}</div>`; }).join('');
  }

  DM.screen('suu-tap', {
    title: 'Bộ sưu tập',
    state: () => ({ tab: /muc=do/.test(location.hash) ? 'do' : 'the' }),
    actions: { tab: (ctx, tab) => ctx.set({ tab }) },
    view: (s) => {
      const a = net.acct(), all = Object.keys(G.ITEMS).length;
      return `
      ${header('Bộ sưu tập', `<div class="album-count">${s.tab === 'do' ? `${new Set(a.gear.map((g) => g.g)).size}/${all}` : `${new Set(a.cards.map((c) => c.id)).size}/${DM.HEROES.length + DM.PETS.length}`}</div>`)}
      ${scroll(`<div class="stack stack--album">
        ${tabs('tab', [['the', 'Anh hùng, pet'], ['do', 'Trang bị']], s.tab)}
        <div class="muted">Bấm vào thứ đang có để nâng cấp. Đặt tay vào để xem đủ thông số.</div>
        ${s.tab === 'do' ? gears() : `<h2>Anh hùng</h2>${album(DM.HEROES, 'hero')}
        <h2 class="album-pets">12 con giáp</h2><div class="muted">Mỗi con có 5 độ hiếm, chấm sáng là bậc đã có.</div>${album(DM.PETS.filter((p) => p.kind === 'giap'), 'pet')}
        <h2 class="album-pets">Pet mới</h2>${album(DM.PETS.filter((p) => p.kind === 'moi'), 'pet')}
        <h2 class="album-pets">Pet đặc biệt</h2>${album(DM.PETS.filter((p) => p.kind === 'db'), 'pet')}
        <h2 class="album-pets">Pet mùa đầu</h2>${album(DM.PETS.filter((p) => p.kind === 'co'), 'pet')}`}
      </div>`)}
      ${nav('suu-tap')}`;
    }
  });
})();
