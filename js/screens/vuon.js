// Vườn: trồng cây, nuôi gà, nhặt trứng. Giờ giấc lấy từ máy chủ; #/vuon?ghé thăm đi qua màn ban-be.
(() => {
  const { net } = DM, { header, balance, back, scroll, note, run, sheet, left, row, nav } = DM.ui;
  let tick = 0, skew = 0;
  const take = (r) => { if (r.farm) skew = r.farm.now - Date.now(); return r.farm ? { farm: r.farm } : {}; };
  const now = () => Date.now() + skew;
  const act = (ctx, body, more) => run(ctx, 'farm', body, (r) => ({ ...take(r), ...more }));
  const load = async (ctx) => { const r = await net.send('farm', { do: 'view' }); ctx.set({ ...take(r), off: !r.farm, note: r.farm ? ctx.state.note : r.error || '', bad: !r.farm || ctx.state.bad }); };

  // Dùng chung cho vườn của mình và vườn bạn bè.
  DM.plotView = (x, i, t, own) => {
    if (!x) return own ? `<button class="plot" data-act="open" data-arg="${i}">Đất trống<span class="emo">🕳️</span>Trồng</button>` : '<div class="plot">Đất trống</div>';
    const c = DM.CROPS[x.c], k = Math.min(1, Math.max(0, (t - x.at) / (x.done - x.at))), ready = t >= x.done, body = `${c.name}<span class="emo" style="--grow: ${ready ? 1 : (0.55 + k * 0.4).toFixed(2)}">${ready ? c.icon : '🌱'}</span>${ready ? 'Đã chín' : left(x.done - t)}`;
    return own ? `<button class="plot${ready ? ' is-ready' : ''}" data-act="harvest" data-arg="${i}"${ready ? '' : ' disabled'}>${body}</button>` : `<div class="plot">${body}</div>`;
  };

  function hen(h, s) {
    const mood = h.warn >= 2 ? ' is-low' : h.warn ? ' is-mid' : '';
    return `<div class="panel hen${h.warn ? ' is-warn' : ''}"><b class="emo">🐔</b><div class="hen__info">
      <div class="meter${mood}" role="progressbar" aria-label="Độ no" aria-valuenow="${h.full}"><div style="width: ${h.full}%"></div></div>
      ${h.warn >= 3 ? '<span class="warn">Sắp chết đói! ' : h.warn ? '<span class="warn">Gà đói. ' : '<span>'}Còn ${left(h.left)}</span>
      <div class="muted">${h.eggs ? `🥚 ${h.eggs} trứng chờ nhặt` : h.next ? `Đẻ sau ${left(h.next - now())}` : 'Cho ăn để gà bắt đầu đẻ'}</div></div>
      <button class="buy" data-act="feed" data-arg="${h.u}"${s.busy || (h.full > 90 && h.next) ? ' disabled' : ''}>Cho ăn</button></div>`;
  }

  function plant(s) {
    const a = net.acct(), f = s.farm;
    return sheet('Trồng cây gì?', Object.entries(f.crops).map(([id, c]) => `
      <div class="panel line"><b class="emo">${DM.CROPS[id].icon}</b><div class="line__text"><b>${DM.CROPS[id].name}</b><span class="muted">${left(c.time)}, thu 1 tới 3 (${c.yield.join('/')}%)</span><span class="muted">Hạt ${c.seed} xu, đang có ${a.seed[id]}</span></div>
      <button class="buy" data-act="plant" data-arg="${id}"${s.busy || (!a.seed[id] && a.xu < c.seed) ? ' disabled' : ''}>${a.seed[id] ? 'Trồng' : `Mua, trồng`}</button></div>`).join('') + '<div class="muted">Cả ba loại đều làm thức ăn cho gà và pet, hoặc bán ở Chợ.</div>', '');
  }

  DM.screen('vuon', {
    title: 'Vườn',
    state: () => ({ farm: null, plot: -1, seed: false, busy: false, note: '', bad: false, n: 0, off: false }),
    enter(ctx) { load(ctx); tick = setInterval(() => { if (!ctx.state.busy) load(ctx); }, 20000); },
    leave() { clearInterval(tick); },
    actions: {
      open: (ctx, i) => ctx.set({ plot: Number(i) }),
      close: (ctx) => ctx.set({ plot: -1 }),
      async plant(ctx, c) {
        const i = ctx.state.plot;
        if (!net.acct().seed[c] && !(await act(ctx, { do: 'seed', c, n: 1 }))) return;
        act(ctx, { do: 'plant', i, c }, { plot: -1 });
      },
      harvest: (ctx, i) => act(ctx, { do: 'harvest', i: Number(i) }),
      plotUp: (ctx) => act(ctx, { do: 'openPlot' }),
      hen: (ctx) => act(ctx, { do: 'hen' }),
      feed: (ctx, u) => act(ctx, { do: 'feed', u: Number(u) }),
      eggs: (ctx) => act(ctx, { do: 'eggs' }),
      coop: (ctx) => act(ctx, { do: 'openCoop' })
    },
    view(s) {
      const a = net.acct(), f = s.farm, t = now(), eggs = f ? f.hens.reduce((n, h) => n + h.eggs, 0) : 0;
      return `
        ${header('Vườn', `<div class="tower-tools">${balance()}${back()}</div>`)}
        ${scroll(`<div class="stack">
          ${note(s)}
          ${!f ? `<div class="panel board__empty">${s.off ? 'Vườn cần nối máy chủ.' : 'Đang ra vườn…'}</div>` : `
          <div class="panel pantry">${Object.entries(DM.CROPS).map(([id, c]) => `<div><b>${c.icon} ${a.food[id]}</b>${c.name}</div>`).join('')}<div><b>🥚 ${a.egg}</b>Trứng</div></div>
          <div class="plots">${f.plots.map((x, i) => DM.plotView(x, i, t, true)).join('')}${f.cost.plot ? `<button class="plot is-buy" data-act="plotUp"${s.busy || a.xu < f.cost.plot ? ' disabled' : ''}>Mở ô<span class="emo">➕</span>${f.cost.plot} xu</button>` : ''}</div>
          <h2 class="team__title">Chuồng gà (${f.hens.length}/${f.coops})</h2>
          <div class="muted">Mỗi lần ăn cần đủ 🍅 🥔 🌽. Nhịn đói 24 giờ gà sẽ chết; lúc máy chủ nghỉ thì không tính.</div>
          <div class="duo"><button class="btn-gold" data-act="eggs"${eggs && !s.busy ? '' : ' disabled'}>Nhặt ${eggs} trứng</button><button class="btn-blue" data-act="hen"${s.busy || f.hens.length >= f.coops || a.xu < f.cost.hen ? ' disabled' : ''}>Mua gà, ${f.cost.hen} xu</button></div>
          ${f.hens.map((h) => hen(h, s)).join('')}
          ${f.cost.coop ? `<div class="panel fee">${row('Mở thêm ô chuồng', `${f.cost.coop} xu`)}${row('Tổng trứng đã thu', `${f.eggs}/${f.cost.coopEggs}`)}<button class="btn-blue" style="width: 100%; margin-top: 8px" data-act="coop"${s.busy || f.eggs < f.cost.coopEggs || a.xu < f.cost.coop ? ' disabled' : ''}>Mở ô chuồng</button></div>` : ''}`}
        </div>`)}
        ${nav('vuon')}
        ${f && s.plot >= 0 ? plant(s) : ''}`;
    }
  });
})();
