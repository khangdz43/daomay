(() => {
  const { save, sound } = DM;

  const goal = ({ icon, title, percent, note, cta }) => `
    <div class="panel goal">
      <span class="goal__icon">${icon}</span>
      <div class="goal__info">
        <div class="strong">${title}</div>
        <div class="goal__bar"><div style="width: ${percent}%"></div></div>
        <div class="goal__note">${note}</div>
      </div>
      ${cta}
    </div>`;
  const link = (href, label) => `<a class="btn-teal btn-teal--small" href="#/${href}">${label}</a>`;

  // Mục tiêu lớn tiếp theo, đổi dần theo tiến trình.
  function mainGoal() {
    const a = DM.net.acct();
    if (DM.jr.mocReady(a)) return { icon: '🎁', title: `Quà mốc tầng ${((a.jr.m || 0) + 1) * 5}`, percent: 100, note: `Bạn đã qua tầng ${a.tower}`, cta: '<button class="btn-gold btn-gold--small" data-act="jrClaim" data-arg="moc">Nhận</button>' };
    const best = a.tower || 0, next = (Math.floor(best / 5) + 1) * 5, foe = DM.battle.foeAt(next - 1);
    if (best < 5) return { icon: '<img src="assets/foe-nguoi-da.webp" alt="">', title: 'Hạ Người Đá Cổ', percent: best * 20, note: `Trùm tầng 5, đã qua: tầng ${best}`, cta: link('leo-thap', 'Leo tháp') };
    return { icon: `<img src="assets/${foe.src}.webp" alt="">`, title: `Hạ ${foe.name}`, percent: (best % 5) * 20, note: `Trùm tầng ${next}, đã qua: tầng ${best}`, cta: link('leo-thap', 'Leo tháp') };
  }

  function questGoal() {
    const all = save.quests(), q = all.find((x) => !x.claimed && x.n >= x.need) || all.find((x) => !x.claimed), done = all.filter((x) => x.claimed).length;
    if (!q) return { icon: '🎁', title: 'Xong nhiệm vụ hôm nay', percent: 100, note: 'Ngày mai có nhiệm vụ mới', cta: '' };
    return {
      icon: '🎁', title: q.text, percent: (q.n / q.need) * 100, note: `${q.n}/${q.need}, thưởng ${q.exp} EXP (${done}/3)`,
      cta: q.n >= q.need ? `<button class="btn-gold btn-gold--small" data-act="claim" data-arg="${q.id}">Nhận</button>` : link('leo-thap', 'Làm')
    };
  }

  const LINES = ['Leo tháp thôi!', 'Hôm nay gió đẹp ghê.', 'Nhìn vòng sáng mà đỡ nhé!', 'Đòn Hoàn hảo là đã nhất!', 'Ghép phước lành sẽ mạnh lắm.'];
  let tick, hush, live;

  function gain(ctx, r, tune) {
    if (!r) return;
    sound.play(r.up ? 'win' : tune);
    ctx.set((s) => ({ n: s.n + 1, toast: `+${r.n} EXP${r.up ? `, lên cấp ${DM.net.team().level}!` : ''}` }));
  }

  DM.screen('dao', {
    title: 'Đảo',
    state: () => ({ toast: '', n: 0, say: '', hop: 0, flat: false }),
    enter: (ctx) => { const el = document.querySelector('.island-live'); live = DM.m3.stage(el); el.onclick = () => ctx.def.actions.poke(ctx); if (!live) ctx.set({ flat: true }); tick = setInterval(() => ctx.set({}), 20000); },
    leave: () => { clearInterval(tick); clearTimeout(hush); },
    actions: {
      collect(ctx) {
        gain(ctx, save.harvest(), 'boon');
      },
      claim(ctx, id) {
        gain(ctx, save.questClaim(id), 'fusion');
      },
      mute(ctx) { sound.toggle(); ctx.set({}); },
      poke(ctx) {
        ctx.set((s) => ({ hop: s.hop + 1, say: LINES[s.hop % LINES.length] }));
        clearTimeout(hush);
        hush = setTimeout(() => ctx.set({ say: '' }), 2200);
      }
    },
    view(s) {
      const team = DM.net.team(), hc = DM.account.card(DM.net.acct(), DM.net.acct().hero), hero = DM.byId(DM.HEROES, team.hero), pet = DM.byId(DM.PETS, team.pet), st = DM.account.statsOf(DM.net.acct()), ready = save.harvestReady(), can = DM.can, now = DM.jr.step(DM.net.acct()), at = now ? DM.net.acct().jr.i : 99, dot = (p) => (DM.ui.jrNew(p) ? ' is-new' : ''), day = DM.jr.dayReady(DM.net.acct(), Date.now());
      return `
      <img class="backdrop backdrop--drift" src="assets/bg-dao.webp" alt="">
      <div class="sunbeam"></div>
      <div class="leaves" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--x: ${(i * 83) % 390}px; --d: ${9 + (i % 5) * 2}s; --w: ${-i * 1.7}s; --s: ${0.6 + (i % 4) * 0.2}"></i>`).join('')}</div>
      <header class="island-header">
        <a class="player" href="#/doi-hinh" aria-label="Đội hình">
          <div class="player__avatar tier-${hero.tier}"><img src="${hero.src}" alt=""></div>
          <div><h1>Đảo Mây</h1><div class="player__level">${hero.name}, cấp ${team.level}</div><div class="exp"><div style="width: ${hc.lv >= DM.pvp.MAX_LEVEL ? 100 : (hc.exp / DM.account.need(hc.lv)) * 100}%"></div></div></div>
        </a>
        ${DM.ui.balance()}
      </header>
      <div class="island-stats"><i>❤️ ${DM.ui.num(st.hp)}</i><i>🛡️ ${st.def}</i><i>⚡ ${DM.ui.num(st.aspd)}</i><i>🎯 ${st.crit}%</i><i>🐾 ${team.star}★</i></div>
      <button class="icon-btn island-mute" data-act="mute" aria-label="${sound.muted() ? 'Bật âm thanh' : 'Tắt âm thanh'}">${sound.muted() ? '🔇' : '🔊'}</button>
      <div class="aura island-aura tier-${hero.tier}"></div>
      <div class="island-live" data-key="g3" data-own="1" role="img" aria-label="Anh hùng ${hero.name} và ${pet.name}"></div>
      ${s.flat ? `      <div class="shadow island-hero-shadow"></div>
      <button class="island-hero is-alive" data-act="poke" aria-label="Anh hùng ${hero.name}"><img class="hop-${s.hop % 2}" src="${hero.src}" alt=""></button>
      <div class="shadow island-pet-shadow"></div>
      <img class="island-pet is-bouncy" src="${pet.src}" alt="${pet.name}">` : ''}
      ${s.say ? `<div class="bubble" data-key="say-${s.hop}">${s.say}</div>` : ''}
      <a class="btn-gold island-tower is-calling" href="#/leo-thap">⚔️ Tháp Mây</a>
      ${can('ban-do') ? `<a class="btn-teal island-breed${dot('ban-do')}" href="#/ban-do">🌏 Ra thế giới</a>` : ''}
      ${can('vuon') ? `<a class="btn-teal island-farm${dot('vuon')}" href="#/vuon">🌱 Nông trại</a>` : ''}
      ${can('ban-be') ? `<a class="icon-btn island-mail${dot('ban-be')}" href="#/ban-be" aria-label="Bạn bè và tin nhắn">💬</a>` : ''}
      ${day ? '<button class="icon-btn island-day" data-act="jrClaim" data-arg="day" aria-label="Nhận quà ngày hôm nay">🎁</button>' : ''}
      ${can('dau-truong') ? `<a class="btn-teal island-arena${dot('dau-truong')}" href="#/dau-truong">🥊 Đấu P2P</a>` : ''}
      ${can('bxh') ? `<a class="btn-teal island-board${dot('bxh')}" href="#/bxh">🏆 Xếp hạng</a>` : ''}
      <a class="btn-teal island-team" href="#/doi-hinh">Đội hình</a>
      ${at < 3 ? '' : ready < 10
        ? '<div class="harvest harvest--empty">Đang luyện tập, đầy sau 8 giờ</div>'
        : `<button class="harvest" data-act="collect"><span>+${ready} EXP</span>Nhận EXP</button>`}
      ${s.toast ? `<div class="toast" data-key="toast-${s.n}">${s.toast}</div>` : ''}
      <div class="goals">${now ? DM.ui.goalCard() : goal(mainGoal())}${at < 3 ? '' : goal(questGoal())}</div>
      ${DM.ui.nav('dao')}`;
    }
  });
})();