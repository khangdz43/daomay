// Bản đồ 2D: đi lại, gặp người chơi khác, săn tinh thể. Vị trí và tinh thể đều do máy chủ quyết định.
(() => {
  const { net, gear: G } = DM, { header, back, balance, gem, esc, left, sheet, stars, thing, run, note } = DM.ui;
  const PLACES = [['vuon', '🌱 Vườn', 92, 172], ['leo-thap', '⚔️ Tháp Mây', 300, 176], ['cho-p2p', '🏪 Chợ', 84, 506], ['dau-truong', '🥊 Đấu trường', 306, 518], ['ban-be', '💬 Quảng trường', 195, 316]];
  let timer = 0, want = null, going = '', busy = false;

  async function beat(ctx) {
    if (busy) return;
    busy = true;
    const r = await net.send('map', { do: 'move', ...(want || {}) });
    busy = false;
    if (!r.map) return ctx.set({ off: true });
    ctx.set({ map: r.map, off: false });
    const it = going && r.map.hunt.items.find((x) => x.id === going);
    if (going && !it) going = '';
    if (it && Math.hypot(it.x - r.map.me.x, it.y - r.map.me.y) <= 44) { going = ''; run(ctx, 'map', { do: 'pick', id: it.id }, (q) => (q.map ? { map: q.map } : {})); }
  }
  const go = (ctx, x, y) => { want = { x, y }; beat(ctx); };

  // Thẻ công khai của người chơi khác: có tên đồ và sao, không có chỉ số.
  DM.lookView = (w) => `
    <div class="look"><img src="${DM.account.info(w.hero).src}" alt=""><img src="${DM.account.info(w.pet).src}" alt="">
      <div><b class="gold">Hệ ${DM.account.info(w.hero).el}, cấp ${w.level}</b><div>${DM.account.info(w.pet).name} cấp ${w.petLv} ${stars(w.star)}</div><div class="muted">Hạng ${w.tier}${w.online ? ', đang ở bản đồ' : ''}</div></div></div>
    <div class="slots">${G.SLOTS.map((x) => { const g = w.gear.find((q) => q.slot === x.id); return `<div class="slot ${g ? 'tier-' + g.tier.toLowerCase() : 'is-empty'}" style="text-align: center"><span class="emo">${x.icon}</span>${g ? `${esc(g.name.replace(x.name + ' ', ''))}<br>${stars(g.star)}` : 'Trống'}</div>`; }).join('')}</div>`;

  function hunt(m) {
    const h = m.hunt, t = h.now + (Date.now() - m.seen || 0), clock = (x) => new Date(x + 7 * 3600e3).toISOString().slice(11, 16);
    const mine = Object.entries(h.cap).map(([k, n]) => `${gem(k, 14)} ${h.got[k] || 0}/${n}`).join(' ');
    return `<div class="panel hunt"><b>${h.open ? 'Đang săn!' : 'Săn tinh thể'}</b> ${clock(h.from)} tới ${clock(h.to)} giờ Việt Nam (UTC+7)<br>
      ${h.open ? `Còn ${left(h.to - t)}, ${h.items.length} viên. Đã nhặt ${mine}` : `Mở sau ${left(h.from - t)}. Hằng ngày ${h.hours.map((x) => `${x} giờ`).join(', ')}`}</div>`;
  }

  DM.screen('ban-do', {
    title: 'Bản đồ',
    state: () => ({ map: null, who: null, busy: false, note: '', bad: false, n: 0, off: false }),
    enter(ctx) {
      want = null; going = '';
      beat(ctx); timer = setInterval(() => beat(ctx), 1000);
      ctx.tap = (e) => {
        const g = e.target.closest('.world__ground');
        if (!g) return;
        const b = g.getBoundingClientRect();
        going = ''; go(ctx, Math.round(((e.clientX - b.left) / b.width) * 390), Math.round(((e.clientY - b.top) / b.height) * 640));
      };
      document.getElementById('app').addEventListener('click', ctx.tap);
    },
    leave(ctx) { clearInterval(timer); document.getElementById('app').removeEventListener('click', ctx.tap); },
    actions: {
      gem(ctx, id) { const it = ctx.state.map.hunt.items.find((x) => x.id === id); if (it) { going = id; go(ctx, it.x, it.y); } },
      async who(ctx, id) { const r = await net.send('look', { do: 'card', id }); ctx.set(r.card ? { who: r.card } : { note: r.error, bad: true, n: ctx.state.n + 1 }); },
      close: (ctx) => ctx.set({ who: null }),
      add: (ctx) => run(ctx, 'social', { do: 'ask', id: ctx.state.who.id }, () => ({ who: null }))
    },
    view(s) {
      const m = s.map, me = net.acct() && net.team(), walker = (id, q, name, cls, act) => { const h = DM.byId(DM.HEROES, q.hero); return `<${act ? 'button' : 'div'} class="walker ${cls} tier-${h.tier}" data-key="w-${id}" style="transform: translate(${q.x}px, ${q.y}px)"${act ? ` data-act="who" data-arg="${id}"` : ''}><i class="aura"></i><img src="${h.src}" alt=""><span>${esc(name)}</span></${act ? 'button' : 'div'}>`; };
      return `
        ${header('Bản đồ', `<div class="tower-tools"><span class="balance" style="padding-left: 12px">🟢 ${m ? m.online : 0} online</span>${back()}</div>`)}
        <div class="world"><button class="world__ground" aria-label="Chạm để đi tới"></button>
          ${PLACES.map(([href, label, x, y]) => `<a class="place" href="#/${href}" style="left: ${x}px; top: ${y}px">${label}</a>`).join('')}
          ${m ? m.others.map((q) => walker(q.id, q, q.name, '', true)).join('') + walker('me', { ...m.me, hero: me.hero }, 'Bạn', 'is-me', false) + m.hunt.items.map((x) => `<button class="drop" data-key="g-${x.id}" data-act="gem" data-arg="${x.id}" style="left: ${x.x}px; top: ${x.y}px" aria-label="Nhặt tinh thể">${gem(x.k, 24)}</button>`).join('') : ''}
        </div>
        ${m ? hunt(m) : `<div class="panel hunt">${s.off ? 'Bản đồ cần nối máy chủ.' : 'Đang tới bản đồ…'}</div>`}
        ${s.note ? `<div style="position: absolute; left: 12px; right: 12px; top: 70px; z-index: 5">${note(s)}</div>` : ''}
        ${DM.ui.nav('ban-do')}
        ${s.who ? sheet(esc(s.who.name), `${DM.lookView(s.who)}<div class="duo"><a class="btn-teal" href="#/ban-be?chat=${s.who.id}">💬 Nhắn tin</a><a class="btn-teal" href="#/ban-be?visit=${s.who.id}">🏝️ Ghé đảo</a></div>`, s.who.friend || s.who.asked ? '' : 'Kết bạn', { busy: s.busy, act: 'add' }) : ''}`;
    }
  });
})();
