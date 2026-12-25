// Màn Tháp Mây: nối luật chơi (battle.js), cảnh vẽ (scene.js), âm thanh và các bảng chọn.
(() => {
  const B = DM.battle, { save, sound } = DM;
  const DT = 1 / 120;

  // Trận đang chơi. Không để trong state vì nó đổi 60 lần mỗi giây.
  let b = null, scene = null, sceneCanvas = null, frame = 0, last = 0, stop = 0, held = [], later = 0, paid = true, onKey, onHide, pass = null, view = null;

  const PATHS = {
    fight: { icon: '⚔️', name: 'Đánh tiếp', text: 'Địch thường, 1 cấp phước lành' },
    elite: { icon: '👹', name: 'Tinh anh', text: 'Địch mạnh hơn, phước lành +2 cấp, thêm 30 EXP' },
    spring: { icon: '💧', name: 'Suối nghỉ', text: 'Qua tầng, hồi 35% máu, không có phước lành' },
    chest: { icon: '🎁', name: 'Kho báu', text: 'Qua tầng, thêm 40 EXP, không có phước lành' },
    boss: { icon: '🐉', name: 'Gặp trùm', text: 'Hạ trùm để thêm 50 EXP' }
  };

  const fresh = () => ({ ui: 'intro', floor: 0, charge: 0, near: '', stun: false, offers: [], paths: [], boons: {}, result: null, loot: null, asc: Math.min(save.data.asc, save.data.ascMax), paused: false, fusion: '' });

  // Trả thưởng đúng một lần cho mỗi lượt, kể cả khi bỏ dở giữa chừng.
  function settle(win, quit = false) {
    if (paid || !b) return null;
    paid = true;
    const d = save.data, cleared = b.floor + (b.mode === 'fight' || b.mode === 'dead' ? 0 : 1), petExp = DM.byId(DM.PETS, b.pet).exp;
    const exp = Math.round(((quit ? cleared : b.floor + 1) * 40 + (win ? 300 : 0) + b.bonus) * (1 + petExp / 100) * (1 + 0.25 * b.asc));
    const record = cleared > d.best, ascWas = d.ascMax;
    d.best = Math.max(d.best, cleared);
    d.bestCombo = Math.max(d.bestCombo, b.bestCombo);
    save.questAdd('perfect', b.perfects);
    if (win) { d.wins++; if (b.asc === d.ascMax && d.ascMax < 5) d.ascMax++; }
    const up = save.addExp(exp);
    claim(pass, cleared, win); pass = null;
    return { win, floor: b.floor + 1, exp, combo: b.bestCombo, perfects: b.perfects, up, record, asc: d.ascMax > ascWas ? d.ascMax : 0 };
  }

  // Máy chủ tự quay đồ theo số tầng đã qua; trình duyệt chỉ báo số tầng.
  async function claim(open, cleared, win) {
    const o = open && (await open), ctx = view;
    if (!o || !o.note || !o.note.run) return;
    const r = await DM.net.send('tower', { do: 'end', run: o.note.run, cleared, win });
    if (ctx && r.note) ctx.set({ loot: r.note });
  }
  function lootPanel(l) {
    if (!l) return '';
    if (l.out) return '<div class="muted">Hôm nay đã hết lượt có đồ, vẫn nhận EXP bình thường.</div>';
    const { gem, thing } = DM.ui, bits = [`<span>💰 ${l.xu} xu</span>`, l.hub && `<span>+${l.hub} Hub tặng</span>`, ...Object.entries(l.cr).map(([k, n]) => `<span>${gem(k, 16)} x${n}</span>`), ...Object.entries(l.food).map(([k, n]) => `<span>${DM.CROPS[k].icon} x${n}</span>`), ...l.gear.map((g) => `<span class="tier-${thing(g.g).tier.toLowerCase()} loot__gear">${DM.gear.info(g.g).icon} ${thing(g.g).name} ${g.s}★</span>`)];
    return `<div class="loot" data-key="loot">${bits.filter(Boolean).join('')}</div>`;
  }

  const SOUNDS = { parry: (e) => sound.play(e.perfect ? 'perfect' : 'good', b.combo), hit: (e) => e.src !== 'burn' && sound.play(e.crit ? 'crit' : 'auto'), windup: (e) => sound.play(e.kind === 'g' ? 'windupG' : 'windupD') };

  function handle(ctx, e) {
    scene.on(e, b);
    if (SOUNDS[e.k]) SOUNDS[e.k](e); else sound.play(e.k === 'dead' ? 'lose' : e.k);
    if (navigator.vibrate) { if (e.k === 'hurt' && !e.chip) navigator.vibrate(40); if (e.k === 'parry' && e.perfect) navigator.vibrate(12); }
    if (e.k === 'parry') stop = Math.max(stop, e.perfect ? 0.07 : 0.025);
    if (e.k === 'break' || e.k === 'phase') stop = 0.14;
    if (e.k === 'parry' && save.data.tut < 4) { save.data.tut++; save.store(); }
    if (e.k === 'win') {
      save.questAdd('floor'); save.store();
      stop = 0.12; later = 0.95;
    }
    if (e.k === 'dead') later = 1.2;
    if (e.k === 'enter') sound.mood(b.foe.boss ? 'boss' : 'fight');
  }

  function afterFight(ctx) {
    if (b.mode === 'pick') return ctx.set({ ui: 'pick', offers: B.offers(b).map((x) => x.id), fusion: '' });
    const win = b.mode === 'clear';
    sound.mood('leo-thap');
    if (win) sound.play('win');
    ctx.set({ ui: 'end', result: settle(win) });
  }

  // Đỡ và né là phản xạ, nên vài lần đầu trận đấu chậm lại đúng lúc cần bấm.
  function pace() {
    const a = b.foe.atk;
    if (save.data.tut >= 4 || !a || a.grade) return 1;
    return a.wind - a.t <= B.perfectWindow(b) ? 0.12 : 1;
  }

  function loop(ctx, now) {
    frame = requestAnimationFrame((n) => loop(ctx, n));
    const canvas = document.getElementById('battle');
    if (!canvas) return;
    if (canvas !== sceneCanvas) { sceneCanvas = canvas; scene = DM.scene(canvas); }
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const s = ctx.state, live = b && s.ui === 'fight' && !s.paused;
    if (live && !scene.charging()) {
      if (held.length) { const q = held; held = []; q.forEach((e) => handle(ctx, e)); }
      if (later > 0) { later -= dt; if (later <= 0) { afterFight(ctx); } }
      else if (stop > 0) stop -= dt;
      else {
        for (let left = dt * pace(); left > 0 && b.mode === 'fight'; left -= DT) B.step(b, Math.min(DT, left));
        drain(ctx);
      }
      sync(ctx);
    }
    scene.draw(s.paused ? 0 : dt, b, s.paused);
  }

  // Sau sự kiện 'ult', phần còn lại đợi hoạt cảnh nổ rồi mới hiện.
  function drain(ctx) {
    const list = b.ev; b.ev = [];
    const i = list.findIndex((e) => e.k === 'ult');
    if (i < 0) return list.forEach((e) => handle(ctx, e));
    list.slice(0, i).forEach((e) => handle(ctx, e));
    scene.ult(b); sound.play('ult');
    held = [{ k: 'boom' }, ...list.slice(i + 1)];
  }

  function sync(ctx) {
    const s = ctx.state;
    if (s.ui !== 'fight') return;
    const a = b.foe.atk, near = a && !a.grade && a.wind - a.t <= B.windowOf(b, a.kind) ? a.kind : '';
    const charge = Math.floor(b.charge / 4) * 4, stun = b.foe.stun > 0;
    if (near !== s.near || charge !== s.charge || stun !== s.stun) ctx.set({ near, charge, stun });
  }

  const busy = (ctx) => !b || ctx.state.ui !== 'fight' || ctx.state.paused || later > 0 || !scene || scene.charging();

  const actions = {
    start(ctx) {
      const d = save.data, asc = ctx.state.asc;
      d.asc = asc; save.store();
      b = B.create({ ...DM.net.team(), asc });
      held = []; later = 0; stop = 0; paid = false; view = ctx;
      if (DM.net.online() === false) DM.account.tire(DM.net.acct());
      pass = DM.net.online() === false ? null : DM.net.send('tower', { do: 'start', asc });
      ctx.set({ ...fresh(), asc, ui: 'fight' });
    },
    guard: (ctx) => { if (!busy(ctx)) { B.press(b, 'g'); drain(ctx); } },
    dodge: (ctx) => { if (!busy(ctx)) { B.press(b, 'd'); drain(ctx); } },
    hitFoe: (ctx) => { if (!busy(ctx) && B.tapFoe(b)) drain(ctx); },
    ult(ctx) {
      if (busy(ctx) || !B.ult(b)) return;
      save.questAdd('ult');
      drain(ctx);
      sync(ctx);
    },
    take(ctx, id) {
      if (ctx.state.ui !== 'pick' || b.mode !== 'pick') return;
      const fusion = B.takeBoon(b, id), d = save.data;
      if (fusion && !d.fusions.includes(fusion.id)) { d.fusions.push(fusion.id); save.store(); }
      b.ev = [];
      sound.play(fusion ? 'fusion' : 'boon');
      ctx.set({ ui: 'path', paths: B.paths(b), boons: { ...b.boons }, fusion: fusion ? fusion.id : '' });
    },
    path(ctx, kind) {
      if (ctx.state.ui !== 'path' || !ctx.state.paths.includes(kind)) return;
      B.takePath(b, kind);
      if (b.mode === 'fight') { ctx.set({ ui: 'fight', floor: b.floor, near: '', stun: false, fusion: '' }); return; }
      save.questAdd('floor'); save.store();
      sound.play(kind === 'spring' ? 'heal' : 'boon');
      b.ev = [];
      ctx.set({ floor: b.floor, paths: B.paths(b), fusion: '' });
    },
    pause: (ctx) => { if (ctx.state.ui === 'fight') ctx.set((s) => ({ paused: !s.paused })); },
    asc: (ctx, dir) => ctx.set((s) => ({ asc: Math.max(0, Math.min(save.data.ascMax, s.asc + Number(dir))) })),
    mute: (ctx) => { sound.toggle(); ctx.set({}); }
  };

  const pips = (s) => `<div class="pips" aria-hidden="true">${B.FOES.map((f, i) => `<i class="${i < s.floor ? 'is-done' : i === s.floor ? 'is-now' : ''}${f.boss ? ' is-boss' : ''}"></i>`).join('')}</div>`;
  const dots = (lv, plus) => `<span class="dots">${[1, 2, 3].map((i) => `<i class="${i <= lv ? 'is-on' : i <= lv + plus ? 'is-new' : ''}"></i>`).join('')}</span>`;

  const boonTags = (s) => `<div class="boon-tags">${B.BOONS.filter((x) => s.boons[x.id]).map((x) => `<span title="${x.name}" style="border-color: ${x.color}">${x.icon}<b>${s.boons[x.id]}</b></span>`).join('')}</div>`;

  const fightPanel = (s) => `
    <button class="foe-tap${s.stun ? ' is-on' : ''}" data-key="tap" data-press="hitFoe" aria-label="Đánh dồn">${s.stun ? '<span>CHẠM LIÊN TỤC!</span>' : ''}</button>
    <div class="fight3" data-key="fight">
      <button class="act act--guard${s.near === 'g' ? ' is-alert' : ''}" data-press="guard"><span>🛡️</span>Đỡ</button>
      <button class="act act--ult${s.charge >= 100 ? ' is-ready' : ''}" data-press="ult" style="--charge: ${s.charge}%"><span>${s.charge >= 100 ? '🌟' : s.charge + '%'}</span>${s.charge >= 100 ? 'Tung chiêu!' : 'Tuyệt chiêu'}</button>
      <button class="act act--dodge${s.near === 'd' ? ' is-alert' : ''}" data-press="dodge"><span>💨</span>Né</button>
    </div>`;

  function boonCard(id, i) {
    const x = B.BOONS.find((q) => q.id === id), lv = b.boons[id] || 0, plus = id === 'heal' ? 0 : Math.min(B.MAX_BOON - lv, b.elite ? 2 : 1), f = B.fusionWith(b, id);
    return `
      <button class="panel boon2${f ? ' is-fusion' : ''}" data-act="take" data-arg="${id}" style="--boon: ${x.color}; --i: ${i}">
        <span class="boon2__icon">${x.icon}</span>
        <span class="boon2__text"><span class="boon__name">${x.name}</span><span class="boon__desc">${x.text(lv + plus)}</span>${f ? `<span class="boon__combo">✨ Ghép thành ${f.name}: ${f.text}</span>` : ''}</span>
        ${id === 'heal' ? '' : dots(lv, plus)}
      </button>`;
  }

  const pickPanel = (s) => `
    <div class="pick rise" data-key="pick-${s.floor}">
      <h2>Chọn 1 phước lành${b.elite ? ' <em>+2 cấp</em>' : ''}</h2>
      ${s.offers.map(boonCard).join('')}
    </div>`;

  function pathPanel(s) {
    const f = B.FUSIONS.find((x) => x.id === s.fusion);
    return `
      <div class="pick rise" data-key="path-${s.floor}">
        ${f ? `<div class="fusion"><b>✨ ${f.name}!</b>${f.text}</div>` : ''}
        <h2>Lên tầng ${s.floor + 2} bằng đường nào?</h2>
        <div class="paths">${s.paths.map((k) => `<button class="panel path path--${k}" data-act="path" data-arg="${k}"><span class="path__icon">${PATHS[k].icon}</span><span class="boon__name">${PATHS[k].name}</span><span class="boon__desc">${PATHS[k].text}</span></button>`).join('')}</div>
        <div class="muted path-hp">Máu ${Math.ceil(b.hp)}/${b.maxHp}</div>
      </div>`;
  }

  function introPanel(s) {
    const d = save.data, team = DM.net.team(), hero = DM.byId(DM.HEROES, team.hero), kit = B.KITS[team.hero], st = DM.account.statsOf(DM.net.acct());
    return `
      <div class="panel rest rise" data-key="intro">
        <h2>Leo Tháp Mây</h2>
        <div class="howto"><div><b class="is-guard">ĐỠ</b>khi vòng xanh khép</div><div><b class="is-dodge">NÉ</b>khi vòng cam khép</div></div>
        <div class="muted">Bấm sát lúc vòng khép để có đòn Hoàn hảo, phản công và làm địch mất thế.</div>
        <div class="pvp-stats">${DM.ui.statRow(st)}</div>
        <div class="kit"><b>${hero.name} cấp ${team.level}: ${kit.ult}</b>${kit.ultText}. ${kit.trait}.</div>
        ${d.ascMax ? `<div class="asc"><button data-act="asc" data-arg="-1" aria-label="Giảm độ khó">−</button><div><b>${s.asc ? 'Mây ' + s.asc : 'Bình thường'}</b><span class="muted">${s.asc ? `Địch mạnh hơn, EXP +${25 * s.asc}%` : 'Độ khó gốc'}</span></div><button data-act="asc" data-arg="1" aria-label="Tăng độ khó">+</button></div>` : ''}
        ${team.x.tired ? '<div class="warn">Pet đang đói nên sẽ đứng nhìn. <a href="#/doi-hinh">Cho ăn</a></div>' : ''}
        <button class="btn-gold" data-act="start">Vào tháp</button>
        <a class="btn-blue" href="#/doi-hinh">Đổi đội hình</a>
      </div>`;
  }

  function endPanel(s) {
    const r = s.result, stat = (n, label) => `<div><b>${n}</b>${label}</div>`;
    const news = [r.up && `Lên cấp ${DM.net.team().level}!`, r.record && `Kỷ lục mới: tầng ${save.data.best}`, r.asc && `Đã mở độ khó Mây ${r.asc}`].filter(Boolean);
    return `
      <div class="panel rest rise" data-key="end">
        <h2>${r.win ? 'Hạ được Cá Voi Bão!' : `Dừng ở tầng ${r.floor}`}</h2>
        ${news.map((n) => `<div class="news">🎉 ${n}</div>`).join('')}
        <div class="stats">${stat('+' + r.exp, 'EXP')}${stat('x' + r.combo, 'Combo')}${stat(r.perfects, 'Hoàn hảo')}</div>
        ${lootPanel(s.loot)}
        <div class="muted">${r.win ? 'Thử độ khó cao hơn hoặc đội hình khác nhé.' : 'Lên cấp giúp lượt sau khỏe hơn.'} Đã tìm ra ${save.data.fusions.length}/${B.FUSIONS.length} cách ghép.</div>
        <button class="btn-gold" data-act="start">Leo lại ngay</button>
        <a class="btn-blue" href="#/dao">Về đảo</a>
      </div>`;
  }

  const PANELS = { intro: introPanel, fight: fightPanel, pick: pickPanel, path: pathPanel, end: endPanel };

  DM.screen('leo-thap', {
    title: 'Tháp Mây',
    state: fresh,
    enter(ctx) {
      b = null; scene = null; sceneCanvas = null; paid = true;
      last = performance.now();
      frame = requestAnimationFrame((n) => loop(ctx, n));
      const keys = { ArrowLeft: 'guard', a: 'guard', j: 'guard', ArrowRight: 'dodge', d: 'dodge', k: 'dodge', ' ': 'ult', ArrowUp: 'ult', w: 'ult', Enter: 'hitFoe', Escape: 'pause' };
      onKey = (e) => {
        const act = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
        if (!act || e.repeat || ctx.state.ui !== 'fight') return;
        e.preventDefault();
        actions[act](ctx);
      };
      onHide = () => { if (document.hidden && ctx.state.ui === 'fight') ctx.set({ paused: true }); };
      addEventListener('keydown', onKey);
      document.addEventListener('visibilitychange', onHide);
    },
    leave() {
      cancelAnimationFrame(frame);
      removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
      settle(b && b.mode === 'clear', b && b.mode !== 'clear' && b.mode !== 'dead');
      b = null;
    },
    actions,
    view: (s) => `
      <canvas id="battle" class="battle" width="780" height="1688"></canvas>
      <header class="tower-header">
        <div><h1>Tầng ${s.floor + 1}/${B.FLOORS}${s.asc ? ` <small>Mây ${s.asc}</small>` : ''}</h1>${pips(s)}</div>
        <div class="tower-tools">
          <button class="icon-btn" data-act="mute" aria-label="${sound.muted() ? 'Bật âm thanh' : 'Tắt âm thanh'}">${sound.muted() ? '🔇' : '🔊'}</button>
          ${s.ui === 'fight' ? '<button class="icon-btn" data-act="pause" aria-label="Tạm dừng">⏸</button>' : '<a class="btn-teal btn-teal--small" href="#/dao">Về đảo</a>'}
        </div>
      </header>
      ${boonTags(s)}
      ${PANELS[s.ui](s)}
      ${s.paused ? '<div class="paused" data-key="paused"><div class="panel rest"><h2>Tạm dừng</h2><button class="btn-gold" data-act="pause">Chơi tiếp</button><a class="btn-blue" href="#/dao">Dừng lượt, nhận thưởng</a></div></div>' : ''}`
  });
})();