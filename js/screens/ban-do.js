// Thế giới 3D: đi lại, gặp gỡ, nói chuyện, ghé nhà nhau, săn tinh thể. Cảnh vẽ ở js/lang-3d.js; vị trí và tinh thể do máy chủ quyết định.
(() => {
  const { net, gear: G, land: L } = DM, { back, gem, esc, left, sheet, stars, run, note, gearArt, num } = DM.ui;
  const QUICK = ['👋 Chào cả nhà!', '😂', '❤️', '👍', 'Đi săn không?', 'Vào đấu nào!'];
  let timer = 0, busy = false, scene = null, picking = false, heard = 0;
  // Lời nói mới nhận gộp vào khung chat, bỏ câu trùng và chỉ giữ 40 câu gần nhất.
  const hear = (ctx, m) => { const fresh = (m && m.talk || []).filter((x) => x.n > heard); if (!fresh.length) return; heard = fresh[fresh.length - 1].n; const el = document.querySelector('.wchat__list'), stay = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 60; ctx.set((s) => ({ talk: [...s.talk, ...fresh].slice(-40), miss: s.chat ? 0 : s.miss + fresh.filter((x) => !x.mine).length })); if (stay) down(); };
  const down = () => { const el = document.querySelector('.wchat__list'); if (el) el.scrollTop = 1e6; };

  const seen = (m) => ({ online: m.online, hunt: m.hunt, ch: m.ch, chans: m.chans });
  async function beat(ctx) {
    if (busy) return;
    busy = true;
    const p = scene && scene.pos(), at = p && { x: L.unit(p.x), y: L.unit(p.z) }, r = await net.send('map', { do: 'move', since: heard, ...at });
    busy = false;
    if (!r.map) return ctx.set({ off: true });
    if (scene) scene.sync(r.map, p);
    hear(ctx, r.map);
    const key = [r.map.online, r.map.ch, JSON.stringify(r.map.chans), r.map.hunt.open, r.map.hunt.items.length, Math.floor(r.map.hunt.now / 20e3), JSON.stringify(r.map.hunt.got)].join();
    if (key !== ctx.state.key || ctx.state.off) ctx.set({ ...seen(r.map), key, off: false });
  }
  async function pick(ctx, id) {
    if (picking) return;
    picking = true; await beat(ctx);
    const r = await net.send('map', { do: 'pick', id }); picking = false;
    DM.sound.play(r.error ? 'whiff' : 'boon');
    if (r.map && scene) scene.sync(r.map);
    ctx.set((s) => ({ ...(r.map ? seen(r.map) : {}), note: r.error || r.note, bad: !!r.error, n: s.n + 1 })); fade(ctx);
  }
  let fading = 0;
  const fade = (ctx) => { clearTimeout(fading); fading = setTimeout(() => ctx.set({ note: '' }), 2600); };
  async function talk(ctx, text) {
    if (!text.trim()) return;
    const r = await net.send('map', { do: 'say', since: heard, text });
    if (r.map && scene) scene.sync(r.map);
    if (r.map) { hear(ctx, r.map); down(); }
    ctx.set((s) => (r.error ? { note: r.error, bad: true, n: s.n + 1 } : { text: '', note: '' })); if (r.error) fade(ctx);
  }

  // Thẻ công khai của người chơi khác: có tên đồ và sao, không có chỉ số.
  DM.lookView = (w) => `
    <div class="look"><img src="${DM.m3.face(w.hero, w.look).src}" alt=""><img src="${DM.account.info(w.pet).src}" alt="">
      <div><b class="gold">Hệ ${DM.account.info(w.hero).el}, cấp ${w.level}</b><div>${DM.account.info(w.pet).name} <span class="tier-text ${DM.ui.tierClass(w.petTier)}">${DM.tierName(w.petTier)}</span> cấp ${w.petLv} ${stars(w.star)}</div><div class="muted">Hạng ${w.tier}${w.online ? `, đang ở thế giới${w.ch ? `, kênh ${w.ch}` : ''}` : ''}, nhà cấp ${w.house || 1}</div></div></div>
    <div class="slots slots--view">${G.SLOTS.map((x) => { const g = w.gear.find((q) => q.slot === x.id); return `<div class="slot ${g ? 'tier-' + g.tier.toLowerCase() : 'is-empty'}" style="text-align: center">${g ? `${gearArt(`${x.id}-${w.look[x.id]}`)}${esc(g.name)}<br>${stars(g.star)}` : `<span class="emo">${x.icon}</span>Trống`}</div>`; }).join('')}</div>`;

  function hunt(h) {
    const clock = (x) => new Date(x + 7 * 3600e3).toISOString().slice(11, 16), mine = Object.entries(h.cap).map(([k, n]) => `${gem(k, 13)} ${h.got[k] || 0}/${n}`).join(' ');
    return h.open ? `<b>Đang săn!</b> Còn ${left(h.to - h.now)}, ${h.items.length} viên<br>${mine}` : `<b>Săn tinh thể</b> ${clock(h.from)}<br>Mở sau ${left(h.from - h.now)}`;
  }

  DM.screen('ban-do', {
    title: 'Thế giới',
    state: () => ({ hunt: null, online: 0, ch: 0, chans: [], pickCh: false, key: '', near: null, who: null, chat: false, talk: [], miss: 0, text: '', busy: false, note: '', bad: false, n: 0, off: false }),
    enter(ctx) {
      busy = picking = false; heard = 0;
      scene = DM.village(document.querySelector('[data-key="g3"]'), { onNear: (p) => ctx.set({ near: p && p.id }), onGem: (id) => pick(ctx, id) });
      scene.mini(document.querySelector('.mini')); DM.ui.stick(document.querySelector('.stick'), () => scene && scene.stick);
      beat(ctx); timer = setInterval(() => beat(ctx), 450);
    },
    leave() { clearInterval(timer); clearTimeout(fading); scene = null; },
    actions: {
      walk(ctx, id) { const p = L.PLACES.find((x) => x.id === id), me = scene.pos(); if (!me) return; const d = Math.hypot(me.x - p.x, me.z - p.z) || 1; scene.go(p.x + (me.x - p.x) / d * 4, p.z + (me.z - p.z) / d * 4); },
      async who(ctx, id) { const r = await net.send('look', { do: 'card', id }); ctx.set(r.card ? { who: r.card } : { note: r.error, bad: true, n: ctx.state.n + 1 }); },
      close: (ctx) => ctx.set({ who: null, pickCh: false }),
      chans: (ctx) => ctx.set({ pickCh: true }),
      join: async (ctx, ch) => { await run(ctx, 'map', { do: 'kenh', ch: Number(ch) }, (r) => { if (r.map && scene) scene.sync(r.map); return { pickCh: false, ...(r.map ? seen(r.map) : {}) }; }); fade(ctx); },
      add: (ctx) => run(ctx, 'social', { do: 'ask', id: ctx.state.who.id }, () => ({ who: null })),
      chat: (ctx) => { ctx.set((s) => ({ chat: !s.chat, miss: 0 })); down(); const el = document.querySelector('.wchat input'); if (el) { el.onkeydown = (e) => { if (e.key === 'Enter') talk(ctx, ctx.state.text); }; } },
      type: (ctx, text) => ctx.set({ text }),
      say: (ctx) => talk(ctx, ctx.state.text),
      quick: (ctx, i) => talk(ctx, QUICK[i])
    },
    view(s) {
      const near = s.near && L.PLACES.find((p) => p.id === s.near);
      return `
        <div class="g3-host g3-host--world" data-key="g3" data-own="1"></div>
        <canvas class="mini" data-key="mini" data-own="1" width="208" height="208" aria-label="Bản đồ nhỏ"></canvas>
        <div class="stick" data-key="stick" data-own="1" aria-label="Cần điều khiển"><i></i></div>
        <div class="world-top"><button class="balance balance--ch" data-act="chans" aria-label="Đổi kênh">🟢 Kênh ${s.ch || 1} · ${(s.chans.find((c) => c.ch === s.ch) || { n: 1 }).n} người ▾</button>${back()}</div>
        <div class="hunt">${s.hunt ? hunt(s.hunt) : s.off ? 'Thế giới cần nối máy chủ.' : 'Đang ra thế giới…'}</div>
        <div class="world-note">${note(s)}</div>
        <button class="icon-btn world-chat" data-act="chat" aria-label="Nói chuyện">💬${s.miss ? `<b>${s.miss > 9 ? '9+' : s.miss}</b>` : ''}</button>
        ${s.chat ? '' : `<button class="feed" data-act="chat" aria-label="Mở khung chat">${s.talk.filter((m) => Date.now() - m.at < 45e3).slice(-3).map((m) => `<span><b>${m.mine ? 'Bạn' : esc(m.name)}</b> ${esc(m.text)}</span>`).join('')}</button>`}
        <div class="world-go">${near && !DM.can(near.id) ? `<button class="btn-blue" data-act="jrLock" data-arg="${near.id}">🔒 ${near.name}</button>` : near ? `<a class="btn-gold btn-gold--small" href="#/${near.id}">${near.icon} ${near.go}</a>` : ''}</div>
        <section class="wchat"${s.chat ? '' : ' hidden'} aria-label="Khung chat thế giới">
          <header><b>💬 Thế giới</b><span class="muted">Kênh ${s.ch || 1}</span><a href="#/ban-be?muc=talks">Tin nhắn riêng</a><button data-act="chat" aria-label="Thu gọn">✕</button></header>
          <div class="wchat__list" data-key="wlist">${s.talk.map((m, i) => { const same = i && s.talk[i - 1].id === m.id; return `<div class="msg${m.mine ? ' is-mine' : ''}">${same || m.mine ? '' : `<button data-act="who" data-arg="${m.id}">${esc(m.name)}</button>`}<p>${esc(m.text)}</p></div>`; }).join('') || '<div class="muted">Chưa ai nói gì. Chào mọi người trước nhé!</div>'}</div>
          <div class="chips">${QUICK.map((q, i) => `<button data-act="quick" data-arg="${i}">${q}</button>`).join('')}</div>
          <div class="wchat__say"><input data-input="type" value="${esc(s.text)}" maxlength="80" enterkeyhint="send" placeholder="Nói với mọi người trong kênh" aria-label="Lời nói"><button class="btn-gold btn-gold--small" data-act="say"${s.text.trim() ? '' : ' disabled'}>Gửi</button></div></section>
        ${DM.ui.nav('ban-do')}
        ${s.who ? sheet(esc(s.who.name), `${DM.lookView(s.who)}<div class="duo"><a class="btn-teal" href="#/ban-be?chat=${s.who.id}">💬 Nhắn tin</a><a class="btn-teal" href="#/ban-be?visit=${s.who.id}">🌱 Ghé nông trại</a></div>`, s.who.friend || s.who.asked ? '' : 'Kết bạn', { busy: s.busy, act: 'add' }) : s.pickCh ? sheet('Chọn kênh', `<div class="muted">Đông người thì thế giới tự mở kênh mới. Muốn gặp bạn, hãy vào cùng kênh. Đang có ${s.online} người ở mọi kênh.</div>${s.chans.map((c) => `<div class="panel line"><div class="line__text"><b>Kênh ${c.ch}</b><span class="muted">${c.full ? 'Đã đầy' : c.n ? `${c.n} người` : 'Đang trống'}</span></div><button class="buy" data-act="join" data-arg="${c.ch}"${s.busy || c.full || c.ch === s.ch ? ' disabled' : ''}>${c.ch === s.ch ? 'Đang ở đây' : 'Sang'}</button></div>`).join('')}`, '') : ''}`;
    }
  });
})();
