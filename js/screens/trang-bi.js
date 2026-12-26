// Trang bị: anh hùng mặc đồ thật ở giữa, 7 ô đang mặc, kho đồ. Bấm một lần để xem, bấm hai lần để mặc hoặc tháo. Nâng sao cần món trùng, tinh thể đúng màu và xu.
(() => {
  const { net, account: A, gear: G } = DM, { header, balance, back, scroll, gem, stars, statText, sheet, row, note, run, num, short, gearArt, gearAbout, farmLines, want } = DM.ui;
  const tier = (it) => 'tier-' + G.info(it.g).tier.toLowerCase();

  const TWICE = 320; let last = '', at = 0, wait = 0; // hai lần bấm cùng một món trong 0,32 giây là bấm đúp
  const twice = (key) => { const t = performance.now(), yes = last === key && t - at < TWICE; last = yes ? '' : key; at = t; return yes; };
  const swap = (ctx, it) => { const on = A.isWorn(net.acct(), it.u), name = G.info(it.g).name; return run(ctx, 'acct', on ? { do: 'unwear', slot: G.info(it.g).slot } : { do: 'wear', u: it.u }, (r) => ({ u: 0, ...(r.error ? {} : { note: `${on ? 'Đã tháo' : 'Đã mặc'} ${name}` }) })); };

  function detail(s) {
    const a = net.acct(), it = a.gear.find((g) => g.u === s.u);
    if (!it) return '';
    const x = G.info(it.g), on = A.isWorn(a, it.u), max = it.s >= G.MAX_STAR, c = !max && G.colorFor(it.s), cost = G.UP_XU[it.s], need = G.NEED[it.s], more = G.COPIES[it.s], have = A.spare(a, it).length, able = !max && have >= more && a.cr[c.id] >= need, open = s.star || able; // chưa đủ đồ nâng sao thì chỉ mời mặc, muốn xem mới mở ra
    const line = (name, art, got, n) => `<div class="row need${got < n ? ' is-short' : ''}"><span>${art} ${name}</span><b>${num(got)}/${num(n)} ${got < n ? '✗' : '✓'}</b></div>`;
    return sheet(x.name, `
      <div class="try__piece ${tier(it)}">${gearArt(it.g)}</div><div style="text-align: center">${stars(it.s)} <span class="tier-text ${tier(it)}">${DM.tierName(x.tier)}</span></div>
      ${gearAbout(it)}
      ${max ? '<div class="muted">Đã tối đa 5 sao.</div>' : !open ? `<button class="kits" data-act="star"><b>⭐ Muốn nâng sao?</b><span></span><em>Xem cần gì</em></button>` : `
        <b>Lên ${it.s + 1} sao cần:</b>
        ${line(`${x.name} khác`, `<span class="need__art">${gearArt(it.g)}</span>`, have, more)}${line(`Tinh thể ${c.name}`, gem(c.id, 18), a.cr[c.id], need)}${line('Xu', '💰', a.xu, cost)}
        <button class="btn-gold" data-act="up"${s.busy ? ' disabled' : ''}>${have < more ? `Tìm thêm ${x.name}` : a.cr[c.id] < need ? `Tìm tinh thể ${c.name}` : `Nâng lên ${it.s + 1} sao`}</button>
        <div class="muted">Món đem ghép sẽ mất, món ít sao nhất được dùng trước. Đồ đang mặc không bị dùng.</div>`}
      ${open && it.s < 2 ? '<div class="muted">Trang bị từ 2 sao mới bán được ở Chợ.</div>' : ''}`, on ? 'Tháo ra' : 'Mặc vào', { busy: s.busy });
  }

  DM.screen('trang-bi', {
    title: 'Trang bị',
    state: () => ({ u: Number(new URLSearchParams(location.hash.split('?')[1] || '').get('u')) || 0, flat: false, slot: '', note: '', bad: false, n: 0, busy: false }),
    leave: () => clearTimeout(wait),
    enter: (ctx) => { if (!DM.m3.stage(document.querySelector('.dress__live'), { size: 0.86, at: 1.22, dog: false })) ctx.set({ flat: true }); },
    actions: {
      open(ctx, u) {
        clearTimeout(wait); const it = net.acct().gear.find((g) => g.u === Number(u));
        if (twice('g' + u)) return it && !ctx.state.busy && swap(ctx, it);
        wait = setTimeout(() => ctx.set({ u: Number(u), note: '' }), TWICE); // đợi xem có phải bấm đúp không rồi mới mở bảng
      },
      star: (ctx) => ctx.set({ star: true }),
      close: (ctx) => ctx.set({ u: 0, star: false }),
      slot(ctx, slot) {
        const a = net.acct(), it = a.gear.find((g) => g.u === a.wear[slot]);
        if (twice('s' + slot) && it && !ctx.state.busy) { ctx.set({ slot: '' }); return swap(ctx, it); }
        ctx.set((s) => ({ slot: s.slot === slot ? '' : slot }));
      },
      up(ctx) {
        const a = net.acct(), it = a.gear.find((g) => g.u === ctx.state.u), c = G.colorFor(it.s), have = A.spare(a, it).length;
        if (have < G.COPIES[it.s]) { want(ctx, it.g, G.COPIES[it.s] - have); return ctx.set({ u: 0 }); }
        if (a.cr[c.id] < G.NEED[it.s]) { want(ctx, 'cr-' + c.id, G.NEED[it.s] - a.cr[c.id]); return ctx.set({ u: 0 }); }
        if (short(ctx, 'xu', G.UP_XU[it.s])) return ctx.set({ u: 0 });
        return run(ctx, 'acct', { do: 'gearup', u: ctx.state.u }, (r) => (r.error ? { u: 0 } : { note: 'Nâng sao thành công' }));
      },
      ok: (ctx) => swap(ctx, net.acct().gear.find((g) => g.u === ctx.state.u))
    },
    view(s) {
      const a = net.acct(), sum = G.total(A.worn(a)), list = a.gear.filter((g) => !s.slot || G.info(g.g).slot === s.slot).sort((x, y) => A.isWorn(a, y.u) - A.isWorn(a, x.u) || y.s - x.s);
      return `
        ${header('Trang bị', `<div class="tower-tools">${balance()}${back()}</div>`)}
        ${scroll(`<div class="stack">
          <div class="note-slot">${note(s)}</div>
          <div class="dress">${[G.SLOTS.slice(0, 4), null, G.SLOTS.slice(4)].map((part) => (part ? `<div class="dress__side">${part.map((x) => { const it = a.gear.find((g) => g.u === a.wear[x.id]); return `<button class="slot ${it ? tier(it) : 'is-empty'}" data-act="slot" data-arg="${x.id}"${it ? ` data-tip="g:${it.u}"` : ''} aria-pressed="${s.slot === x.id}">${it ? gearArt(it.g) : `<span class="emo">${x.icon}</span>`}${x.name}${it ? `<br>${stars(it.s)}` : ''}</button>`; }).join('')}</div>` : `<div class="dress__mid stage tier-${A.info(net.team().hero).tier}"><div class="dress__live" data-key="g3" data-own="1"></div>${s.flat ? `<img src="${A.info(net.team().hero).src}" alt="">` : ''}</div>`)).join('')}</div>
          <div class="panel fee"><b>Đang cộng:</b> ${statText({ hp: sum.hp + sum.hpP, atk: sum.atk + sum.atkP, def: sum.def, aspd: sum.aspd, crit: sum.crit }) || 'chưa mặc gì'}${farmLines(sum.farm)}</div>
          <a class="btn-blue" href="#/doi-hinh">🧙 Đội hình và pet</a>
          <h2 class="team__title">Tinh thể nâng sao</h2>
          <div class="panel gems">${G.CRYSTALS.map((c, i) => `<div data-tip="i:cr-${c.id}">${gem(c.id, 24)}<b>${a.cr[c.id]}</b>${c.name}<br><span class="muted">${i}→${i + 1}★</span></div>`).join('')}</div>
          <h2 class="team__title">Kho đồ (${a.gear.length}/${A.MAX_GEAR})</h2>
          <div class="muted">Chạm vào món đồ để mặc, tháo hoặc nâng sao.</div>
          ${list.length ? `<div class="bag">${list.map((g) => `<button class="slot ${tier(g)}" data-act="open" data-arg="${g.u}" data-tip="g:${g.u}">${A.isWorn(a, g.u) ? '<em>Mặc</em>' : ''}${gearArt(g.g)}${G.info(g.g).name}<br>${stars(g.s)}</button>`).join('')}</div>` : '<div class="panel board__empty">Chưa có món nào ở đây. Mua ở Cửa hàng hoặc nhặt trong Tháp Mây.<a class="btn-gold" href="#/cua-hang?muc=do">Xem quần áo</a></div>'}
        </div>`, 'scroll--full')}
        ${s.u ? detail(s) : ''}`;
    }
  });
})();
