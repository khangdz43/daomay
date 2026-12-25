// Ví: đổi H sang xu, yêu cầu rút H ra Pi (người quản trị chuyển tay), lịch sử.
(() => {
  const { net, account: A } = DM, { header, nav, num, row, scroll, sheet, note, run, tabs, esc, when } = DM.ui;
  const RATE = 100, ST = { wait: ['Chờ admin xử lý', 'waiting'], paid: ['Đã chuyển', 'done'], rejected: ['Bị từ chối', 'rejected'] };
  const pick = (r) => (r.wd ? { wd: r.wd, rule: r.rule, demo: r.demo } : {});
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
  const swap = (s) => `<div class="panel withdraw"><h2>Đổi H sang xu</h2>${row('Tỉ giá', '1 H = 1 xu')}
    <label class="field">Số H muốn đổi<input inputmode="numeric" data-input="x" value="${s.x || ''}" placeholder="Từ 1"></label>
    ${row('H còn lại', num(net.acct().hub - s.x))}${row('xu sau khi đổi', num(net.acct().xu + s.x))}
    <button class="btn-gold" data-act="swap"${s.busy || s.x < 1 || s.x > net.acct().hub ? ' disabled' : ''}>Đổi ${num(s.x)} H thành ${num(s.x)} xu</button><div class="warn">Chỉ đổi một chiều. Xu không đổi ngược lại thành H được.</div></div>`;
  const history = () => `<div class="panel market-log">${(net.acct().hist || []).map((x) => `<div class="row"><span>${esc(x.why)}<br><small>${when(x.at)}, còn ${num(x.bal)}</small></span><span style="color: ${x.d > 0 ? '#9BF0A8' : '#FFB3A8'}">${x.d > 0 ? '+' : ''}${num(x.d)} ${x.cur === 'hub' ? 'H' : 'xu'}</span></div>`).join('') || 'Chưa có giao dịch.'}</div>`;

  DM.screen('vi', {
    title: 'Ví',
    state: () => ({ tab: 'out', h: 0, x: 0, addr: '', sure: false, wd: [], rule: null, demo: false, busy: false, note: '', bad: false, n: 0 }),
    async enter(ctx) { ctx.set(pick(await net.send('wallet', { do: 'list' }))); },
    actions: {
      tab: (ctx, tab) => ctx.set({ tab, note: '' }),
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
        ${header('Ví của tôi', '<div class="rate">100 H = 1 Pi</div>')}
        ${scroll(`<div class="stack">
          <div class="panel wallet"><img src="assets/hub.webp" alt="Hub"><div><div>H (Hub) khả dụng</div><div class="wallet__amount">${num(a.hub)}</div><div class="gold">${num(a.xu)} xu</div></div></div>
          <div class="panel vault" style="padding: 9px 4px"><div><b>${num(a.hub)}</b>Khả dụng</div><div><b>${num(a.lockH)}</b>Đang khóa rút</div><div><b>${num(a.payH)}</b>Đang chuyển</div><div><b>${num(a.paidH)}</b>Đã trả</div></div>
          ${tabs('tab', [['out', 'Rút Pi'], ['swap', 'Đổi xu'], ['log', 'Lịch sử']], s.tab, 'tabs--3')}
          ${note(s)}
          ${s.tab === 'out' ? out(s) : s.tab === 'swap' ? swap(s) : history()}
          ${me.admin ? '<a class="btn-blue" href="#/quan-tri">Trang quản trị rút Pi</a>' : ''}
          ${me.id ? `<div class="muted">Mã người chơi: ${esc(me.id)}</div>` : ''}
        </div>`)}
        ${nav('vi')}
        ${s.sure ? sheet('Xác nhận rút', `${row('H bị khóa', `${num(s.h)} H`)}${row('Phí', fee ? `${num(fee)} H` : 'Không thu phí')}${row('Pi tương ứng', `${num((s.h - fee) / RATE, 4)} Pi`, 'withdraw__total')}${row('H còn lại', num(a.hub - s.h))}<div class="wd" style="padding: 0"><span class="muted">Ví nhận</span><code>${esc(s.addr.trim())}</code></div><div class="muted">Quản trị viên sẽ kiểm tra rồi tự chuyển Pi. H chỉ bị trừ hẳn khi đã chuyển xong. Sai địa chỉ thì không lấy lại được Pi.</div>`, 'Gửi yêu cầu', { busy: s.busy }) : ''}`;
    }
  });
})();
