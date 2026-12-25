// Trang bị: 6 ô đang mặc, kho đồ, nâng sao bằng 20 tinh thể đúng màu.
(() => {
  const { net, account: A, gear: G } = DM, { header, balance, back, scroll, gem, stars, statText, sheet, row, note, run, num } = DM.ui;
  const tier = (it) => 'tier-' + G.info(it.g).tier.toLowerCase();

  function detail(s) {
    const a = net.acct(), it = a.gear.find((g) => g.u === s.u);
    if (!it) return '';
    const x = G.info(it.g), set = G.setOf(x.set), on = A.isWorn(a, it.u), max = it.s >= G.MAX_STAR, c = !max && G.colorFor(it.s), cost = G.UP_HUB[it.s], low = !max && (a.cr[c.id] < G.NEED || a.hub < cost);
    return sheet(`${x.icon} ${x.name}`, `
      <div style="text-align: center">${stars(it.s)} <span class="muted">${x.tier}</span></div>
      ${row('Chỉ số hiện tại', statText(G.stats(it)))}
      ${set.text ? `<div class="muted">Bộ ${set.name}. ${set.text}</div>` : ''}
      ${max ? '<div class="muted">Đã tối đa 5 sao.</div>' : `
        ${row(`Lên ${it.s + 1} sao`, `<span class="gold">${statText(G.stats(it, it.s + 1))}</span>`)}
        ${row(`Cần ${G.NEED} tinh thể ${c.name}`, `${gem(c.id, 16)} đang có ${a.cr[c.id]}`)}
        ${row('Cần Hub', `${cost} H, đang có ${num(a.hub)}`)}
        <button class="btn-gold" data-act="up"${low || s.busy ? ' disabled' : ''}>${low ? 'Chưa đủ nguyên liệu' : `Nâng lên ${it.s + 1} sao`}</button>`}
      ${it.s < 2 ? '<div class="muted">Trang bị từ 2 sao mới bán được ở Chợ.</div>' : ''}`, on ? 'Tháo ra' : 'Mặc vào', { busy: s.busy });
  }

  DM.screen('trang-bi', {
    title: 'Trang bị',
    state: () => ({ u: 0, slot: '', note: '', bad: false, n: 0, busy: false }),
    actions: {
      open: (ctx, u) => ctx.set({ u: Number(u), note: '' }),
      close: (ctx) => ctx.set({ u: 0 }),
      slot: (ctx, slot) => ctx.set((s) => ({ slot: s.slot === slot ? '' : slot })),
      up: (ctx) => run(ctx, 'acct', { do: 'gearup', u: ctx.state.u }, (r) => (r.error ? { u: 0 } : { note: 'Nâng sao thành công' })),
      ok(ctx) { const a = net.acct(), it = a.gear.find((g) => g.u === ctx.state.u); run(ctx, 'acct', A.isWorn(a, it.u) ? { do: 'unwear', slot: G.info(it.g).slot } : { do: 'wear', u: it.u }, () => ({ u: 0 })); }
    },
    view(s) {
      const a = net.acct(), sum = G.total(A.worn(a)), list = a.gear.filter((g) => !s.slot || G.info(g.g).slot === s.slot).sort((x, y) => A.isWorn(a, y.u) - A.isWorn(a, x.u) || y.s - x.s);
      return `
        ${header('Trang bị', `<div class="tower-tools">${balance()}${back('doi-hinh', 'Đội hình')}</div>`)}
        ${scroll(`<div class="stack">
          ${note(s)}
          <div class="slots">${G.SLOTS.map((x) => { const it = a.gear.find((g) => g.u === a.wear[x.id]); return `<button class="slot ${it ? tier(it) : 'is-empty'}" data-act="slot" data-arg="${x.id}" aria-pressed="${s.slot === x.id}"><span class="emo">${x.icon}</span>${x.name}${it ? `<br>${stars(it.s)}` : ''}</button>`; }).join('')}</div>
          <div class="panel fee"><b>Đang cộng:</b> ${statText({ hp: Math.round(sum.hp), atk: +sum.atk.toFixed(1), def: +sum.def.toFixed(1), aspd: +sum.aspd.toFixed(3), crit: +sum.crit.toFixed(1) }) || 'chưa mặc gì'}${sum.atkP ? `, +${sum.atkP}% sức đánh` : ''}${sum.hpP ? `, +${sum.hpP}% máu` : ''}${sum.egg ? `, ${sum.egg}% trứng nhân đôi` : ''}${sum.time ? `, cây nhanh hơn ${sum.time}%` : ''}</div>
          <div class="panel gems">${G.CRYSTALS.map((c, i) => `<div>${gem(c.id, 24)}<b>${a.cr[c.id]}</b>${c.name}<br><span class="muted">${i}→${i + 1}★</span></div>`).join('')}</div>
          <h2 class="team__title">Kho đồ (${a.gear.length}/${A.MAX_GEAR})</h2>
          ${list.length ? `<div class="bag">${list.map((g) => `<button class="slot ${tier(g)}" data-act="open" data-arg="${g.u}">${A.isWorn(a, g.u) ? '<em>Mặc</em>' : ''}<span class="emo">${G.info(g.g).icon}</span>${G.info(g.g).name}<br>${stars(g.s)}</button>`).join('')}</div>` : '<div class="panel board__empty">Chưa có món nào. Leo Tháp Mây để nhặt trang bị.<a class="btn-gold" href="#/leo-thap">Leo tháp</a></div>'}
        </div>`, 'scroll--full')}
        ${s.u ? detail(s) : ''}`;
    }
  });
})();
