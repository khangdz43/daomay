// Đội hình: chi tiết anh hùng, chăm pet (cho ăn, lên cấp, nâng sao), lối vào Trang bị.
(() => {
  const { sound, net, account: A, pvp: P } = DM, B = DM.battle;
  const { header, balance, rank, num, scroll, statRow, back, note, run, short, tierClass, farmLines, cardAbout } = DM.ui;

  // Mỗi thẻ là một nút: anh hùng thì cho ra trận, pet thì chọn để xem và nâng cấp.
  const pick = (c, on, act) => { const x = A.info(A.keyOf(c)); return `<button class="pick-card ${tierClass(x.tier)}" data-act="${act}" data-arg="${c.u}" data-tip="c:${c.u}" aria-pressed="${on}"><img src="${x.src}" alt=""><span>${x.name}</span>${rank(c)}</button>`; };
  const none = (h) => `<a class="pick-card tier-${h.tier} is-locked" href="#/cua-hang?muc=tuong"><img src="${h.src}" alt=""><span>${h.name}</span><small>Chưa có</small></a>`;

  // Pet đang xem: pet được chọn, không thì pet đang đi cùng.
  const target = (s) => { const a = net.acct(), c = A.card(a, s.u); return c && A.kindOf(c.id) === 'pet' ? c : A.card(a, a.pet); };

  function petPanel(c, s) {
    const a = net.acct(), k = A.petCost(c.lv), star = A.STAR_COST[c.star - 1], max = c.lv >= P.PET_MAX, busy = s.busy ? ' disabled' : '';
    return `
      <div class="panel pet-box">
        <div class="boon__name">${A.info(c.id).name} <span class="tier-text ${tierClass(A.tierOf(c))}">${DM.tierName(A.tierOf(c))}</span> ${rank(c)}</div>${c.u === a.pet ? '' : `<button class="btn-gold" data-act="take"${busy}>Cho ${A.info(c.id).name} đi cùng</button>`}
        <button class="kits" data-act="stats" aria-expanded="${!!s.stats}"><b>${A.info(c.id).name} giúp được gì?</b><span></span><em>${s.stats ? 'Thu gọn' : 'Xem'}</em></button>${s.stats ? cardAbout(A.keyOf(c), c.star, c.lv) : ''}
        <div class="row"><span>Năng lượng ${c.en}/100, thân mật ${c.bond}</span><span>Lương thực ${A.foods(a)}, trứng ${a.egg}</span></div>
        <div class="meter${c.en < 30 ? ' is-low' : c.en < 60 ? ' is-mid' : ''}"><div style="width: ${c.en}%"></div></div>
        ${c.en < A.FIGHT_EN ? '<div class="warn">Pet đói nên không giúp khi đánh. Cho ăn là đánh tiếp được ngay.</div>' : ''}
        <div class="pet-box__btns">
          <button class="btn-blue" data-act="feed" data-arg="food"${busy}>Cho ăn<small>1 lương thực, +25</small></button>
          <button class="btn-blue" data-act="feed" data-arg="egg"${busy}>Cho ăn trứng<small>1 trứng, +60</small></button>
          <button class="btn-gold" data-act="level"${max || s.busy ? ' disabled' : ''}>${max ? 'Đã tối đa cấp' : `Lên cấp ${c.lv + 1}`}<small>${max ? '' : `${k.xu} xu, ${k.food} lương thực${k.egg ? `, ${k.egg} trứng` : ''}`}</small></button>
          <button class="btn-gold" data-act="star"${!star || s.busy ? ' disabled' : ''}>${star ? `Nâng ${c.star + 1} sao` : 'Đã tối đa sao'}<small>${star ? num(star) + ' xu' : ''}</small></button>
          ${Object.entries(DM.FISH).filter(([id]) => a.fish[id]).map(([id, f]) => `<button class="btn-blue" data-act="feed" data-arg="${id}"${busy}>${f.icon} ${f.name}<small>còn ${a.fish[id]}, +${f.en}</small></button>`).join('')}
        </div>
        ${c.lock ? '<div class="muted">Pet khóa theo tài khoản, không bán được.</div>' : c.lv < A.SELL_LV ? `<div class="muted">Pet từ cấp ${A.SELL_LV} mới bán được ở Chợ.</div>` : ''}
      </div>`;
  }

  DM.screen('doi-hinh', {
    title: 'Đội hình',
    state: () => ({ u: Number(new URLSearchParams(location.hash.split('?')[1] || '').get('u')) || 0, note: '', bad: false, n: 0, busy: false, flat: false }),
    enter: (ctx) => { if (!DM.m3.stage(document.querySelector('.team__live'), { size: 0.98, at: 1.24 })) ctx.set({ flat: true }); const c = A.card(net.acct(), ctx.state.u); if (c && A.kindOf(c.id) === 'pet') { const el = document.querySelector('.pet-box'); if (el) el.scrollIntoView({ block: 'start' }); } },
    actions: {
      see: (ctx, u) => ctx.set({ u: Number(u), note: '' }),
      take: (ctx) => run(ctx, 'acct', { do: 'equip', u: target(ctx.state).u }, (r) => (r.error ? {} : { note: 'Pet đã đi cùng bạn' })),
      async equip(ctx, u) {
        const a = net.acct(), c = A.card(a, Number(u));
        if (!c || a.hero === c.u) return;
        sound.play('boon');
        const r = await net.op({ do: 'equip', u: c.u });
        ctx.set({ note: r.error || '', bad: !!r.error });
      },
      stats: (ctx) => ctx.set((s) => ({ stats: !s.stats })),
      kits: (ctx) => ctx.set((s) => ({ kits: !s.kits })),
      feed: (ctx, what) => run(ctx, 'acct', { do: 'petfeed', u: target(ctx.state).u, what }),
      level: (ctx) => run(ctx, 'acct', { do: 'petup', u: target(ctx.state).u }, (r) => (r.error ? {} : { note: 'Pet đã lên cấp' })),
      star: (ctx) => { const c = target(ctx.state); return short(ctx, 'xu', A.STAR_COST[c.star - 1]) ? null : run(ctx, 'acct', { do: 'star', u: c.u }, (r) => (r.error ? {} : { note: 'Pet đã lên sao' })); }
    },
    view(s) {
      const a = net.acct(), hc = A.card(a, a.hero), pc = A.card(a, a.pet), hero = A.info(hc.id), pet = A.info(pc.id), kit = B.KITS[hero.id], st = A.statsOf(a), by = DM.HEROES.find((h) => h.beats === hero.id);
      return `
        ${header('Đội hình', `<div class="tower-tools">${balance()}${back()}</div>`)}
        ${scroll(`<div class="stack">
          <div class="panel team tier-${hero.tier}">
            <div class="team__stage stage arena-stage"><div class="rays"></div><div class="aura"></div><div class="team__live" data-key="g3" data-own="1"></div>${s.flat ? `<img class="team__hero is-alive" data-key="${hero.id}" src="${hero.src}" alt="${hero.name}"><img class="team__pet is-bouncy" data-key="${pet.id}-${pc.star}" src="${pet.src}" alt="${pet.name}">` : ''}</div>
            <div class="team__info">
              <div class="kid__name">Hệ ${hero.el} ${rank(hc)}, lực chiến ${num(P.power(st))}</div>
              <div class="exp exp--wide"><div style="width: ${hc.lv >= P.MAX_LEVEL ? 100 : (hc.exp / A.need(hc.lv)) * 100}%"></div></div>
              <div class="muted">${hc.lv >= P.MAX_LEVEL ? 'Đã tối đa cấp 100' : `${num(hc.exp)}/${num(A.need(hc.lv))} EXP, đang ra trận`}</div>
              <div class="pvp-stats">${statRow(st)}</div>
              <div>⚔️ Sức đánh <b>${num(st.atk)}</b>. Khắc <b class="gold">${DM.byId(DM.HEROES, hero.beats).el}</b>, bị <b class="warn">${by.el}</b> khắc.</div>
              <div><b class="gold">Nét riêng trong tháp:</b> ${kit.trait}</div>
            </div>
          </div>
          <div class="panel kit-panel">${DM.ui.kitBox(hero.id, s.kits, `Tháp: ${kit.ultText}. P2P: ${P.ULT[hero.id].text}`)}</div>
          ${note(s)}
          <a class="btn-blue" href="#/trang-bi">👕 Trang bị (${A.worn(a).length}/${DM.gear.SLOTS.length})</a>
          ${petPanel(target(s), s)}
          <div class="panel fee"><b>Đang giúp nông trại</b> (pet đi cùng, đồ đang mặc)${farmLines(A.farm(a)) || '<div class="muted">Chưa có gì. 12 con giáp và quần áo theo hệ đều giúp nông trại.</div>'}</div>
          <h2 class="team__title">Anh hùng</h2>
          <div class="pick-row">${DM.HEROES.map((h) => { const c = A.best(a, h.id); return c ? pick(c, c.u === a.hero, 'equip') : none(h); }).join('')}</div>
          <h2 class="team__title">Pet đang có</h2>
          <div class="pick-row">${a.cards.filter((c) => A.kindOf(c.id) === 'pet').sort((x, y) => (y.u === a.pet) - (x.u === a.pet) || DM.pvp.tierK(y.id, y.r) - DM.pvp.tierK(x.id, x.r) || y.star - x.star).map((c) => pick(c, c.u === target(s).u, 'see')).join('')}</div>
        </div>`, 'scroll--full')}`;
    }
  });
})();
