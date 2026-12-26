// Nhiệm vụ hằng ngày và sự kiện tuần. Luật và quà ở js/nhiem-vu.js.
(() => {
  const N = DM.nv, { net } = DM, { header, balance, back, scroll, left, jrChips } = DM.ui, now = () => Date.now();
  const off = () => (net.online() === false ? '<div class="panel board__empty">Nhiệm vụ và sự kiện cần nối máy chủ để nhận quà.</div>' : '');
  const load = (ctx) => net.send('acct', { do: 'view' }).then(() => ctx.set({}));
  const midnight = () => { const t = now() + 7 * 3600e3; return 864e5 - (t % 864e5); };

  function quest(x) {
    const ok = !x.got && x.n >= x.need;
    return `<div class="panel goal quest${x.got ? ' is-got' : ok ? ' is-ready' : ''}"><span class="goal__icon">${x.got ? '✅' : x.icon}</span>
      <div class="goal__info"><div class="strong">${x.text}</div><div class="goal__bar"><div style="width: ${(x.n / x.need) * 100}%"></div></div><div class="quest__line"><span>${x.n}/${x.need}</span>${jrChips(x.gift)}</div></div>
      ${x.got ? '<span class="muted">Đã nhận</span>' : ok ? `<button class="btn-gold btn-gold--small" data-act="nvClaim" data-arg="${x.id}">Nhận</button>` : x.open ? `<a class="btn-teal btn-teal--small" href="#/${x.go}">Làm</a>` : `<button class="btn-teal btn-teal--small" data-act="jrLock" data-arg="${x.f}">🔒</button>`}</div>`;
  }
  const box = (x) => { const ok = !x.got && x.n >= x.need; return `<button class="chest${x.got ? ' is-got' : ok ? ' is-ready' : ''}" data-act="nvClaim" data-arg="${x.id}"${ok ? '' : ' disabled'}><span>${x.got ? '📭' : '🎁'}</span><b>${x.n}/${x.need}</b>${jrChips(x.gift)}</button>`; };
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

  // Việc chính luôn nằm trên cùng: bước Hành trình đang làm, xong Hành trình thì tới trùm tháp kế tiếp.
  const rookie = () => { const a = net.acct(); return !!DM.jr.step(a) && a.jr.i < 3; }; // 3 việc đầu chưa bày nhiệm vụ ngày cho đỡ rối
  const mainTask = () => `<h2 class="team__title">🎯 Việc chính</h2>${DM.jr.step(net.acct()) ? DM.ui.goalCard(true) : goal(mainGoal())}`;
  const order = (x) => (x.got ? 3 : x.n >= x.need ? 0 : x.open ? 1 : 2);

  DM.screen('nhiem-vu', {
    title: 'Nhiệm vụ', state: () => ({}), enter: load, actions: {},
    view() {
      const a = net.acct(), t = now(), list = N.list(a, t), done = list.filter((x) => x.got).length;
      return `${header('Nhiệm vụ', `<div class="tower-tools">${balance()}${back()}</div>`)}
        ${scroll(`<div class="stack">${off()}
          ${mainTask()}
          ${rookie() ? '' : `<h2 class="team__title">📋 Hôm nay</h2>
          <div class="muted">Đã nhận ${done}/${list.length}. Làm mới sau ${left(midnight())}. Mỗi nhiệm vụ xong còn cho điểm sự kiện.</div>
          <div class="chests">${N.boxes(a, t).map(box).join('')}</div>
          ${list.sort((x, y) => order(x) - order(y)).map(quest).join('')}`}
        </div>`, 'scroll--full')}`;
    }
  });

  DM.screen('su-kien', {
    title: 'Sự kiện', state: () => ({}), enter: load, actions: {},
    view() {
      const a = net.acct(), t = now(), e = N.event(t), q = N.sk(a, t), next = N.EVENTS[(N.EVENTS.indexOf(e) + 1) % N.EVENTS.length], keys = Object.keys(N.POINT).sort((x, y) => N.rate(y, t) - N.rate(x, t));
      return `${header('Sự kiện', `<div class="tower-tools">${balance()}${back()}</div>`)}
        ${scroll(`<div class="stack">${off()}
          <div class="fest" style="--fest: ${e.color}"><span class="fest__icon">${e.icon}</span><h2>${e.name}</h2><div>${e.text}</div><b class="fest__pt">${q.pt} điểm</b><small>Còn ${left(N.endOf(t) - t)}. Hôm nay ${q.dp}/${N.cap(t)} điểm${N.weekend(t) ? ', cuối tuần nhân đôi' : ''}</small></div>
          ${N.marks(a, t).map((x) => { const ok = !x.got && x.n >= x.need; return `<div class="panel goal quest${x.got ? ' is-got' : ok ? ' is-ready' : ''}"><span class="goal__icon">${x.got ? '✅' : '🎁'}</span><div class="goal__info"><div class="strong">Mốc ${x.need} điểm</div><div class="goal__bar"><div style="width: ${(x.n / x.need) * 100}%"></div></div>${jrChips(x.gift)}</div>${x.got ? '<span class="muted">Đã nhận</span>' : ok ? `<button class="btn-gold btn-gold--small" data-act="skClaim" data-arg="${x.i}">Nhận</button>` : `<span class="muted">${x.n}/${x.need}</span>`}</div>`; }).join('')}
          <h2 class="team__title">Cách lấy điểm</h2>
          <div class="panel fee">${keys.map((k) => `<a class="row point${e.hot.includes(k) ? ' is-hot' : ''}" href="#/${N.GO[k]}"><span>${N.NAMES[k]}${e.hot.includes(k) ? ` <em>x${N.HOT}</em>` : ''}</span><b>+${N.rate(k, t)}</b></a>`).join('')}</div>
          <div class="muted">Tuần sau: ${next.icon} ${next.name}. Điểm tính lại từ đầu lúc 0 giờ thứ Hai, nhớ nhận quà trước đó.</div>
        </div>`, 'scroll--full')}`;
    }
  });
})();
