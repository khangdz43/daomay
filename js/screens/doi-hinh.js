// Đội hình: chi tiết anh hùng, chăm pet (cho ăn, lên cấp, nâng sao), lối vào Trang bị.
(() => {
  const { sound, net, account: A, pvp: P } = DM, B = DM.battle;
  const { header, balance, buffs, rank, num, scroll, statRow, back, note, run } = DM.ui;

  const pick = (item, active) => {
    const a = net.acct(), c = active === item.id ? A.card(a, a[A.kindOf(item.id)]) : A.best(a, item.id), many = A.owned(a, item.id).length;
    return `
      <button class="pick-card tier-${item.tier.toLowerCase()}${c ? '' : ' is-locked'}" data-act="equip" data-arg="${item.id}" aria-pressed="${active === item.id}"${c ? '' : ' disabled'}>
        <img src="${item.src}" alt=""><span>${item.name}${many > 1 ? ' x' + many : ''}</span>${c ? rank(c) : '<small>Chưa có</small>'}</button>`;
  };

  function petPanel(c, s) {
    const a = net.acct(), k = A.petCost(c.lv), star = A.STAR_COST[c.star - 1], max = c.lv >= P.PET_MAX, busy = s.busy ? ' disabled' : '';
    return `
      <div class="panel pet-box">
        <div class="boon__name">${A.info(c.id).name} ${rank(c)}</div>${buffs(c.id, c.star, false, c.lv)}
        <div class="row"><span>Năng lượng ${c.en}/100, thân mật ${c.bond}</span><span>Lương thực ${A.foods(a)}, trứng ${a.egg}</span></div>
        <div class="meter${c.en < 30 ? ' is-low' : c.en < 60 ? ' is-mid' : ''}"><div style="width: ${c.en}%"></div></div>
        ${c.en < A.FIGHT_EN ? '<div class="warn">Pet đói nên không giúp khi đánh. Cho ăn là đánh tiếp được ngay.</div>' : ''}
        <div class="pet-box__btns">
          <button class="btn-blue" data-act="feed" data-arg="food"${busy}>Cho ăn<small>1 lương thực, +25</small></button>
          <button class="btn-blue" data-act="feed" data-arg="egg"${busy}>Cho ăn trứng<small>1 trứng, +60</small></button>
          <button class="btn-gold" data-act="level"${max || s.busy ? ' disabled' : ''}>${max ? 'Đã tối đa cấp' : `Lên cấp ${c.lv + 1}`}<small>${max ? '' : `${k.hub} H, ${k.food} lương thực${k.egg ? `, ${k.egg} trứng` : ''}`}</small></button>
          <button class="btn-gold" data-act="star"${!star || a.hub < star || s.busy ? ' disabled' : ''}>${star ? `Nâng ${c.star + 1} sao` : 'Đã tối đa sao'}<small>${star ? num(star) + ' H' : ''}</small></button>
        </div>
        ${c.lock ? '<div class="muted">Pet khóa theo tài khoản, không bán được.</div>' : c.lv < A.SELL_LV ? `<div class="muted">Pet từ cấp ${A.SELL_LV} mới bán được ở Chợ.</div>` : ''}
      </div>`;
  }

  DM.screen('doi-hinh', {
    title: 'Đội hình',
    state: () => ({ note: '', bad: false, n: 0, busy: false }),
    actions: {
      async equip(ctx, id) {
        const a = net.acct(), c = A.best(a, id);
        if (!c || A.card(a, a[A.kindOf(id)]).id === id) return;
        sound.play('boon');
        const r = await net.op({ do: 'equip', u: c.u });
        ctx.set({ note: r.error || '', bad: !!r.error });
      },
      feed: (ctx, what) => run(ctx, 'acct', { do: 'petfeed', u: net.acct().pet, what }),
      level: (ctx) => run(ctx, 'acct', { do: 'petup', u: net.acct().pet }, (r) => (r.error ? {} : { note: 'Pet đã lên cấp' })),
      star: (ctx) => run(ctx, 'acct', { do: 'star', u: net.acct().pet }, (r) => (r.error ? {} : { note: 'Pet đã lên sao' }))
    },
    view(s) {
      const a = net.acct(), hc = A.card(a, a.hero), pc = A.card(a, a.pet), hero = A.info(hc.id), pet = A.info(pc.id), kit = B.KITS[hero.id], st = A.statsOf(a), by = DM.HEROES.find((h) => h.beats === hero.id);
      return `
        ${header('Đội hình', `<div class="tower-tools">${balance()}${back()}</div>`)}
        ${scroll(`<div class="stack">
          ${note(s)}
          <div class="panel team tier-${hero.tier}">
            <div class="team__stage stage arena-stage"><div class="rays"></div><div class="aura"></div><img class="team__hero is-alive" data-key="${hero.id}" src="${hero.src}" alt="${hero.name}"><img class="team__pet is-bouncy" data-key="${pet.id}-${pc.star}" src="${pet.src}" alt="${pet.name}"></div>
            <div class="team__info">
              <div class="kid__name">Hệ ${hero.el} ${rank(hc)}, lực chiến ${num(P.power(st))}</div>
              <div class="exp exp--wide"><div style="width: ${hc.lv >= P.MAX_LEVEL ? 100 : (hc.exp / A.need(hc.lv)) * 100}%"></div></div>
              <div class="muted">${hc.lv >= P.MAX_LEVEL ? 'Đã tối đa cấp 100' : `${num(hc.exp)}/${num(A.need(hc.lv))} EXP, đang ra trận`}</div>
              <div class="pvp-stats">${statRow(st)}</div>
              <div>⚔️ Sức đánh <b>${num(st.atk)}</b>. Khắc <b class="gold">${DM.byId(DM.HEROES, hero.beats).el}</b>, bị <b class="warn">${by.el}</b> khắc.</div>
              <div><b class="gold">Tháp, ${kit.ult}:</b> ${kit.ultText}. ${kit.trait}</div>
              <div><b class="gold">P2P:</b> ${P.ULT[hero.id].text}</div>
            </div>
          </div>
          <a class="btn-blue" href="#/trang-bi">🗡️ Trang bị (${A.worn(a).length}/6)</a>
          ${petPanel(pc, s)}
          <h2 class="team__title">Anh hùng</h2>
          <div class="pick-row">${DM.HEROES.map((h) => pick(h, hero.id)).join('')}</div>
          <h2 class="team__title">Pet đang có</h2>
          <div class="pick-row">${DM.PETS.filter((p) => A.best(a, p.id)).map((p) => pick(p, pet.id)).join('')}</div>
        </div>`, 'scroll--full')}`;
    }
  });
})();
