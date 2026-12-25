// Bảng xếp hạng: mùa theo điểm hạng, tuần theo điểm tuần, anh hùng và pet theo số trận thắng, mùa cũ và trận của tôi.
(() => {
  const { net, pvp: P } = DM;
  const { header, esc, num, left, when, tabs } = DM.ui;
  const TABS = [['players', 'Mùa'], ['week', 'Tuần'], ['heroes', 'Hùng'], ['pets', 'Pet'], ['past', 'Mùa cũ'], ['hist', 'Trận']];
  const medal = (i) => ['🥇', '🥈', '🥉'][i] || i + 1;
  const rate = (r) => Math.round((r.win / r.n) * 100) + '% thắng';

  const row = (i, r, item, title, note, score, unit) => `
    <div class="board__row tier-${item.tier.toLowerCase()}${r.me ? ' is-me' : ''}">
      <span class="board__no">${medal(i)}</span><span class="board__art stage"><img src="${item.src}" alt=""></span>
      <span class="board__text"><b>${title}</b><span class="muted">${note}</span></span>
      <span class="board__score"><b>${score}</b>${unit}</span>
    </div>`;
  const who = (r) => esc(r.name) + (r.me ? ' (bạn)' : '');
  const empty = (t) => `<div class="panel board__empty">${t}<a class="btn-gold" href="#/dau-truong">Vào đấu P2P</a></div>`;

  function season(x) {
    const top = x.players.slice(0, 10), it = (k, label) => { const q = (x[k] || [])[0]; return q ? `<div class="muted">${label} đứng đầu: ${DM.account.info(q.item).name} của ${who(q)}, ${q.win} thắng</div>` : ''; };
    return `<div class="panel wd"><b class="gold">${x.kind === 'week' ? 'Tuần từ' : 'Mùa'} ${x.key}</b>${top.map((r, i) => `<div class="row"><span>${medal(i)} ${who(r)}${r.prize ? `<br><small>🎁 ${esc(r.prize)}</small>` : ''}</span><span>${num(r.score)}</span></div>`).join('')}${it('heroes', 'Anh hùng')}${it('pets', 'Pet')}</div>`;
  }

  // Điều kiện nhận thưởng của chính mình, máy chủ tính.
  function goals(d, kind) {
    const g = d.goals && d.goals[kind], n = d.prizes && d.prizes.need[kind];
    if (!g) return '';
    const ok = Object.values(g).every(([have, need]) => have >= need), line = (k, label) => `<div class="row"><span>${label}</span><b class="${g[k][0] >= g[k][1] ? 'gold' : 'warn'}">${Math.min(g[k][0], g[k][1])}/${g[k][1]}</b></div>`;
    return `<div class="panel fee"><b>${ok ? '✅ Bạn đủ điều kiện nhận thưởng' : 'Điều kiện nhận thưởng'}</b>${line('match', 'Trận với người thật')}${line('foes', 'Đối thủ khác nhau')}${line('days', 'Số ngày có đấu')}${line('age', 'Tuổi tài khoản (ngày)')}<div class="muted">Tính tối đa ${n.same} trận với cùng một người. Đối thủ phải có tài khoản từ ${d.prizes.age} ngày.</div></div>`;
  }

  function rows(s) {
    const d = s.data, list = d[s.tab] || [];
    if (s.tab === 'past') return list.length ? list.map(season).join('') : '<div class="panel board__empty">Chưa có mùa nào kết thúc.</div>';
    if (s.tab === 'hist') return list.length ? list.map((x) => `<div class="panel line"><b class="emo">${x.win ? '🏆' : '💥'}</b><div class="line__text"><b>${x.bot ? '🤖 ' : ''}${esc(x.foe)}</b><span class="muted">${when(x.at)}</span></div><b class="gold">${x.delta > 0 ? '+' : ''}${x.delta}</b></div>`).join('') : empty('Bạn chưa đấu trận nào.');
    const top = s.tab === 'players' ? goals(d, 'month') : s.tab === 'week' ? goals(d, 'week') : '';
    if (!list.length) return top + empty('Chưa có ai đấu trận nào.');
    if (s.tab === 'players') return top + list.map((r, i) => row(i, r, DM.byId(DM.HEROES, r.hero), who(r), `${P.tier(r.rating).icon} ${P.tier(r.rating).name}, ${rate(r)}`, num(r.rating), 'điểm')).join('');
    if (s.tab === 'week') return top + list.map((r, i) => row(i, r, DM.byId(DM.HEROES, r.hero), who(r), `${r.win}/${r.n} trận thắng`, num(r.pts), 'điểm tuần')).join('');
    return list.map((r, i) => { const item = DM.account.info(r.item); return row(i, r, item, item.name, `Của ${who(r)}, ${rate(r)}`, num(r.win), 'trận thắng'); }).join('');
  }
  function about(s) {
    const d = s.data;
    if (net.online() === false) return 'Chưa nối máy chủ, chỉ có kết quả trên máy này.';
    if (!d || !d.prizes) return '';
    const prize = (t) => t.map(([n, z]) => `Top ${n}: ${z}`).join('. ');
    if (s.tab === 'players') return `Reset 00:00 ngày 1 (UTC), còn ${left(d.nextMonth - d.now)}. ${prize(d.prizes.month)}.`;
    if (s.tab === 'week') return `Chốt 00:00 thứ Hai (UTC), còn ${left(d.nextWeek - d.now)}. ${prize(d.prizes.week)}.`;
    return { heroes: 'Xếp theo số trận thắng P2P', pets: 'Xếp theo số trận thắng P2P', past: 'Kết quả đã chốt', hist: '30 trận gần nhất của bạn. Trận với máy ghi rõ là máy.' }[s.tab];
  }

  const load = (ctx) => net.board().then((data) => ctx.set({ data, error: '' }), () => ctx.set({ error: 'Không tải được bảng xếp hạng.' }));

  DM.screen('bxh', {
    title: 'Xếp hạng',
    state: () => ({ tab: 'players', data: null, error: '' }),
    enter: load,
    actions: { tab: (ctx, tab) => ctx.set({ tab }), retry: load },
    view: (s) => `
      ${header('Xếp hạng', '<a class="btn-teal" href="#/dau-truong">Đấu P2P</a>')}
      <div class="stack">
        <div class="chips">${TABS.map(([id, label]) => `<button data-act="tab" data-arg="${id}" aria-pressed="${id === s.tab}">${label}</button>`).join('')}</div>
        <div class="muted" style="font-size: 12px; line-height: 17px">${about(s)}</div>
        <div class="board" data-key="${s.tab}">${s.error ? `<div class="panel board__empty">${s.error}<button class="btn-gold" data-act="retry">Thử lại</button></div>` : s.data ? rows(s) : '<div class="muted">Đang tải…</div>'}</div>
      </div>
      ${DM.ui.nav('bxh')}`
  });
})();
