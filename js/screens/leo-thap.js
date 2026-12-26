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

  // Tầng cao nhất được chọn: tầng kế tiếp của tầng cao nhất đã qua.
  const top = () => (DM.net.acct().tower || 0) + 1, clamp = (n) => Math.max(1, Math.min(top(), Math.floor(Number(n)) || 1));
  const fresh = () => ({ ui: 'intro', floor: 0, charge: 0, near: '', stun: false, offers: [], paths: [], boons: {}, result: null, loot: null, from: top(), paused: false, fusion: '', sk: [0, 0, 0, 0], open: skillsAt(top() - 1), auto: autoOn(), kits: false });
  // Người mới học từng kỹ năng một: có sẵn kỹ năng đầu và Tuyệt chiêu, qua mỗi tầng đầu mở thêm một.
  const skillsAt = (passedFloors) => Math.min(4, passedFloors + 1), canAuto = () => top() > 1, autoOn = () => canAuto() && !!save.data.autoT;

  let bestWas = 0, think = 0; // think: tự đánh đợi một nhịp rồi mới chọn, để người xem kịp đọc
  const passed = () => b.floor - b.from + (b.mode === 'fight' || b.mode === 'dead' ? 0 : 1);
  let ults = 0; // số tuyệt chiêu trong lượt, để tính nhiệm vụ ngày
  // Trả thưởng đúng một lần cho mỗi lượt, kể cả khi bỏ dở giữa chừng.
  function settle() {
    if (paid || !b) return null;
    paid = true;
    const d = save.data, a = DM.net.acct(), cleared = passed(), reach = b.from + cleared, pc = DM.account.card(a, a.pet), petExp = pc ? DM.account.info(DM.account.keyOf(pc)).exp : 0;
    const exp = Math.round((cleared * (40 + Math.min(40, b.from + cleared)) + b.bonus) * (1 + petExp / 100));
    const record = cleared > 0 && reach > bestWas;
    if (cleared) { a.tower = Math.max(a.tower || 0, reach); d.best = Math.max(d.best, reach); }
    d.bestCombo = Math.max(d.bestCombo, b.bestCombo);
    d.wins += Math.floor(reach / 10) - Math.floor(b.from / 10);
    const up = save.addExp(exp);
    claim(pass, cleared, { perfects: b.perfects, ults }); pass = null;
    return { floor: b.floor + 1, cleared, reach, exp, combo: b.bestCombo, perfects: b.perfects, up, record };
  }

  // Máy chủ tự quay đồ theo số tầng đã qua; trình duyệt chỉ báo số tầng.
  async function claim(open, cleared, more) {
    const o = open && (await open), ctx = view;
    if (!o || !o.note || !o.note.run) return;
    const r = await DM.net.send('tower', { do: 'end', run: o.note.run, cleared, ...more });
    if (ctx && r.note) ctx.set({ loot: r.note });
    DM.refresh(); // đã sang màn khác thì màn đó cũng thấy phần thưởng và nhiệm vụ mới
  }
  function lootPanel(l) {
    if (!l) return '';
    if (l.out) return '<div class="muted">Hôm nay đã hết lượt có đồ, vẫn nhận EXP bình thường.</div>';
    const { gem, thing } = DM.ui, bits = [`<span>💰 ${l.xu} xu</span>`, l.hub && `<span>+${l.hub} H tặng</span>`, ...Object.entries(l.cr).map(([k, n]) => `<span>${gem(k, 16)} x${n}</span>`), ...Object.entries(l.food).map(([k, n]) => `<span>${DM.CROPS[k].icon} x${n}</span>`), ...l.gear.map((g) => `<span class="tier-${thing(g.g).tier.toLowerCase()} loot__gear">${DM.gear.info(g.g).icon} ${thing(g.g).name} ${g.s}★</span>`)];
    return `<div class="loot" data-key="loot">${bits.filter(Boolean).join('')}</div>`;
  }

  const SOUNDS = { skill: (e) => { const k = DM.pvp.SKILLS[b.hero][e.n]; sound.play(k.heal && !k.x ? 'heal' : k.shield ? 'good' : k.x > 1 ? 'crit' : 'boon'); }, parry: (e) => sound.play(e.perfect ? 'perfect' : 'good', b.combo), hit: (e) => e.src !== 'burn' && sound.play(e.crit ? 'crit' : 'auto'), windup: (e) => sound.play(e.kind === 'g' ? 'windupG' : 'windupD') };

  function handle(ctx, e) {
    scene.on(e, b);
    if (SOUNDS[e.k]) SOUNDS[e.k](e); else sound.play(e.k === 'dead' ? 'lose' : e.k);
    if (navigator.vibrate) { if (e.k === 'hurt' && !e.chip) navigator.vibrate(40); if (e.k === 'parry' && e.perfect) navigator.vibrate(12); }
    if (e.k === 'parry') stop = Math.max(stop, e.perfect ? 0.07 : 0.025);
    if (e.k === 'break' || e.k === 'phase') stop = 0.14;
    if (e.k === 'parry' && save.data.tut < 4) { save.data.tut++; save.store(); }
    if (e.k === 'win') {
      save.store();
      stop = 0.12; later = 0.95;
    }
    if (e.k === 'dead') later = 1.2;
    if (e.k === 'enter') sound.mood(b.foe.boss ? 'boss' : 'fight');
  }

  // Qua tầng nào báo máy chủ ghi tầng đó, lỡ tắt máy giữa chừng vẫn không mất.
  function keep() { const n = passed(), p = pass; if (p) p.then((r) => { if (r && r.note && r.note.run) DM.net.send('tower', { do: 'mark', run: r.note.run, cleared: n }).then(() => DM.refresh()); }); else { const a = DM.net.acct(); a.tower = Math.max(a.tower || 0, b.from + n); save.store(); } }
  function afterFight(ctx) {
    if (b.mode === 'pick') { keep(); think = 1.3; const more = Math.max(b.open, skillsAt(b.floor + 1)), got = more > b.open ? more - 1 : -1; b.open = more; return ctx.set({ open: more, got, ui: 'pick', offers: B.offers(b).map((x) => x.id), fusion: '' }); }
    sound.mood('leo-thap');
    ctx.set({ ui: 'end', result: settle() });
  }

  // Đỡ và né là phản xạ, nên vài lần đầu trận đấu chậm lại đúng lúc cần bấm.
  function pace() {
    const a = b.foe.atk;
    if (save.data.tut >= 4 || view.state.auto || !a || a.grade) return 1;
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
        for (let left = dt * pace(); left > 0 && b.mode === 'fight'; left -= DT) { if (s.auto) B.pilot(b, Math.min(DT, left)); B.step(b, Math.min(DT, left)); }
        drain(ctx);
      }
      sync(ctx);
    }
    if (b && s.auto && !s.paused && (s.ui === 'pick' || s.ui === 'path') && !s.gift && (think -= dt) <= 0) {
      think = 1.1;
      if (s.ui === 'pick') actions.take(ctx, B.autoBoon(b, s.offers)); else actions.path(ctx, B.autoPath(b, s.paths));
    }
    scene.at(s.from - 1);
    scene.draw(s.paused ? 0 : dt, b, s.paused);
  }

  // Sau sự kiện 'ult', phần còn lại đợi hoạt cảnh nổ rồi mới hiện.
  function drain(ctx) {
    const list = b.ev; b.ev = [];
    const i = list.findIndex((e) => e.k === 'ult');
    if (i < 0) return list.forEach((e) => handle(ctx, e));
    list.slice(0, i).forEach((e) => handle(ctx, e));
    scene.ult(b); sound.play('ult'); ults++;
    held = [{ k: 'boom' }, ...list.slice(i + 1)];
  }

  function sync(ctx) {
    const s = ctx.state;
    if (s.ui !== 'fight') return;
    const a = b.foe.atk, near = a && !a.grade && a.wind - a.t <= B.windowOf(b, a.kind) ? a.kind : '';
    const charge = Math.floor(b.charge / 4) * 4, stun = b.foe.stun > 0;
    const sk = b.sk.map((x) => Math.ceil(x * 4) / 4);
    if (near !== s.near || charge !== s.charge || stun !== s.stun || sk.some((x, i) => x !== s.sk[i])) ctx.set({ near, charge, stun, sk });
  }

  const busy = (ctx) => !b || ctx.state.ui !== 'fight' || ctx.state.paused || later > 0 || !scene || scene.charging();

  const actions = {
    start(ctx) {
      const from = clamp(ctx.state.from);
      bestWas = DM.net.acct().tower || 0;
      b = B.create({ ...DM.net.team(), from: from - 1, skills: skillsAt(top() - 1) });
      held = []; later = 0; stop = 0; paid = false; ults = 0; view = ctx;
      if (DM.net.online() === false) DM.account.tire(DM.net.acct());
      pass = DM.net.online() === false ? null : DM.net.send('tower', { do: 'start', from });
      ctx.set({ ...fresh(), from, floor: from - 1, boons: { ...b.boons }, ui: 'fight' });
    },
    guard: (ctx) => { if (!busy(ctx)) { B.press(b, 'g'); drain(ctx); } },
    dodge: (ctx) => { if (!busy(ctx)) { B.press(b, 'd'); drain(ctx); } },
    hitFoe: (ctx) => { if (!busy(ctx) && B.tapFoe(b)) drain(ctx); },
    ult(ctx) {
      if (busy(ctx) || !B.ult(b)) return;
      drain(ctx);
      sync(ctx);
    },
    skill: (ctx, n) => { if (!busy(ctx) && B.skill(b, Number(n))) { drain(ctx); sync(ctx); } },
    auto(ctx) { if (!canAuto()) return; const on = !ctx.state.auto; save.data.autoT = on; save.store(); think = 0.7; ctx.set({ auto: on }); },
    kits: (ctx) => ctx.set((s) => ({ kits: !s.kits })),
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
      save.store();
      sound.play(kind === 'spring' ? 'heal' : 'boon');
      b.ev = [];
      ctx.set({ floor: b.floor, paths: B.paths(b), fusion: '' });
    },
    pause: (ctx) => { if (ctx.state.ui === 'fight') ctx.set((s) => ({ paused: !s.paused })); },
    from: (ctx, n) => ctx.set({ from: clamp(n) }),
    step: (ctx, dir) => ctx.set((s) => ({ from: clamp(s.from + Number(dir)) })),
    again: (ctx) => ctx.set({ ...fresh(), from: clamp(ctx.state.result ? ctx.state.result.reach + 1 : 1), ui: 'intro' }),
    finish: (ctx) => { sound.mood('leo-thap'); ctx.set({ ui: 'end', result: settle() }); },
    mute: (ctx) => { sound.toggle(); ctx.set({}); }
  };

  const pips = (s) => `<div class="pips" aria-hidden="true">${B.zoneAt(s.ui === 'intro' ? s.from - 1 : s.floor).foes.map((f, i) => `<i class="${i < (s.ui === 'intro' ? s.from - 1 : s.floor) % 10 ? 'is-done' : i === (s.ui === 'intro' ? s.from - 1 : s.floor) % 10 ? 'is-now' : ''}${f.boss ? ' is-boss' : ''}"></i>`).join('')}</div>`;
  const dots = (lv, plus) => `<span class="dots">${[1, 2, 3].map((i) => `<i class="${i <= lv ? 'is-on' : i <= lv + plus ? 'is-new' : ''}"></i>`).join('')}</span>`;

  const boonTags = (s) => `<div class="boon-tags">${B.BOONS.filter((x) => s.boons[x.id]).map((x) => `<span title="${x.name}" style="border-color: ${x.color}">${x.icon}<b>${s.boons[x.id]}</b></span>`).join('')}</div>`;

  const fightPanel = (s) => `
    <button class="foe-tap${s.stun ? ' is-on' : ''}" data-key="tap" data-press="hitFoe" aria-label="Đánh dồn">${s.stun ? '<span>CHẠM LIÊN TỤC!</span>' : ''}</button>
    ${DM.ui.skillBar(b.hero, s.sk, s.charge, s.open)}
    <div class="fight3" data-key="fight">
      <button class="act act--guard${s.near === 'g' ? ' is-alert' : ''}" data-press="guard"><span>🛡️</span>Đỡ</button>
      ${canAuto() ? DM.ui.autoBtn(s.auto) : '<div class="act act--auto is-shut"><span>🔒</span>Tự đánh</div>'}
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

  const autoChip = (s) => (canAuto() ? `<button class="auto-chip${s.auto ? ' is-on' : ''}" data-act="auto" aria-pressed="${s.auto}">🤖 ${s.auto ? 'Đang tự chọn, bấm để tự tay chọn' : 'Tự đánh và tự chọn'}</button>` : '');
  const gotSkill = (s) => { const k = s.got >= 0 && DM.pvp.SKILLS[b.hero][s.got]; return k ? `<div class="fusion"><b>🔓 Kỹ năng mới: ${k.icon} ${k.name}</b>${DM.pvp.skillText(k)}</div>` : ''; };
  const pickPanel = (s) => `
    <div class="pick rise" data-key="pick-${s.floor}">
      ${gotSkill(s)}
      <h2>Chọn 1 phước lành${b.elite ? ' <em>+2 cấp</em>' : ''}</h2>
      ${s.offers.map(boonCard).join('')}
      ${autoChip(s)}
    </div>`;

  function pathPanel(s) {
    const f = B.FUSIONS.find((x) => x.id === s.fusion);
    return `
      <div class="pick rise" data-key="path-${s.floor}">
        ${f ? `<div class="fusion"><b>✨ ${f.name}!</b>${f.text}</div>` : ''}
        <h2>Lên tầng ${s.floor + 2} bằng đường nào?</h2>
        <div class="paths">${s.paths.map((k) => `<button class="panel path path--${k}" data-act="path" data-arg="${k}"><span class="path__icon">${PATHS[k].icon}</span><span class="boon__name">${PATHS[k].name}</span><span class="boon__desc">${PATHS[k].text}</span></button>`).join('')}</div>
        <div class="muted path-hp">Máu ${Math.ceil(b.hp)}/${b.maxHp}. Đã lưu tầng ${s.floor + 1}.</div>
        ${autoChip(s)}
        <button class="btn-blue" data-act="finish">Dừng ở đây, nhận thưởng</button>
      </div>`;
  }

  // Chọn tầng bắt đầu: chơi lại bất cứ tầng nào đã qua, hoặc tầng kế tiếp.
  function floors(s) {
    const t = top(), f = B.foeAt(s.from - 1), k = B.TRAITS[f.trait], marks = [...new Set([1, Math.max(1, t - 10), Math.max(1, t - 5), t])];
    return `<div class="floors"><div class="asc"><button data-act="step" data-arg="-1" aria-label="Lùi một tầng">−</button><div><b>Tầng ${s.from}</b><span class="muted">${B.zoneAt(s.from - 1).name}</span></div><button data-act="step" data-arg="1" aria-label="Tiến một tầng">+</button></div>
      <div class="foe-row"><img src="${B.pic(f.src)}" style="filter: hue-rotate(${f.hue}deg)" alt=""><span><b>${f.name}${f.boss ? ' <em>Trùm</em>' : ''}</b>${k ? `${k.icon} ${k.name}: ${k.text}` : 'Không có tài riêng'}</span></div>
      ${t > 1 ? `<input type="range" min="1" max="${t}" value="${s.from}" data-input="from" aria-label="Tầng bắt đầu"><div class="chips floors__marks">${marks.map((n) => `<button data-act="from" data-arg="${n}" aria-pressed="${n === s.from}">${n === t ? `Tầng mới ${n}` : 'Tầng ' + n}</button>`).join('')}</div>` : ''}
      <div class="muted">${t > 1 ? `Đã qua tầng ${t - 1}.` : 'Chưa qua tầng nào.'} Tháp có 11 vùng, 110 tầng quái riêng, trùm ở mỗi tầng thứ 5.${s.from > 2 ? ` Vào từ tầng ${s.from} có sẵn ${Math.min(14, Math.floor((s.from - 1) / 2))} cấp phước lành.` : ''}</div></div>`;
  }

  // Trận đầu tiên chỉ dạy đúng hai nút, phần còn lại hiện từ lượt sau.
  const first = () => DM.jr.step(DM.net.acct()) && top() === 1;
  const firstPanel = () => `
      <div class="panel rest rise" data-key="intro">
        <h2>Trận đầu tiên</h2>
        <div class="howto"><div><b class="is-guard">ĐỠ</b>khi vòng xanh khép</div><div><b class="is-dodge">NÉ</b>khi vòng cam khép</div></div>
        <div>Anh hùng tự đánh. Bạn chỉ cần bấm đúng nút lúc vòng khép lại, vài lần đầu trận đấu sẽ chậm lại để bạn kịp bấm.</div>
        <button class="btn-gold" data-act="start">Vào trận!</button>
      </div>`;
  function introPanel(s) {
    if (first()) return firstPanel();
    const team = DM.net.team(), hero = DM.byId(DM.HEROES, team.hero), kit = B.KITS[team.hero], st = DM.account.statsOf(DM.net.acct());
    return `
      <div class="panel rest rise" data-key="intro">
        <h2>Leo Tháp Mây</h2>
        ${s.kits ? '' : `<div class="howto"><div><b class="is-guard">ĐỠ</b>khi vòng xanh khép</div><div><b class="is-dodge">NÉ</b>khi vòng cam khép</div></div>
        <div class="pvp-stats">${DM.ui.statRow(st)}</div>`}
        ${DM.ui.kitBox(team.hero, s.kits, kit.ultText)}
        ${s.kits ? `<div class="kit"><b>Nét riêng của ${hero.name}</b>${kit.trait}.</div>` : ''}
        ${s.kits ? '' : floors(s)}
        ${team.x.tired ? '<div class="warn">Pet đang đói nên sẽ đứng nhìn. <a href="#/doi-hinh">Cho ăn</a></div>' : ''}
        <button class="btn-gold" data-act="start">Vào tầng ${s.from}</button>
        <a class="btn-blue" href="#/doi-hinh">Đổi đội hình</a>
      </div>`;
  }

  function endPanel(s) {
    const r = s.result, stat = (n, label) => `<div><b>${n}</b>${label}</div>`;
    const news = [r.up && `Lên cấp ${DM.net.team().level}!`, r.record && `Kỷ lục mới: qua tầng ${r.reach}`].filter(Boolean);
    return `
      <div class="panel rest rise" data-key="end">
        <h2>${r.cleared ? `Đã qua ${r.cleared} tầng, tới tầng ${r.reach}` : `Dừng ở tầng ${r.floor}`}</h2>
        ${news.map((n) => `<div class="news">🎉 ${n}</div>`).join('')}
        <div class="stats">${stat('+' + r.exp, 'EXP')}${stat('x' + r.combo, 'Combo')}${stat(r.perfects, 'Hoàn hảo')}</div>
        ${lootPanel(s.loot)}
        <div class="muted">Lên cấp, nâng trang bị giúp lượt sau khỏe hơn. Đã tìm ra ${save.data.fusions.length}/${B.FUSIONS.length} cách ghép.</div>
        <button class="btn-gold" data-act="again">Leo tiếp</button>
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
      const keys = { ArrowLeft: 'guard', a: 'guard', j: 'guard', ArrowRight: 'dodge', d: 'dodge', k: 'dodge', ' ': 'ult', ArrowUp: 'ult', w: 'ult', 5: 'ult', q: 'auto', Enter: 'hitFoe', Escape: 'pause' };
      onKey = (e) => {
        if (/^[1-4]$/.test(e.key) && ctx.state.ui === 'fight') { e.preventDefault(); if (!e.repeat) actions.skill(ctx, Number(e.key) - 1); return; }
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
      settle();
      b = null;
    },
    actions,
    view: (s) => `
      <canvas id="battle" class="battle" width="780" height="1688"></canvas>
      <header class="tower-header">
        <div><h1>Tầng ${s.ui === 'intro' ? s.from : s.floor + 1} <small>${B.zoneAt(s.ui === 'intro' ? s.from - 1 : s.floor).name}</small></h1>${pips(s)}</div>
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