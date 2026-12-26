// Đấu P2P: sảnh, tìm trận, đánh, kết quả. Luật ở pvp.js, đường truyền ở net.js, hình ở arena.js.
(() => {
  const { sound, net, pvp: P } = DM;
  const { header, tierClass, esc, num, statRow, rank } = DM.ui;

  let link = null, scene = null, frame = 0, last = 0, clock = 0, onKey, late = 0;

  function drop() { if (link) link.stop(); link = null; scene = null; clearInterval(clock); clearTimeout(late); }

  function onMsg(ctx, m) {
    if (m.k === 'match') {
      clearInterval(clock);
      sound.mood('duel'); sound.play('phase');
      ctx.set({ ui: 'fight', ch: 0, cd: 0, danger: false, sk: P.OPEN, auto: !!DM.save.data.autoP });
      if (DM.save.data.autoP && link) link.act('auto:1');
      scene = DM.arena(document.getElementById('arena'), m.f, m.side);
      ctx.side = m.side;
    }
    if (m.k === 's' && scene) {
      const my = m.f[ctx.side], foe = m.f[1 - ctx.side], s = ctx.state;
      scene.set(m);
      for (const e of m.ev) {
        scene.on(e);
        const mine = e.by === ctx.side;
        if (e.k === 'hit') sound.play(e.blocked ? 'good' : e.src === 'ult' ? 'boom' : e.to === ctx.side ? (e.crit ? 'hurt' : 'auto') : e.crit ? 'crit' : 'auto');
        if (e.k === 'cast') sound.play(mine ? 'ult' : 'windupD');
        if (e.k === 'guard' && mine) sound.play('windupG');
        if (e.k === 'heal') sound.play('heal');
        if (e.k === 'skill' && mine) sound.play('boon');
        if (e.k === 'hit' && e.src === 'ult' && e.to === ctx.side && navigator.vibrate) navigator.vibrate(50);
      }
      const cd = Math.ceil(my.cd), danger = !!foe.c, sk = (my.sk || s.sk).map((x) => Math.ceil(x * 4) / 4);
      if (my.ch >= 100 && s.ch < 100) sound.play('ready');
      if (s.ch !== my.ch || s.cd !== cd || s.danger !== danger || sk.some((x, i) => x !== s.sk[i])) ctx.set({ ch: my.ch, cd, danger, sk });
    }
    if (m.k === 'end') {
      link = null;
      if (scene) scene.end(m.win);
      sound.mood('dau-truong'); sound.play(m.win ? 'win' : 'lose');
      const before = P.tier(m.me.rating - m.delta), after = P.tier(m.me.rating);
      ctx.set({ ui: 'over', me: m.me, result: { win: m.win, delta: m.delta, exp: m.exp, up: m.up, tier: before !== after ? (m.delta > 0 ? 'Lên hạng ' : 'Xuống hạng ') + after.name : '' } });
      late = setTimeout(() => ctx.set({ ui: 'end' }), 1300);
    }
    if (m.k === 'lost') { drop(); sound.mood('dau-truong'); ctx.set({ ui: 'lobby', note: m.text }); net.login().then((me) => ctx.set({ me })); }
  }

  const actions = {
    find(ctx) {
      if (link) return;
      clearTimeout(late);
      scene = null;
      ctx.set({ ui: 'search', wait: 0, note: '' });
      const run = link = net.fight((m) => { if (link === run || m.k === 'end') onMsg(ctx, m); });
      clearInterval(clock);
      clock = setInterval(() => ctx.set((s) => ({ wait: s.wait + 1 })), 1000);
    },
    cancel: (ctx) => { drop(); ctx.set({ ui: 'lobby' }); },
    lobby: (ctx) => { drop(); ctx.set({ ui: 'lobby' }); },
    guard: (ctx) => { if (link && ctx.state.ui === 'fight') link.act('guard'); },
    ult: (ctx) => { if (link && ctx.state.ui === 'fight') link.act('ult'); },
    skill: (ctx, n) => { if (link && ctx.state.ui === 'fight' && !ctx.state.sk[n]) link.act('s' + n); },
    auto(ctx) { const on = !ctx.state.auto; DM.save.data.autoP = on; DM.save.store(); ctx.set({ auto: on }); if (link) link.act('auto:' + (on ? 1 : 0)); },
    kits: (ctx) => ctx.set((s) => ({ kits: !s.kits })),
    mute: (ctx) => { sound.toggle(); ctx.set({}); }
  };

  const mute = () => `<button class="icon-btn" data-act="mute" aria-label="${sound.muted() ? 'Bật âm thanh' : 'Tắt âm thanh'}">${sound.muted() ? '🔇' : '🔊'}</button>`;

  function lobby(s) {
    const d = net.team(), hero = DM.byId(DM.HEROES, d.hero), pet = DM.byId(DM.PETS, d.pet), st = DM.account.statsOf(net.acct()), ult = P.ULT[d.hero], me = s.me;
    const tier = me && P.tier(me.rating), next = me && P.nextTier(me.rating), pct = next ? ((me.rating - tier.at) / (next.at - tier.at)) * 100 : 100;
    return `
      ${header('Đấu P2P', `<div class="tower-tools">${mute()}<a class="btn-teal" href="#/dao">Về đảo</a></div>`)}
      <div class="stack arena-lobby">
        <div class="panel rank-card">
          ${me ? `<span class="rank-card__icon">${tier.icon}</span>
          <div class="goal__info"><div class="rank-card__name">${tier.name} <small>${num(me.rating)} điểm</small></div>
            <div class="goal__bar"><div style="width: ${pct}%"></div></div>
            <div class="goal__note">${esc(me.name)}, thắng ${me.win}, thua ${me.loss}${next ? `, còn ${next.at - me.rating} điểm lên ${next.name}` : ''}</div></div>` : '<div class="muted">Đang vào đấu trường…</div>'}
        </div>
        <div class="panel team ${tierClass(hero.tier)}">
          <div class="team__stage stage arena-stage"><div class="rays"></div><div class="aura"></div><img class="team__hero is-alive" src="${DM.m3.face(d.hero, d.look).src}" alt="${hero.name}"><img class="team__pet is-bouncy" src="${pet.src}" alt="${pet.name}"></div>
          <div class="team__info">
            <div class="kid__name">${hero.name} ${rank({ lv: d.level })} và ${pet.name} ${rank({ star: d.star })}</div>
            <div class="gold">Lực chiến ${num(P.power(st))}</div>
            <div class="pvp-stats">${statRow(st)}</div>
            <div>Khắc hệ ${DM.byId(DM.HEROES, hero.beats).el}, bị hệ ${DM.HEROES.find((h) => h.beats === hero.id).el} khắc (6% sát thương)</div>
            ${d.x.tired ? '<div class="warn">Pet đang đói nên không giúp được. <a href="#/doi-hinh">Cho ăn</a></div>' : ''}
          </div>
        </div>
        <div class="panel kit-panel">${DM.ui.kitBox(d.hero, s.kits, ult.text)}</div>
        ${s.note ? `<div class="panel arena-note">${esc(s.note)}</div>` : ''}
        <button class="btn-gold" data-act="find"${me ? '' : ' disabled'}>Tìm trận</button>
        <div class="arena-links"><a class="btn-blue" href="#/doi-hinh">Đổi đội hình</a><a class="btn-blue" href="#/bxh">🏆 Xếp hạng</a></div>
        <div class="muted">${net.online() === false ? 'Chưa nối được máy chủ, trận này không tính lên bảng xếp hạng.' : 'Dùng 5 kỹ năng, bấm Đỡ khi địch gồng chiêu. Bật Tự đánh thì game bấm giúp, nhưng tự tay chơi giỏi vẫn thắng nhiều hơn.'}</div>
      </div>`;
  }

  const search = (s) => `
    <div class="searching"><div class="radar"><img src="${DM.m3.face(net.team().hero, net.team().look).src}" alt=""></div>
      <h2>Đang tìm đối thủ</h2><div class="muted">Hạng ${P.tier(s.me.rating).name}, khoảng ${num(s.me.rating)} điểm</div>
      <div class="searching__n">${s.wait} giây</div>
      <button class="btn-blue" data-act="cancel">Hủy tìm trận</button></div>`;

  const fight = (s) => `
    ${DM.ui.skillBar(net.team().hero, s.sk, s.ch)}
    <div class="fight2">
      <button class="act act--guard${s.danger && !s.cd ? ' is-alert' : ''}${s.cd ? ' is-cooling' : ''}" data-press="guard"><span>🛡️</span>${s.cd ? s.cd + ' giây' : 'Đỡ'}</button>
      ${DM.ui.autoBtn(s.auto)}
    </div>`;

  const over = ({ result: r, me }) => `
    <div class="panel rest rise" data-key="end">
      <h2>${r.win ? 'Chiến thắng!' : 'Thua trận'}</h2>
      ${r.tier ? `<div class="news">🎉 ${r.tier}</div>` : ''}${r.up ? `<div class="news">🎉 Lên cấp ${net.team().level}!</div>` : ''}
      <div class="stats stats--3"><div><b>${r.delta > 0 ? '+' : ''}${r.delta}</b>Điểm hạng</div><div><b>${num(me.rating)}</b>${P.tier(me.rating).name}</div><div><b>+${r.exp}</b>EXP</div></div>
      <button class="btn-gold" data-act="find">Đấu tiếp</button>
      <button class="btn-blue" data-act="lobby">Về sảnh</button>
    </div>`;

  DM.screen('dau-truong', {
    title: 'Đấu P2P',
    state: () => ({ ui: 'lobby', me: null, wait: 0, note: '', ch: 0, cd: 0, danger: false, result: null, sk: P.OPEN, auto: !!DM.save.data.autoP, kits: false }),
    enter(ctx) {
      last = performance.now();
      const loop = (n) => { const dt = Math.min(0.05, Math.max(0, (n - last) / 1000)); last = n; frame = requestAnimationFrame(loop); if (scene) scene.draw(dt); }; // hẹn khung sau trước khi vẽ, một khung lỗi không làm trận đứng hình
      frame = requestAnimationFrame(loop);
      onKey = (e) => {
        const act = { ArrowLeft: 'guard', a: 'guard', ' ': 'ult', ArrowUp: 'ult', w: 'ult', 5: 'ult', q: 'auto' }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
        if (/^[1-4]$/.test(e.key) && ctx.state.ui === 'fight') { e.preventDefault(); if (!e.repeat) actions.skill(ctx, Number(e.key) - 1); return; }
        if (!act || e.repeat || ctx.state.ui !== 'fight') return;
        e.preventDefault();
        actions[act](ctx);
      };
      addEventListener('keydown', onKey);
      net.login().then((me) => ctx.set({ me }));
    },
    leave() { cancelAnimationFrame(frame); removeEventListener('keydown', onKey); drop(); },
    actions,
    view: (s) => (s.ui === 'lobby' ? `<div data-key="lobby">${lobby(s)}</div>` : s.ui === 'search' ? `<div data-key="search">${search(s)}</div>`
      : `<canvas id="arena" class="battle" data-key="arena" width="780" height="1688"></canvas>${s.ui === 'fight' ? fight(s) : s.ui === 'end' ? over(s) : ''}`)
  });
})();
