// Bạn bè, tin nhắn riêng, ghé thăm (chỉ xem), chặn và báo cáo.
// Mở thẳng một người: #/ban-be?chat=<mã> hoặc #/ban-be?visit=<mã>.
(() => {
  const { net } = DM, { header, back, scroll, esc, tabs, note, run, when, sheet, nav, row } = DM.ui;
  let timer = 0;
  const pick = (r) => ({ ...(r.social ? { data: r.social } : {}), ...(r.chat ? { chat: r.chat } : {}) });
  const quiet = async (ctx) => { const s = ctx.state, r = await net.send('social', s.to ? { do: 'chat', id: s.to.id } : { do: 'list' }); const stay = near(), had = (s.chat || []).length; if (ctx.state.to === s.to) ctx.set({ ...pick(r), off: !r.social }); if (s.to && stay && (ctx.state.chat || []).length !== had) down(); };
  const act = (what) => (ctx, id) => run(ctx, 'social', { do: what, id: id || (ctx.state.who || ctx.state.to || {}).id }, pick);

  const line = (x, right, sub) => { const h = DM.byId(DM.HEROES, x.hero); return `<div class="panel line tier-${h.tier}"><img class="line__art stage" src="${h.src}" alt=""><div class="line__text"><b><i class="dot${x.online ? ' is-on' : ''}" title="${x.online ? 'Đang chơi' : 'Vắng mặt'}"></i>${esc(x.name)}</b><span class="muted">${sub || `Hệ ${h.el}, cấp ${x.level}`}</span></div>${right}</div>`; };
  const btn = (a, id, label, off) => `<button class="buy" data-act="${a}" data-arg="${id}"${off ? ' disabled' : ''}>${label}</button>`;

  const ago = (t) => { const m = Math.floor((Date.now() - t) / 60e3); return m < 1 ? 'Vừa xong' : m < 60 ? m + ' phút' : m < 1440 ? Math.floor(m / 60) + ' giờ' : Math.floor(m / 1440) + ' ngày'; };
  const QUICK = ['Chào bạn!', 'Đi săn tinh thể không?', 'Ghé nhà mình chơi nhé', 'Đấu một trận nào', 'Cảm ơn nhé ❤️'];

  function list(s) {
    const d = s.data;
    if (s.tab === 'talks') return d.talks.length ? d.talks.map((x) => `<button class="panel convo${x.unread ? ' is-new' : ''}" data-act="chat" data-arg="${x.id}"><img class="line__art stage tier-${DM.byId(DM.HEROES, x.hero).tier}" src="${DM.byId(DM.HEROES, x.hero).src}" alt=""><span class="line__text"><b><i class="dot${x.online ? ' is-on' : ''}"></i>${esc(x.name)}</b><span class="muted">${esc(x.last)}</span></span><span class="convo__side">${ago(x.at)}${x.unread ? '<i class="badge">Mới</i>' : ''}</span></button>`).join('') : '<div class="panel board__empty">Chưa có tin nhắn. Ra thế giới gặp bạn mới nhé.<a class="btn-gold" href="#/ban-do">Ra thế giới</a></div>';
    if (s.tab === 'more') return `<button class="btn-blue" data-act="mute">${d.mute ? 'Bật lại tin nhắn' : 'Tắt tin nhắn từ mọi người'}</button><h2 class="team__title">Đang chặn</h2>${d.blocks.map((x) => line(x, btn('unblock', x.id, 'Bỏ chặn'))).join('') || '<div class="muted">Bạn chưa chặn ai.</div>'}`;
    return `${d.asks.length ? `<h2 class="team__title">Lời mời (${d.asks.length})</h2>${d.asks.map((x) => line(x, btn('accept', x.id, 'Nhận') + btn('deny', x.id, 'Bỏ'))).join('')}` : ''}
      <h2 class="team__title">Bạn bè (${d.friends.length})</h2>${d.friends.map((x) => line(x, btn('visit', x.id, '🏠 Ghé') + btn('chat', x.id, '💬'))).join('') || '<div class="panel board__empty">Chưa có bạn nào.<a class="btn-gold" href="#/ban-do">Ra thế giới</a></div>'}`;
  }

  function visit(s) {
    const { who, farm } = s.home;
    return `${header(esc(who.name), '<button class="btn-teal btn-teal--small" data-act="leave">Ra về</button>')}
      ${scroll(`<div class="farm-stage"><div class="g3-host g3-host--visit" data-key="g3" data-own="1"></div><div class="stick stick--farm" data-key="stick" data-own="1" aria-label="Cần điều khiển"><i></i></div></div><div class="stack">${note(s)}<div class="muted">Bạn đang ở nhà của ${esc(who.name)}, đi dạo thoải mái nhé.</div><div class="panel wd">${DM.lookView(who)}</div>
        <div class="panel fee">${row('🏠 Nhà', `cấp ${farm.house ? farm.house.lv : 1}`)}${row('🐔 Gà trong chuồng', `${farm.hens}/${farm.coops}`)}</div>
        <div class="duo">${who.friend ? '<button class="btn-blue" data-act="unfriend">Hủy kết bạn</button>' : `<button class="btn-gold" data-act="ask"${who.asked ? ' disabled' : ''}>${who.asked ? 'Đã gửi lời mời' : 'Kết bạn'}</button>`}<button class="btn-blue" data-act="chat" data-arg="${who.id}">💬 Nhắn tin</button><button class="btn-reject" data-act="report">Báo cáo</button><button class="btn-reject" data-act="block">Chặn</button></div>
      </div>`, 'scroll--full')}`;
  }

  // Khung trò chuyện: gộp theo ngày và theo người, giờ chỉ ghi ở tin cuối mỗi cụm.
  const dayOf = (t) => new Date(t).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }), clock = (t) => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  function bubbles(s) {
    const l = s.chat || [];
    return l.map((m, i) => { const p = l[i - 1], q = l[i + 1], day = !p || dayOf(p.at) !== dayOf(m.at), end = !q || q.mine !== m.mine || q.at - m.at > 5 * 60e3 || dayOf(q.at) !== dayOf(m.at);
      return `${day ? `<div class="chat__day">${dayOf(m.at)}</div>` : ''}<div class="msg${m.mine ? ' is-mine' : ''}${end ? ' is-end' : ''}"><p>${esc(m.text)}</p>${end ? `<small>${clock(m.at)}</small>` : ''}</div>`; }).join('');
  }
  const talk = (s) => { const w = s.to, h = DM.byId(DM.HEROES, w.hero); return `<header class="chat__top"><button class="icon-btn" data-act="leave" aria-label="Quay lại">‹</button><img class="line__art stage tier-${h.tier}" src="${DM.m3.face(w.hero, w.look).src}" alt=""><div class="line__text"><b>${esc(w.name)}</b><span class="muted"><i class="dot${w.online ? ' is-on' : ''}"></i>${w.online ? 'Đang chơi' : 'Vắng mặt'}, cấp ${w.level}</span></div><button class="btn-teal btn-teal--small" data-act="visit" data-arg="${w.id}">🏠 Ghé nhà</button></header>
    <div class="talk" data-key="talk">${note(s)}${bubbles(s) || `<div class="chat__empty">Chưa có tin nào.<br>Gửi lời chào ${esc(w.name)} đi nào!</div>`}</div>
    <div class="chat__foot"><div class="chips">${QUICK.map((q, i) => `<button data-act="quick" data-arg="${i}">${q}</button>`).join('')}</div>
      <div class="say"><input data-input="type" value="${esc(s.text)}" maxlength="200" enterkeyhint="send" placeholder="Nhắn cho ${esc(w.name)}" aria-label="Tin nhắn"><button class="btn-gold btn-gold--small" data-act="say"${s.text.trim() && !s.busy ? '' : ' disabled'}>Gửi</button></div></div>`; };

  const near = () => { const el = document.querySelector('.talk'); return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 80; };
  const down = () => { const el = document.querySelector('.talk'); if (el) el.scrollTop = 1e6; };
  const open = {
    async chat(ctx, id) { const c = await net.send('look', { do: 'card', id }); if (!c.card) return ctx.set((s) => ({ note: c.error, bad: true, n: s.n + 1 })); ctx.set({ to: c.card, home: null, chat: [], text: '', note: '' }); await quiet(ctx); down(); const el = document.querySelector('.say input'); if (el) el.onkeydown = (e) => { if (e.key === 'Enter') ctx.def.actions.say(ctx); }; },
    async visit(ctx, id) { const r = await net.send('look', { do: 'visit', id }); ctx.set((s) => (r.visit ? { home: r.visit, who: r.visit.who, to: null, note: '' } : { note: r.error, bad: true, n: s.n + 1 })); const el = document.querySelector('.g3-host--visit'); if (r.visit && el && !el.childElementCount) { const v = DM.farm3d(el, { own: false, name: esc(r.visit.who.name) }); v.set(r.visit.farm); DM.ui.stick(document.querySelector('.stick'), () => v.stick); } }
  };
  async function again(ctx) { const id = ctx.state.home && ctx.state.home.who.id; if (id) { const r = await net.send('look', { do: 'visit', id }); ctx.set(r.visit ? { home: r.visit, who: r.visit.who } : { home: null, who: null }); } }

  DM.screen('ban-be', {
    title: 'Bạn bè',
    state: () => ({ tab: /muc=talks/.test(location.hash) ? 'talks' : 'friends', data: null, to: null, home: null, who: null, chat: [], text: '', why: null, busy: false, note: '', bad: false, n: 0, off: false }),
    async enter(ctx) {
      timer = setInterval(() => { if (!ctx.state.busy && !ctx.state.home) quiet(ctx); }, 4000);
      await quiet(ctx);
      const q = new URLSearchParams(location.hash.split('?')[1] || '');
      if (q.get('chat')) open.chat(ctx, q.get('chat')); else if (q.get('visit')) open.visit(ctx, q.get('visit'));
    },
    leave() { clearInterval(timer); },
    actions: {
      tab: (ctx, tab) => ctx.set({ tab, note: '' }),
      ...open,
      leave: (ctx) => ctx.set({ to: null, home: null, who: null, note: '' }),
      accept: act('accept'), deny: act('deny'), unblock: act('unblock'), mute: act('mute'),
      ask: async (ctx) => { await act('ask')(ctx); again(ctx); },
      unfriend: async (ctx) => { await act('unfriend')(ctx); again(ctx); },
      block: async (ctx) => { if (await act('block')(ctx)) ctx.set({ home: null, who: null, to: null }); },
      report: (ctx) => ctx.set({ why: '' }),
      why: (ctx, why) => ctx.set({ why }),
      close: (ctx) => ctx.set({ why: null }),
      ok: (ctx) => run(ctx, 'social', { do: 'report', id: ctx.state.who.id, why: ctx.state.why }, (r) => ({ ...pick(r), why: null })),
      type: (ctx, text) => ctx.set({ text }),
      quick: (ctx, i) => ctx.set({ text: QUICK[i] }),
      async say(ctx) { const text = ctx.state.text; if (text.trim() && (await run(ctx, 'social', { do: 'say', id: ctx.state.to.id, text }, (r) => ({ ...pick(r), ...(r.error ? {} : { text: '' }) })))) down(); }
    },
    view: (s) => (s.home ? `<div data-key="home">${visit(s)}</div>` : s.to ? `<div data-key="talk">${talk(s)}</div>` : `<div data-key="list">
      ${header('Bạn bè', back())}
      ${scroll(`<div class="stack">${tabs('tab', [['friends', `Bạn bè${s.data && s.data.asks.length ? ` (${s.data.asks.length} mời)` : ''}`], ['talks', `Tin nhắn${s.data && s.data.talks.some((x) => x.unread) ? ' 🔴' : ''}`], ['more', 'Cài đặt']], s.tab, 'tabs--3')}${note(s)}${s.data ? list(s) : `<div class="panel board__empty">${s.off ? 'Cần nối máy chủ.' : 'Đang tải…'}</div>`}</div>`)}
      ${nav('ban-be')}</div>`) + (s.why !== null ? sheet('Báo cáo người chơi', `<label class="field">Lý do<input data-input="why" value="${esc(s.why)}" maxlength="200" placeholder="Ví dụ: spam, lời lẽ xấu"></label>`, 'Gửi báo cáo', { busy: s.busy, off: !s.why.trim() }) : '')
  });
})();
