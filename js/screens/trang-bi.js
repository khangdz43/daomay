// Tủ đồ: anh hùng mặc đồ thật ở giữa, 7 ô đang mặc, kho đồ, nâng sao bằng 20 tinh thể đúng màu.
(() => {
  const { net, account: A, gear: G } = DM, { header, balance, back, scroll, gem, stars, statText, sheet, row, note, run, num, short, gearArt, gearAbout, farmLines } = DM.ui;
  const tier = (it) => 'tier-' + G.info(it.g).tier.toLowerCase();

  function detail(s) {
    const a = net.acct(), it = a.gear.find((g) => g.u === s.u);
    if (!it) return '';
    const x = G.info(it.g), on = A.isWorn(a, it.u), max = it.s >= G.MAX_STAR, c = !max && G.colorFor(it.s), cost = G.UP_XU[it.s], low = !max && a.cr[c.id] < G.NEED;
    return sheet(x.name, `
      <div class="try__piece ${tier(it)}">${gearArt(it.g)}</div><div style="text-align: center">${stars(it.s)} <span class="tier-text ${tier(it)}">${DM.tierName(x.tier)}</span></div>
      ${gearAbout(it)}
      ${max ? '<div class="muted">Đã tối đa 5 sao.</div>' : `
        ${row(`Lên ${it.s + 1} sao cần ${G.NEED} tinh thể ${c.name}`, `${gem(c.id, 16)} đang có ${a.cr[c.id]}`)}
        ${row('Cần xu', `${cost} xu, đang có ${num(a.xu)}`)}
        ${low ? `<div class="warn">Còn thiếu ${G.NEED - a.cr[c.id]} tinh thể ${c.name}.</div>${DM.can('cho-p2p') ? `<a class="btn-gold" href="#/cho-p2p?kind=cr&item=cr-${c.id}">Vào Chợ P2P mua tinh thể ${c.name}</a>` : '<a class="btn-gold" href="#/leo-thap">Leo tháp nhặt thêm tinh thể</a>'}` : `<button class="btn-gold" data-act="up"${s.busy ? ' disabled' : ''}>Nâng lên ${it.s + 1} sao</button>`}`}
      ${it.s < 2 ? '<div class="muted">Trang bị từ 2 sao mới bán được ở Chợ.</div>' : ''}`, on ? 'Tháo ra' : 'Mặc vào', { busy: s.busy });
  }

  DM.screen('trang-bi', {
    title: 'Trang bị',
    state: () => ({ u: Number(new URLSearchParams(location.hash.split('?')[1] || '').get('u')) || 0, flat: false, slot: '', note: '', bad: false, n: 0, busy: false }),
    enter: (ctx) => { if (!DM.m3.stage(document.querySelector('.dress__live'), { size: 0.86, at: 1.22, dog: false })) ctx.set({ flat: true }); },
    actions: {
      open: (ctx, u) => ctx.set({ u: Number(u), note: '' }),
      close: (ctx) => ctx.set({ u: 0 }),
      slot: (ctx, slot) => ctx.set((s) => ({ slot: s.slot === slot ? '' : slot })),
      up: (ctx) => { const it = net.acct().gear.find((g) => g.u === ctx.state.u); if (short(ctx, 'xu', G.UP_XU[it.s])) return ctx.set({ u: 0 }); return run(ctx, 'acct', { do: 'gearup', u: ctx.state.u }, (r) => (r.error ? { u: 0 } : { note: 'Nâng sao thành công' })); },
      ok(ctx) { const a = net.acct(), it = a.gear.find((g) => g.u === ctx.state.u); run(ctx, 'acct', A.isWorn(a, it.u) ? { do: 'unwear', slot: G.info(it.g).slot } : { do: 'wear', u: it.u }, () => ({ u: 0 })); }
    },
    view(s) {
      const a = net.acct(), sum = G.total(A.worn(a)), list = a.gear.filter((g) => !s.slot || G.info(g.g).slot === s.slot).sort((x, y) => A.isWorn(a, y.u) - A.isWorn(a, x.u) || y.s - x.s);
      return `
        ${header('Tủ đồ', `<div class="tower-tools">${balance()}${back('doi-hinh', 'Đội hình')}</div>`)}
        ${scroll(`<div class="stack">
          ${note(s)}
          <div class="dress">${[G.SLOTS.slice(0, 4), null, G.SLOTS.slice(4)].map((part) => (part ? `<div class="dress__side">${part.map((x) => { const it = a.gear.find((g) => g.u === a.wear[x.id]); return `<button class="slot ${it ? tier(it) : 'is-empty'}" data-act="slot" data-arg="${x.id}"${it ? ` data-tip="g:${it.u}"` : ''} aria-pressed="${s.slot === x.id}">${it ? gearArt(it.g) : `<span class="emo">${x.icon}</span>`}${x.name}${it ? `<br>${stars(it.s)}` : ''}</button>`; }).join('')}</div>` : `<div class="dress__mid stage tier-${A.info(net.team().hero).tier}"><div class="dress__live" data-key="g3" data-own="1"></div>${s.flat ? `<img src="${A.info(net.team().hero).src}" alt="">` : ''}</div>`)).join('')}</div>
          <div class="panel fee"><b>Đang cộng:</b> ${statText({ hp: Math.round(sum.hp), atk: +sum.atk.toFixed(1), def: +sum.def.toFixed(1), aspd: +sum.aspd.toFixed(3), crit: +sum.crit.toFixed(1) }) || 'chưa mặc gì'}${sum.atkP ? `, +${sum.atkP}% sức đánh` : ''}${sum.hpP ? `, +${sum.hpP}% máu` : ''}${farmLines(sum.farm)}</div>
          <h2 class="team__title">Tinh thể nâng sao</h2>
          <div class="panel gems">${G.CRYSTALS.map((c, i) => `<div data-tip="i:cr-${c.id}">${gem(c.id, 24)}<b>${a.cr[c.id]}</b>${c.name}<br><span class="muted">${i}→${i + 1}★</span></div>`).join('')}</div>
          <h2 class="team__title">Kho đồ (${a.gear.length}/${A.MAX_GEAR})</h2>
          ${list.length ? `<div class="bag">${list.map((g) => `<button class="slot ${tier(g)}" data-act="open" data-arg="${g.u}" data-tip="g:${g.u}">${A.isWorn(a, g.u) ? '<em>Mặc</em>' : ''}${gearArt(g.g)}${G.info(g.g).name}<br>${stars(g.s)}</button>`).join('')}</div>` : '<div class="panel board__empty">Chưa có món nào ở đây. Mua ở Cửa hàng hoặc nhặt trong Tháp Mây.<a class="btn-gold" href="#/cua-hang?muc=do">Xem quần áo</a></div>'}
        </div>`, 'scroll--full')}
        ${s.u ? detail(s) : ''}`;
    }
  });
})();
