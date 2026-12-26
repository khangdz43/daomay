// Dẫn đường cho người mới: dải nhắc việc, nút nhận quà, bảng quà, lời giới thiệu khi vào màn mới, lời báo tính năng còn khóa.
// Vẽ chung cho mọi màn (app.js gọi DM.ui.guide sau mỗi lần vẽ).
(() => {
  const J = DM.jr, U = DM.ui, { num, gem } = U, G = DM.gear, acct = () => DM.net.acct();

  // Không có máy chủ thì không nhận quà được, nên cũng không khóa gì.
  DM.can = (f) => DM.net.online() === false || J.has(acct(), f);

  // Lần đầu vào mỗi màn: ba dòng ngắn, bấm một lần là xong.
  const COACH = {
    'trang-bi': ['👕 Trang bị', ['Chạm vào một món trong Kho đồ rồi bấm Mặc vào.', 'Mỗi món cộng % máu, sức đánh hoặc giúp nông trại.', 'Gom món trùng tên để nâng sao.']],
    'cua-hang': ['🛍️ Cửa hàng', [DM.HUB ? 'Mọi thứ ở đây đều mua bằng Hub.' : 'H dùng mở trứng và mua anh hùng. Xu mua mọi thứ còn lại.', 'Bạn đang có vé mở trứng miễn phí.', 'Mục Quần áo cho mặc thử trước khi mua.']],
    'doi-hinh': ['🐾 Đội hình', ['Pet đi cùng cộng chỉ số và đánh giúp bạn.', 'Mỗi trận pet mất 10 năng lượng, nhớ cho ăn.', 'Lên cấp tốn một ít xu và lương thực.']],
    'suu-tap': ['📖 Bộ sưu tập', ['12 con giáp, mỗi con có 5 độ hiếm.', 'Đặt tay vào thẻ để xem thông số.', 'Bấm vào thẻ đang có để nâng cấp.']],
    vuon: ['🌱 Nông trại', ['Kéo vòng tròn hoặc chạm xuống đất để đi.', 'Lại gần ô đất, chuồng, ao hay nhà thì nút việc sẽ hiện ra.', 'Nông sản nuôi pet, nuôi gà hoặc bán ở Chợ.']],
    'ban-do': ['🌏 Thế giới', ['Đây là nơi gặp người chơi khác.', 'Bấm 💬 để trò chuyện, bấm tên để kết bạn hoặc ghé nhà.', 'Tinh thể rơi khắp đảo lúc 4, 12 và 22 giờ.']],
    'dau-truong': ['🥊 Đấu P2P', ['Anh hùng tự đánh. Địch gồng chiêu thì bấm Đỡ.', 'Mỗi anh hùng có 5 kỹ năng, xem ở nút 5 kỹ năng.', 'Bận tay thì bật Tự đánh.']],
    'cho-p2p': ['🏪 Chợ P2P', ['Mua bán với người chơi khác bằng xu.', 'Người bán trả phí, chơi càng lâu phí nông sản càng thấp.', 'Thiếu tinh thể thì đăng mua ở đây.']]
  };
  // Màn nào có chỗ để đặt thanh nhắc việc.
  const BAR = ['cua-hang', 'cho-p2p', 'suu-tap', 'vi', 'vuon', 'ban-do', 'trang-bi', 'doi-hinh', 'su-kien', 'bxh'];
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
  // Bấm vào nơi chưa mở: nói nơi đó có gì, cách mở, và cho mở luôn nếu không muốn đợi.
  const WHAT = { 'trang-bi': 'Mặc quần áo, vũ khí để anh hùng khỏe hơn.', 'cua-hang': 'Mua trứng, pet, quần áo và anh hùng.', 'mo-trung': 'Mở trứng ra pet ngẫu nhiên.', vi: DM.HUB ? 'Xem số Hub và lịch sử của bạn.' : 'Xem số H, xu và lịch sử của bạn.', 'suu-tap': 'Xem mọi pet, anh hùng và đồ đã có.', vuon: 'Trồng cây, nuôi gà, thả cá để có đồ ăn cho pet hoặc đem bán.', ga: 'Nuôi gà lấy trứng.', ao: 'Thả cá rồi vớt lên cho pet ăn hoặc bán.', nha: 'Nhà cấp cao giúp mọi thứ lớn nhanh hơn.', 'ban-do': 'Đi dạo, gặp người chơi khác và săn tinh thể.', 'ban-be': 'Kết bạn, nhắn tin và ghé nhà nhau.', 'dau-truong': 'Tìm đối thủ ngang sức, thắng để lên hạng.', bxh: 'Xem ai đang đứng đầu.', 'cho-p2p': 'Mua bán đồ với người chơi khác bằng xu.' };
  const locked = (ctx, f) => { DM.sound.play('tap'); ctx.set({ lockFor: f, more: false }); };
  function lockSheet(f, busy) {
    const s = J.STEPS[J.opener(f)], now = J.step(acct()), more = J.opener(f) - acct().jr.i, market = f === 'cho-p2p';
    return `<div class="sheet" data-key="lock-sheet"><div class="panel sheet__box rise"><h2>${J.FEATURES[f]}</h2><div style="text-align: center">${WHAT[f] || ''}</div>
      <div class="jr-next"><span class="muted">Tự mở khi xong việc ${J.opener(f) + 1}${more > 0 ? `, còn ${more + 1} việc nữa` : ''}</span><b>${s.icon} ${s.title}</b></div>
      ${market ? '<div class="muted" style="text-align: center">Riêng Chợ phải làm đủ việc mới mở, để không ai lập nhiều tài khoản chỉ để chuyển đồ.</div>' : `<button class="btn-gold" data-act="lockOpen"${busy ? ' disabled' : ''}>${busy ? 'Đang mở…' : 'Mở ngay'}</button><div class="muted" style="text-align: center">Mở luôn mọi nơi khác, trừ Chợ. Quà từng việc vẫn còn nguyên.</div>`}
      ${now ? `<button class="${market ? 'btn-gold' : 'btn-blue'}" data-act="lockTask">Làm việc đang chờ</button>` : ''}<button class="jr-later" data-act="lockShut">Đóng</button></div></div>`;
  }
  async function lockOpen(ctx) {
    const f = ctx.state.lockFor; if (!f || taking) return;
    taking = true; ctx.set({ lockBusy: true });
    const r = await DM.net.send('jr', { do: 'all' }); taking = false;
    DM.sound.play(r.error ? 'whiff' : 'fusion'); ctx.set({ lockFor: '', lockBusy: false, lockNote: r.error || '' });
    if (r.error) return quiet(ctx);
    if (location.hash.replace(/^#\//, '').split('?')[0] !== f && DM.can(f) && !['ga', 'ao', 'nha'].includes(f)) DM.go(f);
  }
  function go(ctx, to) {
    ctx.set({ gift: null });
    if (!to) return;
    if (location.hash.replace(/^#\//, '').split('?')[0] !== to.split('?')[0]) DM.go(to); else if (ctx.state.ui === 'end') DM.reopen(); // đang ở bảng kết quả tháp thì mở lượt mới
  }
  // Nhận quà nhiệm vụ ngày và sự kiện, dùng chung bảng quà.
  async function gain(ctx, body) { if (taking) return; taking = true; const r = await DM.net.send('nv', body); taking = false; DM.sound.play(r.error ? 'whiff' : 'fusion'); ctx.set(r.error ? { lockNote: r.error } : { gift: { ...r.note, stay: true } }); if (r.error) quiet(ctx); }
  Object.assign(U.acts, {
    nvClaim: (ctx, id) => gain(ctx, { do: 'nv', id }), skClaim: (ctx, i) => gain(ctx, { do: 'sk', i: Number(i) }),
    jrClaim: (ctx, what) => { const s = J.step(acct()); return take(ctx, what ? { do: what } : { do: 'claim', id: s && s.id }); },
    jrGo: go, jrLock: locked, lockOpen, lockShut: (ctx) => ctx.set({ lockFor: '' }), lockTask: (ctx) => { const s = J.step(acct()); ctx.set({ lockFor: '' }); if (s) go(ctx, s.go); },
    // Bấm thanh nhắc việc: đúng màn rồi thì xem lại cách làm, chưa đúng thì đưa tới nơi.
    jrShow: (ctx) => { const s = J.step(acct()); if (!s) return; if (s.go.split('?')[0] === ctx.path && COACH[ctx.path]) ctx.set({ coach: ctx.path }); else DM.go(s.go); },
    aoOk: (ctx) => { mark('h-ao'); ctx.set({}); },
    coachOk: (ctx) => { mark(ctx.path); ctx.set({ coach: '' }); }
  });

  /* ---------- Lớp phủ chung ---------- */
  const inFight = (ctx) => ctx.path === 'chon-tuong' || (ctx.path === 'leo-thap' && ['fight', 'pick'].includes(ctx.state.ui)) || (ctx.path === 'dau-truong' && ['fight', 'search'].includes(ctx.state.ui));
  // Bản thử nghiệm trong HubPi: nói rõ một lần H là Hub ảo, trước khi chơi.
  const fakeHub = () => `<div class="sheet jr-pop" data-key="h-ao"><div class="panel jr-pop__box rise"><h2>Hub trong game là Hub ảo</h2><ul class="jr-coach">
    <li>Đảo Mây đang <b class="gold">chơi thử</b>. Bạn được tặng <b class="gold">10.000 Hub ảo</b> để chơi thoải mái.</li>
    <li>Đây <b class="gold">không phải Hub thật</b>: không nằm trong Ví Hub và không rút ra được.</li>
    <li>Khi mở chính thức, H trong game mới lấy từ <b class="gold">Ví Hub</b> của bạn.</li></ul><button class="btn-gold" data-act="aoOk">Đã hiểu</button></div></div>`;
  function guide(ctx) {
    const s = ctx.state, a = acct(), step = J.step(a), fight = inFight(ctx);
    if (DM.HUB && !seen().includes('h-ao') && (!fight || ctx.path === 'chon-tuong')) return fakeHub();
    if (s.gift && !fight) return popup(s.gift);
    if (s.lockFor && !fight) return lockSheet(s.lockFor, s.lockBusy);
    const c = s.coach && COACH[s.coach];
    if (c) return `<div class="sheet jr-pop" data-key="coach"><div class="panel jr-pop__box rise"><h2>${c[0]}</h2><ul class="jr-coach">${c[1].map((t) => `<li>${t}</li>`).join('')}</ul>${step && step.go.split('?')[0] === ctx.path ? `<div class="jr-next"><span class="muted">Việc của bạn</span><b>${step.icon} ${step.title}</b><span class="muted">${step.hint}</span></div>` : ''}<button class="btn-gold" data-act="coachOk">Đã hiểu</button></div></div>`;
    const lock = s.lockNote ? `<div class="jr-lock" role="status" data-key="lock">${U.esc(s.lockNote)}</div>` : '';
    if (!step || a.needHero || fight || ['dao', 'nhiem-vu', 'hanh-trinh'].includes(ctx.path) || DM.net.online() === false) return lock;
    if (J.ready(a)) return `<button class="jr-ready" data-key="jr-ready" data-act="jrClaim"><span>✅</span><b>${step.title}</b><em>Nhận quà</em></button>${lock}`;
    if (!BAR.includes(ctx.path)) return lock;
    const here = step.go.split('?')[0] === ctx.path;
    return `<button class="jr-strip" data-key="jr-strip" data-act="jrShow"><span>${step.icon}</span><b><small>Việc của bạn${step.need > 1 ? ` · ${J.count(a, step)}/${step.need}` : ''}</small>${step.title}</b><em>${here ? 'Cách làm' : 'Tới đó'}</em></button>${lock}`;
  }

  // Thẻ việc đang làm, nằm đầu màn Nhiệm vụ.
  // big: người mới tinh chỉ có một việc, nút to và nhấp nháy.
  function goalCard(big = false) {
    const a = acct(), s = J.step(a); if (!s) return '';
    const n = J.count(a, s), ok = J.ready(a);
    return `<div class="panel goal jr-goal${ok ? ' is-ready' : ''}${big ? ' jr-goal--big' : ''}">
      <a class="goal__icon" href="#/hanh-trinh" aria-label="Xem cả Hành trình">${s.icon}</a>
      <a class="goal__info" href="#/hanh-trinh"><small>Việc ${a.jr.i + 1}/${J.STEPS.length}</small><div class="strong">${s.title}</div>
        ${s.need > 1 ? `<div class="goal__bar"><div style="width: ${(n / s.need) * 100}%"></div></div>` : ''}<span class="jr-goal__gift">${chips(s.gift, 3)}</span></a>
      ${ok ? '<button class="btn-gold btn-gold--small" data-act="jrClaim">Nhận quà</button>' : `<a class="btn-gold btn-gold--small" href="#/${s.go}">Làm ngay</a>`}</div>`;
  }

  Object.assign(U, { guide, jrVisit: visit, jrNew: isNew, jrChips: chips, jrItems: items, goalCard });
})();
