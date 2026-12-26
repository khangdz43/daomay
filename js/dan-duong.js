// Dẫn đường cho người mới: dải nhắc việc, nút nhận quà, bảng quà, lời giới thiệu khi vào màn mới, lời báo tính năng còn khóa.
// Vẽ chung cho mọi màn (app.js gọi DM.ui.guide sau mỗi lần vẽ).
(() => {
  const J = DM.jr, U = DM.ui, { num, gem } = U, G = DM.gear, acct = () => DM.net.acct();

  // Không có máy chủ thì không nhận quà được, nên cũng không khóa gì.
  DM.can = (f) => DM.net.online() === false || J.has(acct(), f);

  // Lần đầu vào mỗi màn: ba dòng ngắn, bấm một lần là xong.
  const COACH = {
    'trang-bi': ['👕 Trang bị', ['Bấm 2 lần vào món trong Kho đồ để mặc, bấm 2 lần nữa để tháo.', 'Mỗi món cộng % máu, sức đánh hoặc giúp nông trại.', 'Gom món trùng tên để nâng sao.']],
    'cua-hang': ['🛍️ Cửa hàng', ['H dùng mở trứng và mua anh hùng. Xu mua mọi thứ còn lại.', 'Bạn đang có vé mở trứng miễn phí.', 'Mục Quần áo cho mặc thử trước khi mua.']],
    'doi-hinh': ['🐾 Đội hình', ['Pet đi cùng cộng chỉ số và đánh giúp bạn.', 'Mỗi trận pet mất 10 năng lượng, nhớ cho ăn.', 'Lên cấp tốn một ít xu và lương thực.']],
    'suu-tap': ['📖 Bộ sưu tập', ['12 con giáp, mỗi con có 5 độ hiếm.', 'Đặt tay vào thẻ để xem thông số.', 'Bấm vào thẻ đang có để nâng cấp.']],
    vuon: ['🌱 Nông trại', ['Kéo vòng tròn hoặc chạm xuống đất để đi.', 'Lại gần ô đất, chuồng, ao hay nhà thì nút việc sẽ hiện ra.', 'Nông sản nuôi pet, nuôi gà hoặc bán ở Chợ.']],
    'ban-do': ['🌏 Thế giới', ['Đây là nơi gặp người chơi khác.', 'Bấm 💬 để trò chuyện, bấm tên để kết bạn hoặc ghé nhà.', 'Tinh thể rơi khắp đảo lúc 4, 12 và 22 giờ.']],
    'dau-truong': ['🥊 Đấu P2P', ['Anh hùng tự đánh. Địch gồng chiêu thì bấm Đỡ.', 'Mỗi anh hùng có 5 kỹ năng, xem ở nút 5 kỹ năng.', 'Bận tay thì bật Tự đánh.', 'Chưa có ai ngang điểm thì bạn gặp máy.']],
    'cho-p2p': ['🏪 Chợ P2P', ['Mua bán với người chơi khác bằng xu.', 'Người bán trả phí, chơi càng lâu phí nông sản càng thấp.', 'Thiếu tinh thể thì đăng mua ở đây.']]
  };
  const fresh = () => J.rookie(acct()), seen = () => DM.save.data.seen;
  const mark = (path) => { if (!seen().includes(path)) { seen().push(path); DM.save.store(); } };
  // Màn vừa mở mà chưa ghé lần nào: có chấm sáng để biết là mới.
  const isNew = (path) => fresh() && !!J.step(acct()) && J.opener(path) >= 0 && DM.can(path) && !seen().includes(path);
  function visit(ctx) {
    if (!fresh() || seen().includes(ctx.path)) return;
    if (COACH[ctx.path]) ctx.set({ coach: ctx.path }); else mark(ctx.path);
  }

  /* ---------- Quà ---------- */
  function items(g) {
    const hero = DM.net.team().hero, out = [];
    if (g.ve) out.push(['🥚', `${g.ve} vé mở trứng`]);
    for (const id of g.gear || []) { const real = id.replace('*', hero); out.push([U.gearArt(real), G.info(real).name]); }
    if (g.ga) out.push(['🐔', `${g.ga} con gà`]);
    if (g.xu) out.push(['💰', `${num(g.xu)} xu`]);
    if (g.exp) out.push(['✨', `${num(g.exp)} EXP`]);
    for (const [k, n] of Object.entries(g.cr || {})) out.push([gem(k, 24), `${n} tinh thể ${G.CRYSTALS.find((c) => c.id === k).name}`]);
    if (g.food) out.push(['🍅', `${g.food} mỗi loại nông sản`]);
    if (g.seed) out.push(['🌱', `${g.seed} hạt mỗi loại`]);
    return out;
  }
  const chips = (g, max = 9) => { const all = items(g); return `<span class="jr-chips">${all.slice(0, max).map(([i, t]) => `<i title="${t}">${i}<small>${t.match(/^[\d.]+/) || ''}</small></i>`).join('')}${all.length > max ? '<i>…</i>' : ''}</span>`; };

  function popup(got) {
    const next = J.step(acct()), g = got.gift;
    return `<div class="sheet jr-pop" data-key="jr-pop"><div class="panel jr-pop__box rise">
      <div class="jr-pop__rays"></div><small>${got.last ? 'Hoàn thành Hành trình!' : 'Nhận quà'}</small><h2>${got.title}</h2>
      <div class="jr-gifts">${items(g).map(([i, t], n) => `<div style="--i: ${n}"><b>${i}</b>${t}</div>`).join('')}</div>
      ${g.up ? `<div class="news">🎉 Anh hùng lên cấp ${DM.net.team().level}!</div>` : ''}
      ${got.open.length ? `<div class="jr-open"><b>🔓 Vừa mở</b>${got.open.map((f) => `<span>${J.FEATURES[f]}</span>`).join('')}</div>` : ''}
      ${got.last ? '<div class="muted">Bạn đã rành mọi thứ trên đảo. Từ giờ cứ 5 tầng tháp mới lại có một phần quà mốc.</div>' : ''}
      ${next && !got.stay ? `<div class="jr-next"><span class="muted">Việc tiếp theo</span><b>${next.icon} ${next.title}</b></div><button class="btn-gold" data-act="jrGo" data-arg="${next.go}">Làm ngay</button><button class="jr-later" data-act="jrGo">Để sau</button>` : '<button class="btn-gold" data-act="jrGo">Tuyệt vời</button>'}
    </div></div>`;
  }

  let taking = false, hush = 0;
  async function take(ctx, body) {
    if (taking) return;
    taking = true;
    const r = await DM.net.send('jr', body); taking = false;
    DM.sound.play(r.error ? 'whiff' : 'fusion');
    ctx.set(r.error ? { lockNote: r.error } : { gift: { ...r.note, stay: body.do !== 'claim' }, lockNote: '' });
    if (r.error) quiet(ctx);
  }
  const quiet = (ctx) => { clearTimeout(hush); hush = setTimeout(() => ctx.set({ lockNote: '' }), 3200); };
  const lockText = (f) => { const s = J.STEPS[J.opener(f)]; return s ? `🔒 ${J.FEATURES[f]} mở khi xong bước ${J.opener(f) + 1}: ${s.title}` : ''; };
  const locked = (ctx, f) => { DM.sound.play('whiff'); ctx.set({ lockNote: lockText(f) }); quiet(ctx); };
  function go(ctx, to) {
    ctx.set({ gift: null });
    if (!to) return;
    if (location.hash.replace(/^#\//, '').split('?')[0] !== to.split('?')[0]) location.hash = '#/' + to; else if (ctx.state.ui === 'end') DM.reopen(); // đang ở bảng kết quả tháp thì mở lượt mới
  }
  // Nhận quà nhiệm vụ ngày và sự kiện, dùng chung bảng quà.
  async function gain(ctx, body) { if (taking) return; taking = true; const r = await DM.net.send('nv', body); taking = false; DM.sound.play(r.error ? 'whiff' : 'fusion'); ctx.set(r.error ? { lockNote: r.error } : { gift: { ...r.note, stay: true } }); if (r.error) quiet(ctx); }
  Object.assign(U.acts, {
    nvClaim: (ctx, id) => gain(ctx, { do: 'nv', id }), skClaim: (ctx, i) => gain(ctx, { do: 'sk', i: Number(i) }),
    jrClaim: (ctx, what) => { const s = J.step(acct()); return take(ctx, what ? { do: what } : { do: 'claim', id: s && s.id }); },
    jrGo: go, jrLock: locked,
    coachOk: (ctx) => { mark(ctx.path); ctx.set({ coach: '' }); }
  });

  /* ---------- Lớp phủ chung ---------- */
  const inFight = (ctx) => ctx.path === 'chon-tuong' || (ctx.path === 'leo-thap' && ['fight', 'pick'].includes(ctx.state.ui)) || (ctx.path === 'dau-truong' && ['fight', 'search'].includes(ctx.state.ui));
  function guide(ctx) {
    const s = ctx.state, a = acct(), step = J.step(a), fight = inFight(ctx);
    if (s.gift && !fight) return popup(s.gift);
    const c = s.coach && COACH[s.coach];
    if (c) return `<div class="sheet jr-pop" data-key="coach"><div class="panel jr-pop__box rise"><h2>${c[0]}</h2><ul class="jr-coach">${c[1].map((t) => `<li>${t}</li>`).join('')}</ul>${step && step.go.split('?')[0] === ctx.path ? `<div class="jr-next"><span class="muted">Việc của bạn</span><b>${step.icon} ${step.title}</b><span class="muted">${step.hint}</span></div>` : ''}<button class="btn-gold" data-act="coachOk">Đã hiểu</button></div></div>`;
    const lock = s.lockNote ? `<div class="jr-lock" role="status" data-key="lock">${U.esc(s.lockNote)}</div>` : '';
    if (!step || a.needHero || fight || ctx.path === 'dao' || ctx.path === 'hanh-trinh' || DM.net.online() === false) return lock;
    if (J.ready(a)) return `<button class="jr-ready" data-key="jr-ready" data-act="jrClaim"><span>✅</span><b>${step.title}</b><em>Nhận quà</em></button>${lock}`;
    return `<div class="jr-strip" data-key="jr-strip">🎯 ${step.title}${step.need > 1 ? ` (${J.count(a, step)}/${step.need})` : ''}</div>${lock}`;
  }

  // Thẻ việc đang làm ở màn Đảo.
  function goalCard() {
    const a = acct(), s = J.step(a); if (!s) return '';
    const n = J.count(a, s), ok = J.ready(a);
    return `<div class="panel goal jr-goal${ok ? ' is-ready' : ''}">
      <a class="goal__icon" href="#/hanh-trinh" aria-label="Xem cả Hành trình">${s.icon}</a>
      <a class="goal__info" href="#/hanh-trinh"><small>Hành trình ${a.jr.i + 1}/${J.STEPS.length}: ${J.CHAPS[s.chap]}</small><div class="strong">${s.title}</div>
        ${s.need > 1 ? `<div class="goal__bar"><div style="width: ${(n / s.need) * 100}%"></div></div>` : ''}${chips(s.gift, 5)}</a>
      ${ok ? '<button class="btn-gold btn-gold--small" data-act="jrClaim">Nhận quà</button>' : `<a class="btn-gold btn-gold--small" href="#/${s.go}">Làm ngay</a>`}</div>`;
  }

  Object.assign(U, { guide, jrVisit: visit, jrNew: isNew, jrChips: chips, jrItems: items, goalCard, lockText });
})();
