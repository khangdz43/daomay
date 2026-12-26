// Nông trại 3D (cảnh vẽ ở js/nong-trai-3d.js): đi tới đâu hiện việc làm được ở đó. Trồng cây, nuôi gà, nhặt trứng, thả cá. Giờ giấc lấy từ máy chủ; #/vuon?ghé thăm đi qua màn ban-be.
(() => {
  const { net } = DM, { header, balance, back, scroll, note, run, sheet, left, row, nav, num, farmLines } = DM.ui;
  let tick = 0, skew = 0, scene = null;
  const take = (r) => { if (r.farm) { skew = r.farm.now - Date.now(); if (scene) scene.set(r.farm); } return r.farm ? { farm: r.farm } : {}; };
  const now = () => Date.now() + skew;
  const act = (ctx, body, more) => run(ctx, 'farm', body, (r) => ({ ...take(r), ...more }));
  const load = async (ctx) => { const r = await net.send('farm', { do: 'view' }); ctx.set({ ...take(r), off: !r.farm, note: r.farm ? ctx.state.note : r.error || '', bad: !r.farm || ctx.state.bad }); };

  function hen(h, s) {
    const mood = h.warn >= 2 ? ' is-low' : h.warn ? ' is-mid' : '';
    return `<div class="panel hen${h.warn ? ' is-warn' : ''}"><b class="emo">🐔</b><div class="hen__info">
      <div class="meter${mood}" role="progressbar" aria-label="Máu của gà" aria-valuenow="${h.full}"><div style="width: ${h.full}%"></div></div>
      <b>HP ${h.full}/100</b> · 
      ${h.warn >= 3 ? '<span class="warn">Sắp chết đói! ' : h.warn ? '<span class="warn">Gà đói. ' : '<span>'}chết sau ${left(h.left)}</span>
      <div class="muted">${h.eggs ? `🥚 ${h.eggs} trứng chờ nhặt` : h.next ? `Đẻ sau ${left(h.next - now())}` : 'Cho ăn để gà bắt đầu đẻ'}</div></div>
      <button class="buy" data-act="feed" data-arg="${h.u}"${s.busy || (h.full > 90 && h.next) ? ' disabled' : ''}>Cho ăn</button></div>`;
  }

  // Việc làm được ở chỗ đang đứng: [data-act, tham số, chữ, nổi bật, khóa].
  function jobs(s) {
    const f = s.farm, [k, id] = s.near.split('-'), t = now(), out = [], lock = { chuong: 'ga', mang: 'ga', ao: 'ao', nha: 'nha' }[k];
    if (lock && !DM.can(lock)) return [['jrLock', lock, `🔒 ${DM.jr.FEATURES[lock].replace(/^\S+ /, '')}`]];
    if (k === 'dat') {
      const i = Number(id), x = f.plots[i], ripe = f.plots.filter((q) => q && t >= q.done).length;
      if (i >= f.plots.length) return f.cost.plot ? [['plotUp', '', `➕ Mở ô đất, ${num(f.cost.plot)} xu`, true]] : [];
      if (!x) out.push(['open', i, '🌱 Trồng cây', true]); else if (t >= x.done) out.push(['harvest', i, `${DM.CROPS[x.c].icon} Thu hoạch`, true]);
      if (ripe > 1) out.push(['harvestAll', '', `🧺 Thu hết ${ripe} ô`, !!x && t >= x.done]);
      if (!x && s.last && net.acct().seed[s.last]) out.push(['quick', i, `${DM.CROPS[s.last].icon} Trồng tiếp`]);
    } else if (k === 'ga') out.push(['feed', id, '🌽 Cho con này ăn', true]);
    else if (k === 'mang') { const h = [...f.hens].sort((x, y) => x.full - y.full)[0]; if (h) out.push(['feed', h.u, '🌽 Cho gà đói nhất ăn', true, h.full > 90 && h.next]); }
    else if (k === 'chuong') { const n = f.hens.reduce((q, h) => q + h.eggs, 0); if (n) out.push(['eggs', '', `🥚 Nhặt ${n} trứng`, true]); if (f.hens.length < f.coops) out.push(['hen', '', `🐔 Mua gà, ${f.cost.hen} xu`]); if (f.cost.coop && f.eggs >= f.cost.coopEggs) out.push(['coop', '', `➕ Mở ô chuồng, ${num(f.cost.coop)} xu`]); if (!out.length) out.push(['list', '', '🐔 Xem đàn gà']); }
    else if (k === 'ao') { const n = f.pond.fish.filter((x) => t >= x.done).length; if (n) out.push(['fishing', '', `🎣 Vớt ${n} con`, true]); out.push(['pond', '', '🐟 Thả, chăm cá', !n]); }
    else if (k === 'nha') out.push(['house', '', '🏠 Nâng cấp nhà', true]);
    return out;
  }
  const task = () => { const x = DM.jr.step(net.acct()); return x && x.go === 'vuon' && !DM.jr.ready(net.acct()) ? x : null; }; // việc Hành trình đang làm ở nông trại
  const bar = (s) => `<div class="farm-do">${s.farm && s.near ? jobs(s).map(([a, arg, label, main, off]) => `<button class="${main ? 'btn-gold' : 'btn-blue'}" data-act="${a}" data-arg="${arg}"${off || s.busy ? ' disabled' : ''}>${label}</button>`).join('') : s.farm && task() ? `<span>🎯 ${task().hint}</span>` : s.farm && s.tip ? '<span>Đi lại gần luống đất, gà, chuồng, ao hay nhà để làm việc</span>' : ''}</div>`;

  function house(s) {
    const h = s.farm.house, line = (k) => `<div class="row"><span>${DM.FARM[k].icon} ${DM.FARM[k].name}</span><span>${h.now[k]}%${h.cost ? ` <span class="gold">→ ${h.next[k]}%</span>` : ''}</span></div>`;
    return sheet(`🏠 Nhà cấp ${h.lv}/${h.max}`, `${Object.keys(h.now).map(line).join('')}${h.cost ? row('Giá nâng cấp', `${num(h.cost)} xu, đang có ${num(net.acct().xu)}`, 'checkout__total') : '<div class="muted">Nhà đã tối đa cấp.</div>'}<div class="muted">Lợi ích của nhà cộng thêm vào pet đi cùng và đồ đang mặc.</div>`, h.cost ? `Nâng lên cấp ${h.lv + 1}` : '', { busy: s.busy, act: 'houseUp', no: 'closeHouse' });
  }

  function plant(s) {
    const a = net.acct(), f = s.farm;
    return sheet('Trồng cây gì?', Object.entries(f.crops).map(([id, c]) => `
      <div class="panel line"><b class="emo">${DM.CROPS[id].icon}</b><div class="line__text"><b>${DM.CROPS[id].name}</b><span class="muted">${left(c.time)}, thu 1 tới 3 (${c.yield.join('/')}%)</span><span class="muted">Hạt ${c.seed} xu, đang có ${a.seed[id]}</span></div>
      <button class="buy" data-act="plant" data-arg="${id}"${s.busy ? ' disabled' : ''}>${a.seed[id] ? 'Trồng' : `Mua, trồng`}</button></div>`).join('') + '<div class="muted">Cả ba loại đều làm thức ăn cho gà và pet, hoặc bán ở Chợ.</div>', '');
  }

  // Ao cá: đang nuôi con gì, thả thêm giống nào, cho ăn, nới ao.
  function pond(s) {
    const f = s.farm, q = f.pond, t = now(), room = q.size - q.fish.length, wait = q.fish.filter((x) => t < x.done).sort((x, y) => x.done - y.done), hungry = wait.filter((x) => !x.fed).length;
    return sheet(`🐟 Ao cá ${q.fish.length}/${q.size}`, `
      ${note(s)}
      <div class="chips">${q.fish.map((x) => `<span class="fish${t >= x.done ? ' is-ripe' : ''}">${DM.FISH[x.k].icon} ${t >= x.done ? 'Vớt được' : left(x.done - t)}</span>`).join('') || '<span class="muted">Ao đang trống.</span>'}</div>
      ${Object.entries(f.fry).map(([k, c]) => `<div class="panel line"><b class="emo">${DM.FISH[k].icon}</b><div class="line__text"><b>${DM.FISH[k].name}</b><span class="muted">${left(c.time)}, pet ăn +${DM.FISH[k].en}</span><span class="muted">Giống ${c.seed} xu, trong kho ${net.acct().fish[k]}</span></div>
        <button class="buy" data-act="stock" data-arg="${k}-1"${s.busy || room < 1 ? ' disabled' : ''}>Thả 1</button>${room > 1 ? `<button class="buy" data-act="stock" data-arg="${k}-${room}"${s.busy ? ' disabled' : ''}>Thả ${room}</button>` : ''}</div>`).join('')}
      <div class="duo"><button class="btn-blue" data-act="fishFeed"${s.busy || !hungry ? ' disabled' : ''}>Cho cá ăn (${hungry})</button><button class="btn-gold" data-act="fishing"${s.busy || wait.length === q.fish.length ? ' disabled' : ''}>🎣 Vớt ${q.fish.length - wait.length} con</button></div>
      ${q.cost ? `<button class="btn-blue" data-act="openPond"${s.busy ? ' disabled' : ''}>Nới ao thêm ${q.add} chỗ, ${num(q.cost)} xu</button>` : ''}
      <div class="muted">Mỗi con cá ăn 1 lương thực, một lần, lớn nhanh hơn 30%. Cá lớn thì cho pet ăn hoặc bán ở Chợ.</div>`, '', { no: 'closePond' });
  }

  DM.screen('vuon', {
    title: 'Nông trại',
    state: () => ({ farm: null, near: '', last: '', tip: true, home: false, plot: -1, pond: false, busy: false, note: '', bad: false, n: 0, off: false }),
    enter(ctx) { scene = DM.farm3d(document.querySelector('[data-key="g3"]'), { onNear: (near) => ctx.set((s) => ({ near, tip: s.tip && !near })), onUse: () => { const j = jobs(ctx.state)[0]; if (j && !j[4]) (ctx.def.actions[j[0]] || DM.ui.acts[j[0]])(ctx, j[1]); } }); DM.ui.stick(document.querySelector('.stick'), () => scene && scene.stick); load(ctx); let n = 0; tick = setInterval(() => { if (ctx.state.busy) return; if (++n % (task() ? 2 : 8) === 0) load(ctx); else ctx.set({}); }, 2500); },
    leave() { clearInterval(tick); scene = null; },
    actions: {
      open: (ctx, i) => ctx.set({ plot: Number(i) }),
      close: (ctx) => ctx.set({ plot: -1 }),
      pond: (ctx) => ctx.set({ pond: true, note: '' }),
      closePond: (ctx) => ctx.set({ pond: false, note: '' }),
      stock: (ctx, x) => { const [k, n] = x.split('-'); act(ctx, { do: 'stock', k, n: Number(n) }); },
      fishFeed: (ctx) => act(ctx, { do: 'fishFeed' }),
      fishing: (ctx) => act(ctx, { do: 'fishing' }),
      openPond: (ctx) => act(ctx, { do: 'openPond' }),
      async plant(ctx, c) {
        const i = ctx.state.plot;
        if (!net.acct().seed[c] && !(await act(ctx, { do: 'seed', c, n: 1 }))) return;
        act(ctx, { do: 'plant', i, c }, { plot: -1, last: c });
      },
      harvest: (ctx, i) => act(ctx, { do: 'harvest', i: Number(i) }),
      harvestAll: (ctx) => act(ctx, { do: 'harvestAll' }),
      quick: (ctx, i) => act(ctx, { do: 'plant', i: Number(i), c: ctx.state.last }),
      house: (ctx) => ctx.set({ home: true, note: '' }), closeHouse: (ctx) => ctx.set({ home: false }),
      houseUp: (ctx) => act(ctx, { do: 'house' }, { home: false }),
      list: () => { const el = document.querySelector('.hens'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
      plotGo: () => scene && scene.goPlot && scene.goPlot(), // chạm vào biển từ xa: người chơi tự đi tới
      plotUp: (ctx) => act(ctx, { do: 'openPlot' }),
      hen: (ctx) => act(ctx, { do: 'hen' }),
      feed: (ctx, u) => act(ctx, { do: 'feed', u: Number(u) }),
      eggs: (ctx) => act(ctx, { do: 'eggs' }),
      coop: (ctx) => act(ctx, { do: 'openCoop' })
    },
    view(s) {
      const a = net.acct(), f = s.farm, eggs = f ? f.hens.reduce((n, h) => n + h.eggs, 0) : 0;
      return `
        ${header('Nông trại', `<div class="tower-tools">${balance()}${back('dao', 'Đảo')}</div>`)}
        ${scroll(`<div class="farm-stage"><div class="g3-host g3-host--farm" data-key="g3" data-own="1"></div><div class="stick stick--farm" data-key="stick" data-own="1" aria-label="Cần điều khiển"><i></i></div>${bar(s)}</div><div class="stack stack--farm">
          ${note(s)}
          ${!f ? `<div class="panel board__empty">${s.off ? 'Nông trại cần nối máy chủ.' : 'Đang ra vườn…'}</div>` : `
          <div class="panel pantry">${Object.entries(DM.CROPS).map(([id, c]) => `<div><b>${c.icon} ${a.food[id]}</b>${c.name}</div>`).join('')}<div><b>🥚 ${a.egg}</b>Trứng</div>${Object.entries(DM.FISH).map(([id, c]) => `<div><b>${c.icon} ${a.fish[id]}</b>${c.name}</div>`).join('')}</div>
          <div class="panel fee"><b>Đang giúp nông trại</b>${farmLines(f.bonus) || '<div class="muted">Chưa có gì. Mang theo một con giáp, mặc quần áo theo hệ hoặc nâng nhà.</div>'}</div>
          ${DM.can('ga') ? `<h2 class="team__title hens">Chuồng gà (${f.hens.length}/${f.coops})</h2>
          <div class="muted">Mỗi lần ăn cần đủ 🍅 🥔 🌽. Thanh HP tụt dần, 24 giờ liền không ăn là gà chết (lâu hơn nếu có lợi ích chịu đói). Lúc máy chủ nghỉ thì không tính.</div>
          <div class="muted">Nhặt trứng, mua gà: đi tới chuồng.${eggs ? ` Đang có ${eggs} trứng chờ nhặt.` : ''}</div>
          ${f.hens.map((h) => hen(h, s)).join('')}
          ${f.cost.coop ? `<div class="panel fee">${row('Mở thêm ô chuồng', `${num(f.cost.coop)} xu`)}${row('Tổng trứng đã thu', `${f.eggs}/${f.cost.coopEggs}`)}<button class="btn-blue" style="width: 100%; margin-top: 8px" data-act="coop"${s.busy || f.eggs < f.cost.coopEggs ? ' disabled' : ''}>Mở ô chuồng</button></div>` : ''}` : ''}`}
        </div>`)}
        ${nav('vuon')}
        ${f && s.plot >= 0 ? plant(s) : f && s.pond ? pond(s) : f && s.home ? house(s) : ''}`;
    }
  });
})();
