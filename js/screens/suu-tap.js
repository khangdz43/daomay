(() => {
  const { card, header, nav, buffs, rank, scroll } = DM.ui;
  const { net, account: A } = DM;

  const album = (items, kind) => `<div class="album">${items.map((item) => {
    const c = A.best(net.acct(), item.id), n = A.owned(net.acct(), item.id).length;
    return card({ item, kind, cls: 'card--album', locked: !c, name: c ? item.name + (n > 1 ? ' x' + n : '') : '???', note: c ? rank(c) : 'Chưa sở hữu', footer: c ? buffs(item.id, c.star, false, c.lv) : '' });
  }).join('')}</div>`;

  DM.screen('suu-tap', {
    title: 'Bộ sưu tập',
    view: () => `
      ${header('Album mùa 1', `<div class="album-count">${new Set(net.acct().cards.map((c) => c.id)).size}/${DM.HEROES.length + DM.PETS.length}</div>`)}
      ${scroll(`<div class="stack stack--album">
        <div class="muted">Pet chưa sở hữu chỉ hiện bóng. Có rồi mới biết là con gì.</div>
        <h2>Anh hùng</h2>
        ${album(DM.HEROES, 'hero')}
        <h2 class="album-pets">Pet</h2>
        <div class="muted">12 con giáp</div>${album(DM.PETS.filter((p) => p.kind === 'giap'), 'pet')}
        <div class="muted">Pet đặc biệt</div>${album(DM.PETS.filter((p) => p.kind === 'db'), 'pet')}
        <div class="muted">Pet mùa đầu</div>${album(DM.PETS.filter((p) => p.kind === 'co'), 'pet')}
      </div>`)}
      ${nav('suu-tap')}`
  });
})();
