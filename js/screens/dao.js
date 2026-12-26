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
    if (best < 5) return { icon: `<img src="${DM.battle.pic(foe.src)}" alt="">`, title: 'Hạ Người Đá Cổ', percent: best * 20, note: `Trùm tầng 5, đã qua: tầng ${best}`, cta: link('leo-thap', 'Leo tháp') };
    return { icon: `<img src="${DM.battle.pic(foe.src)}" style="filter: hue-rotate(${foe.hue}deg)" alt="">`, title: `Hạ ${foe.name}`, percent: (best % 5) * 20, note: `Trùm tầng ${next}, đã qua: tầng ${best}`, cta: link('leo-thap', 'Leo tháp') };
  }

  // Lối vào gom thành hai nhóm: cột trái là đồ của mình, hàng dưới là nơi để chơi.
  const RAIL = [['doi-hinh', '🧙', 'Đội hình'], ['trang-bi', '👕', 'Trang bị'], ['ban-be', '💬', 'Bạn bè'], ['bxh', '🏆', 'Xếp hạng']];
  const PLAY = [['leo-thap', '⚔️', 'Tháp Mây', () => `Tầng ${(DM.net.acct().tower || 0) + 1}`], ['dau-truong', '🥊', 'Đấu P2P', () => { const me = DM.net.me(); return me ? DM.pvp.tier(me.rating).name : 'Tìm trận'; }], ['ban-do', '🌏', 'Thế giới', () => 'Gặp bạn bè'], ['vuon', '🌱', 'Nông trại', () => 'Trồng, nuôi']];
  const isNew = (p) => (DM.ui.jrNew(p) ? ' is-new' : '');
  const railLink = ([p, icon, label]) => (DM.can(p) ? `<a class="rail__item${isNew(p)}" href="#/${p}"><span>${icon}</span>${label}</a>` : '');
  const playTile = ([p, icon, label, note]) => (DM.can(p) ? `<a class="play play--${p}${isNew(p)}" href="#/${p}"><span>${icon}</span><b>${label}</b><small>${note()}</small></a>` : `<button class="play is-shut" data-act="jrLock" data-arg="${p}" aria-label="${label}, chưa mở"><span>${icon}</span><b>${label}</b><small>🔒 Chưa mở</small></button>`);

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
      mute(ctx) { sound.toggle(); ctx.set({}); },
      poke(ctx) {
        ctx.set((s) => ({ hop: s.hop + 1, say: LINES[s.hop % LINES.length] }));
        clearTimeout(hush);
        hush = setTimeout(() => ctx.set({ say: '' }), 2200);
      }
    },
    view(s) {
      const team = DM.net.team(), hc = DM.account.card(DM.net.acct(), DM.net.acct().hero), hero = DM.byId(DM.HEROES, team.hero), pet = DM.byId(DM.PETS, team.pet), st = DM.account.statsOf(DM.net.acct()), ready = save.harvestReady(), now = DM.jr.step(DM.net.acct()), at = now ? DM.net.acct().jr.i : 99, due = DM.nv.due(DM.net.acct(), Date.now()), fest = DM.nv.event(Date.now()), dueE = DM.nv.dueEvent(DM.net.acct(), Date.now()), day = DM.jr.dayReady(DM.net.acct(), Date.now());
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
      <nav class="rail rail--left" aria-label="Của tôi">${RAIL.map(railLink).join('')}</nav>
      <div class="rail rail--right">
        <button class="rail__item" data-act="mute" aria-label="${sound.muted() ? 'Bật âm thanh' : 'Tắt âm thanh'}"><span>${sound.muted() ? '🔇' : '🔊'}</span>Âm thanh</button>
        ${at < 3 ? '' : `<a class="rail__item" href="#/nhiem-vu"><span>📋</span>Nhiệm vụ${due ? `<b class="rail__n">${due}</b>` : ''}</a>
        <a class="rail__item rail__item--fest" href="#/su-kien" aria-label="Sự kiện ${fest.name}"><span>${fest.icon}</span>Sự kiện${dueE ? `<b class="rail__n">${dueE}</b>` : ''}</a>
        <button class="rail__item${ready < 10 ? ' is-idle' : ' is-due'}" data-act="collect"${ready < 10 ? ' disabled' : ''}><span>✨</span>${ready < 10 ? 'Đang luyện' : `+${ready} EXP`}</button>`}
        ${day ? '<button class="rail__item is-due" data-act="jrClaim" data-arg="day" aria-label="Nhận quà ngày hôm nay"><span>🎁</span>Quà ngày</button>' : ''}
      </div>
      <div class="aura island-aura tier-${hero.tier}"></div>
      <div class="island-live" data-key="g3" data-own="1" role="img" aria-label="Anh hùng ${hero.name} và ${pet.name}"></div>
      ${s.flat ? `      <div class="shadow island-hero-shadow"></div>
      <button class="island-hero is-alive" data-act="poke" aria-label="Anh hùng ${hero.name}"><img class="hop-${s.hop % 2}" src="${hero.src}" alt=""></button>
      <div class="shadow island-pet-shadow"></div>
      <img class="island-pet is-bouncy" src="${pet.src}" alt="${pet.name}">` : ''}
      ${s.say ? `<div class="bubble" data-key="say-${s.hop}">${s.say}</div>` : ''}
      ${s.toast ? `<div class="toast" data-key="toast-${s.n}">${s.toast}</div>` : ''}
      <div class="goals"><nav class="plays" aria-label="Nơi để chơi">${PLAY.map(playTile).join('')}</nav>${now ? DM.ui.goalCard() : goal(mainGoal())}</div>
      ${DM.ui.nav('dao')}`;
    }
  });
})();