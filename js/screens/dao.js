(() => {
  const { save, sound } = DM;

  // Lối vào: cột trái là đồ của mình, bốn ô lớn bên dưới là nơi để chơi, thứ ít bấm nằm trong nút Thêm.
  const RAIL = [['doi-hinh', '🧙', 'Đội hình'], ['trang-bi', '👕', 'Trang bị'], ['ban-be', '💬', 'Bạn bè']], MORE = [['bxh', '🏆', 'Xếp hạng'], ['hanh-trinh', '🗺️', 'Hành trình']];
  const PLAY = [['leo-thap', '⚔️', 'Tháp Mây', () => `Đánh quái, tầng ${(DM.net.acct().tower || 0) + 1}`], ['vuon', '🌱', 'Nông trại', () => 'Trồng cây, nuôi gà, cá'], ['dau-truong', '🥊', 'Đấu P2P', () => 'Đấu với người chơi'], ['ban-do', '🌏', 'Thế giới', () => 'Dạo chơi, kết bạn']];
  const isNew = (p) => (DM.ui.jrNew(p) ? ' is-new' : '');
  // Nơi chưa mở vẫn hiện đủ, bấm vào thì có bảng nói cách mở và nút mở ngay (jrLock trong js/dan-duong.js).
  const railLink = ([p, icon, label]) => (DM.can(p) ? `<a class="rail__item${isNew(p)}" href="#/${p}"><span>${icon}</span>${label}</a>` : `<button class="rail__item is-locked" data-act="jrLock" data-arg="${p}"><span>${icon}</span>${label}</button>`);
  const playTile = ([p, icon, label, note]) => { const body = `<span>${icon}</span><b>${label}</b><small>${DM.can(p) ? note() : '🔒 Bấm để mở'}</small>`; return DM.can(p) ? `<a class="play play--${p}${isNew(p)}" href="#/${p}">${body}</a>` : `<button class="play play--${p} is-locked" data-act="jrLock" data-arg="${p}">${body}</button>`; };
  const HOW = [['⚔️', 'Leo Tháp Mây', 'Vòng xanh khép thì Đỡ, vòng cam khép thì Né. Qua tầng nhận xu, EXP và đồ.'], ['👕', 'Mặc đồ, nuôi pet', 'Có đồ mới thì vào Trang bị mặc lên. Pet no bụng sẽ đánh giúp.'], ['🌱', 'Làm nông trại', 'Trồng cây, nuôi gà, thả cá để có đồ ăn cho pet và đồ để bán.'], DM.HUB ? ['💰', 'Hub', 'Mua mọi thứ trong game. Đang chơi thử nên đây là Hub ảo.'] : ['💰', 'Xu và H', 'Xu mua hầu hết mọi thứ. H mở trứng và mua anh hùng.'], ['🎯', 'Không biết làm gì?', 'Mở Nhiệm vụ rồi bấm Làm ngay ở việc trên cùng, game sẽ đưa bạn tới đúng chỗ.']];
  const more = () => DM.ui.sheet('Thêm', `
    <div class="more">${MORE.filter(([p]) => p !== 'hanh-trinh' || DM.jr.step(DM.net.acct())).map(([p, icon, label]) => (DM.can(p) ? `<a href="#/${p}" class="${isNew(p).trim()}"><span>${icon}</span>${label}</a>` : `<button class="is-shut" data-act="jrLock" data-arg="${p}"><span>🔒</span>${label}</button>`)).join('')}</div>
    ${DM.ui.soundRows()}
    <h3>Cách chơi</h3>
    <div class="how">${HOW.map(([i, t, x]) => `<div><span>${i}</span><p><b>${t}</b>${x}</p></div>`).join('')}</div>`, '');

  const LINES = ['Leo tháp thôi!', 'Hôm nay gió đẹp ghê.', 'Nhìn vòng sáng mà đỡ nhé!', 'Đòn Hoàn hảo là đã nhất!', 'Ghép phước lành sẽ mạnh lắm.'];
  let tick, hush, live;

  function gain(ctx, r, tune) {
    if (!r) return;
    sound.play(r.up ? 'win' : tune);
    ctx.set((s) => ({ n: s.n + 1, toast: `+${r.n} EXP${r.up ? `, lên cấp ${DM.net.team().level}!` : ''}` }));
  }

  DM.screen('dao', {
    title: 'Đảo',
    state: () => ({ toast: '', n: 0, say: '', hop: 0, flat: false, more: false }),
    enter: (ctx) => { const el = document.querySelector('.island-live'); live = DM.m3.stage(el); el.onclick = () => ctx.def.actions.poke(ctx); if (!live) ctx.set({ flat: true }); tick = setInterval(() => ctx.set({}), 20000); },
    leave: () => { clearInterval(tick); clearTimeout(hush); },
    actions: {
      collect(ctx) {
        gain(ctx, save.harvest(), 'boon');
      },
      more: (ctx) => ctx.set({ more: true }),
      close: (ctx) => ctx.set({ more: false }),
      poke(ctx) {
        ctx.set((s) => ({ hop: s.hop + 1, say: LINES[s.hop % LINES.length] }));
        clearTimeout(hush);
        hush = setTimeout(() => ctx.set({ say: '' }), 2200);
      }
    },
    view(s) {
      const team = DM.net.team(), hc = DM.account.card(DM.net.acct(), DM.net.acct().hero), hero = DM.byId(DM.HEROES, team.hero), pet = DM.byId(DM.PETS, team.pet), ready = save.harvestReady(), now = DM.jr.step(DM.net.acct()), at = now ? DM.net.acct().jr.i : 99, gift = DM.jr.ready(DM.net.acct()) || DM.jr.mocReady(DM.net.acct()) ? 1 : 0, due = DM.nv.due(DM.net.acct(), Date.now()), fest = DM.nv.event(Date.now()), dueE = DM.nv.dueEvent(DM.net.acct(), Date.now()), day = DM.jr.dayReady(DM.net.acct(), Date.now());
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
      <nav class="rail rail--left" aria-label="Của tôi">${RAIL.map(railLink).join('')}<button class="rail__item${MORE.some(([p]) => isNew(p)) ? ' is-new' : ''}" data-act="more"><span>☰</span>Thêm</button></nav>
      <div class="rail rail--right">
        <a class="rail__item${gift || at < 3 ? ' is-due' : ''}" href="#/nhiem-vu"><span>📋</span>Nhiệm vụ${gift + (at < 3 ? 0 : due) ? `<b class="rail__n">${gift + (at < 3 ? 0 : due)}</b>` : ''}</a>
        ${at < 3 ? '' : `<a class="rail__item rail__item--fest" href="#/su-kien" aria-label="Sự kiện ${fest.name}"><span>${fest.icon}</span>Sự kiện${dueE ? `<b class="rail__n">${dueE}</b>` : ''}</a>
        ${ready < 10 ? '' : `<button class="rail__item is-due" data-act="collect" aria-label="Nhận ${ready} EXP luyện tập"><span>✨</span>+${ready} EXP</button>`}`}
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
      <nav class="goals plays" aria-label="Nơi để chơi">${PLAY.map(playTile).join('')}</nav>
      ${DM.ui.nav('dao')}
      ${s.more ? more() : ''}`;
    }
  });
})();