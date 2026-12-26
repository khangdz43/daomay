// Ví: nạp H hoặc xu bằng Pi, đổi H sang xu, yêu cầu rút H ra Pi (người quản trị chuyển tay), lịch sử.
(() => {
  const { net, account: A } = DM, { header, nav, num, row, scroll, sheet, note, run, tabs, esc, when } = DM.ui;
  const RATE = DM.HUB_PER_PI, UNIT = { hub: 'H', xu: 'xu' }, ST = { wait: ['Chờ admin xử lý', 'waiting'], paid: ['Đã chuyển', 'done'], rejected: ['Bị từ chối', 'rejected'] };
  const pick = (r) => (r.wd ? { wd: r.wd, rule: r.rule, demo: r.demo, dep: r.dep, top: r.top } : {});
  const whole = (v) => Math.min(9999999, Math.floor(Number(String(v).replace(/\D/g, '')) || 0));
  const short = (x) => x.slice(0, 6) + '…' + x.slice(-6);

  const request = (w) => `<div class="panel wd" data-key="${w.no}">
    <div class="wd__top"><b>${w.no}</b><span class="status status--${w.sending ? 'sending' : ST[w.st][1]}">${ST[w.st][0]}</span></div>
    <div class="wd__top"><span>${num(w.h)} H</span><span class="wd__pi">${num(w.pi, 4)} Pi</span></div>
    <div class="muted">${when(w.at)}, ví ${short(w.addr)} ${w.demo ? '<span class="demo">DEMO</span>' : ''}</div>
    ${w.sending ? '<div class="muted">Quản trị viên đã nhận và đang chuyển Pi.</div>' : ''}
    ${w.tx ? `<code>Mã giao dịch: ${esc(w.tx)}</code>` : ''}${w.why ? `<div class="warn">${esc(w.why)}</div>` : ''}
    ${w.st === 'wait' && !w.sending ? `<button class="btn-reject" data-act="cancel" data-arg="${w.no}">Hủy, trả lại H</button>` : ''}</div>`;

  function out(s) {
    const a = net.acct(), free = A.free(a), fee = s.rule ? Math.ceil(s.h * s.rule.FEE * 100) / 100 : 0, bad = s.h < (s.rule ? s.rule.MIN : 100) || s.h > free || !s.addr.trim();
    return `<div class="panel withdraw"><h2>Rút H ra Pi</h2>
      ${s.demo ? '<div class="warn">Acc thử: yêu cầu chỉ là DEMO, không có Pi thật nào được chuyển.</div>' : ''}
      ${row('Rút được', `${num(free)} H`)}${a.promo ? `<div class="muted">${num(a.promo)} H được tặng chỉ dùng trong game, không rút được.</div>` : ''}
      <label class="field">Số H muốn rút<input inputmode="numeric" data-input="h" value="${s.h || ''}" placeholder="Ít nhất 100"></label>
      <label class="field">Địa chỉ ví Pi nhận<input data-input="addr" value="${esc(s.addr)}" placeholder="Bắt đầu bằng G, 56 ký tự" autocomplete="off" spellcheck="false"></label>
      ${row('Tương ứng', `${num((s.h - fee) / RATE, 4)} Pi`, 'withdraw__total')}
      <button class="btn-gold" data-act="ask"${bad ? ' disabled' : ''}>Xem lại yêu cầu</button>
      <div class="muted">Không bao giờ nhập khóa bí mật hay cụm từ khôi phục ví ở đây.</div></div>
      ${s.wd.length ? `<h2 class="team__title">Yêu cầu của bạn</h2>${s.wd.map(request).join('')}` : ''}`;
  }
  // Nạp: chọn nhận H hay xu, chọn số Pi. Máy chủ mới là nơi xác nhận với Pi và cộng tiền.
  function top(s) {
    const t = s.top, bad = !t || !t.on || s.busy || !(s.pi >= t.min && s.pi <= t.max), get = Math.round(s.pi * 100) / 100 * RATE;
    return `<div class="panel withdraw"><h2>Nạp bằng Pi</h2>
      ${s.demo ? '<div class="warn">Acc thử: nạp DEMO, không có Pi thật nào được chuyển.</div>' : t && !t.on ? '<div class="warn">Chủ game chưa bật nạp Pi. Bạn vẫn kiếm được xu ở Tháp, nông trại và Chợ.</div>' : t && t.sandbox ? '<div class="warn">Đang chạy thử trên Pi Testnet.</div>' : ''}
      ${tabs('to', [['xu', 'Nhận xu'], ['hub', 'Nhận H']], s.to)}
      <div class="chips chips--pi">${[1, 5, 10, 50].map((n) => `<button data-act="pi" data-arg="${n}" aria-pressed="${s.pi === n}">${n} Pi</button>`).join('')}</div>
      <label class="field">Số Pi<input inputmode="decimal" data-input="piText" value="${esc(s.piText)}" placeholder="Từ ${t ? num(t.min) : '0,1'}"></label>
      ${row('Bạn nhận', `${num(get)} ${UNIT[s.to]}`, 'withdraw__total')}
      <button class="btn-gold" data-act="pay"${bad ? ' disabled' : ''}>${s.busy ? 'Đang chờ Pi…' : `${s.demo ? 'Nạp DEMO' : 'Nạp'} ${num(s.pi)} Pi`}</button>
      <div class="muted">Xu mua giống, gà, cá, pet và nâng cấp. H mua anh hùng và Trứng Bí Ẩn.${s.demo ? '' : ' Bạn ký chuyển trong Pi Wallet, game không bao giờ hỏi khóa ví.'}</div></div>
      ${s.dep.length ? `<h2 class="team__title">Đơn nạp của bạn</h2>${s.dep.map((d) => `<div class="panel wd" data-key="${d.no}"><div class="wd__top"><b>${d.no}</b><span>${d.demo ? '<span class="demo">DEMO</span> ' : ''}<span class="status status--${d.st === 'paid' ? 'done' : 'waiting'}">${d.st === 'paid' ? 'Đã cộng' : d.st === 'approved' ? 'Chờ Pi xác nhận' : 'Chưa trả'}</span></span></div><div class="wd__top"><span>${num(d.pi)} Pi</span><b>+${num(d.get)} ${UNIT[d.to]}</b></div><div class="muted">${when(d.at)}</div></div>`).join('')}` : ''}`;
  }
  const swap = (s) => `<div class="panel withdraw"><h2>Đổi H sang xu</h2>${row('Tỉ giá', '1 H = 1 xu')}
    <label class="field">Số H muốn đổi<input inputmode="numeric" data-input="x" value="${s.x || ''}" placeholder="Từ 1"></label>
    ${row('H còn lại', num(net.acct().hub - s.x))}${row('xu sau khi đổi', num(net.acct().xu + s.x))}
    <button class="btn-gold" data-act="swap"${s.busy || s.x < 1 || s.x > net.acct().hub ? ' disabled' : ''}>Đổi ${num(s.x)} H thành ${num(s.x)} xu</button><div class="warn">Chỉ đổi một chiều. Xu không đổi ngược lại thành H được.</div></div>`;
  const history = () => `<div class="panel market-log">${(net.acct().hist || []).map((x) => `<div class="row"><span>${esc(DM.words(x.why))}<br><small>${when(x.at)}, còn ${num(x.bal)}</small></span><span style="color: ${x.d > 0 ? '#9BF0A8' : '#FFB3A8'}">${x.d > 0 ? '+' : ''}${num(x.d)} ${x.cur === 'hub' ? 'H' : 'xu'}</span></div>`).join('') || 'Chưa có giao dịch.'}</div>`;

  DM.screen('vi', {
    title: 'Ví',
    state: () => { const q = new URLSearchParams(location.hash.split('?')[1] || ''), pi = Number(q.get('pi')) || 1; return { tab: DM.HUB ? 'log' : 'in', to: q.get('nap') === 'hub' ? 'hub' : 'xu', pi, piText: num(pi), dep: [], top: null, h: 0, x: 0, addr: '', sure: false, wd: [], rule: null, demo: false, busy: false, note: '', bad: false, n: 0 }; },
    async enter(ctx) { ctx.set(pick(await net.send('wallet', { do: 'list' }))); },
    actions: {
      tab: (ctx, tab) => ctx.set({ tab, note: '' }),
      to: (ctx, to) => ctx.set({ to }),
      pi: (ctx, n) => ctx.set({ pi: Number(n), piText: n }),
      piText: (ctx, v) => ctx.set({ piText: v.replace(/[^\d.,]/g, '').slice(0, 7), pi: Math.min(9999, Number(v.replace(/[^\d.,]/g, '').replace(',', '.')) || 0) }),
      async pay(ctx) {
        const { pi, to, top: t, busy, demo } = ctx.state;
        if (busy) return;
        if (demo) return void run(ctx, 'wallet', { do: 'nap', pi, to }, pick);
        ctx.set({ busy: true, note: '' });
        const r = await DM.pi.pay(t, pi, to), l = await net.send('wallet', { do: 'list' });
        DM.sound.play(r.error ? 'whiff' : 'fusion');
        ctx.set((s) => ({ ...pick(l), busy: false, n: s.n + 1, note: r.error || r.note || '', bad: !!r.error }));
      },
      h: (ctx, v) => ctx.set({ h: whole(v) }), x: (ctx, v) => ctx.set({ x: whole(v) }), addr: (ctx, v) => ctx.set({ addr: v }),
      ask: (ctx) => ctx.set({ sure: true, note: '' }),
      close: (ctx) => ctx.set({ sure: false }),
      ok: (ctx) => run(ctx, 'wallet', { do: 'ask', h: ctx.state.h, addr: ctx.state.addr }, (r) => ({ ...pick(r), sure: false, ...(r.error ? {} : { h: 0 }) })),
      cancel: (ctx, no) => run(ctx, 'wallet', { do: 'cancel', no }, pick),
      swap: (ctx) => run(ctx, 'acct', { do: 'toxu', n: ctx.state.x }, (r) => (r.error ? {} : { x: 0, note: 'Đã đổi sang xu' }))
    },
    view(s) {
      const a = net.acct(), me = net.me() || {}, fee = s.rule ? Math.ceil(s.h * s.rule.FEE * 100) / 100 : 0;
      return `
        ${header('Ví của tôi', '<div class="rate">' + (DM.HUB ? 'Thử nghiệm' : '1 Pi = 100 H = 100 xu') + '</div>')}
        ${scroll(`<div class="stack">
          <div class="panel wallet"><img src="assets/hub.webp" alt="Hub"><div><div>${DM.HUB ? 'Hub trong game (Hub ảo)' : 'H (Hub) khả dụng'}</div><div class="wallet__amount">${num(a.hub)}</div>${DM.HUB ? '' : `<div class="gold">${num(a.xu)} xu</div>`}</div></div>
          ${DM.HUB ? '<div class="panel withdraw"><div class="warn">Đây là Hub ảo để chơi thử, không phải Hub thật trong Ví Hub và không rút ra được. Khi mở chính thức, Hub trong game mới lấy từ Ví Hub của bạn.</div></div>' : `<div class="panel vault" style="padding: 9px 4px"><div><b>${num(a.hub)}</b>Khả dụng</div><div><b>${num(a.lockH)}</b>Đang khóa rút</div><div><b>${num(a.payH)}</b>Đang chuyển</div><div><b>${num(a.paidH)}</b>Đã trả</div></div>`}
          ${DM.HUB ? '<h2 class="team__title">Lịch sử</h2>' : tabs('tab', [['in', 'Nạp'], ['swap', 'Đổi xu'], ['out', 'Rút Pi'], ['log', 'Lịch sử']], s.tab, 'tabs--4')}
          ${note(s)}
          ${s.tab === 'in' ? top(s) : s.tab === 'out' ? out(s) : s.tab === 'swap' ? swap(s) : history()}
          ${me.admin ? '<a class="btn-blue" href="#/quan-tri">Trang quản trị</a>' : ''}
          ${me.id ? `<div class="muted">Mã người chơi: ${esc(me.id)}</div>` : ''}
        </div>`)}
        ${nav('vi')}
        ${s.sure ? sheet('Xác nhận rút', `${row('H bị khóa', `${num(s.h)} H`)}${row('Phí', fee ? `${num(fee)} H` : 'Không thu phí')}${row('Pi tương ứng', `${num((s.h - fee) / RATE, 4)} Pi`, 'withdraw__total')}${row('H còn lại', num(a.hub - s.h))}<div class="wd" style="padding: 0"><span class="muted">Ví nhận</span><code>${esc(s.addr.trim())}</code></div><div class="muted">Quản trị viên sẽ kiểm tra rồi tự chuyển Pi. H chỉ bị trừ hẳn khi đã chuyển xong. Sai địa chỉ thì không lấy lại được Pi.</div>`, 'Gửi yêu cầu', { busy: s.busy }) : ''}`;
    }
  });
})();
