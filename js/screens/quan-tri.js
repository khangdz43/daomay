// Trang quản trị yêu cầu rút. Máy chủ kiểm tra quyền ở mọi lệnh, trang này chỉ để thao tác.
(() => {
  const { net } = DM, { header, back, scroll, esc, num, tabs, note, run, when, sheet, row } = DM.ui;
  const ST = { wait: ['Chờ admin xử lý', 'waiting'], paid: ['Đã chuyển', 'done'], rejected: ['Bị từ chối', 'rejected'] };
  const pick = (r) => ({ ...(r.wd ? { wd: r.wd, dep: r.dep || [], reports: r.reports } : {}) });

  function item(w, s) {
    const mine = w.claim === net.me().id, own = w.pid === net.me().id;
    return `<div class="panel wd" data-key="${w.no}">
      <div class="wd__top"><b>${w.no}</b><span>${w.demo ? '<span class="demo">DEMO</span> ' : ''}<span class="status status--${w.claim && w.st === 'wait' ? 'sending' : ST[w.st][1]}">${ST[w.st][0]}</span></span></div>
      <div class="wd__top"><span>${esc(w.name)}<br><span class="muted">${num(w.h)} H, phí ${num(w.fee)}</span></span><span class="wd__pi">${num(w.pi, 4)} Pi</span></div>
      <code>${esc(w.addr)}</code><div class="muted">Gửi lúc ${when(w.at)}${w.doneAt ? `, xong ${when(w.doneAt)} bởi ${esc(w.byName)}` : w.claimName ? `, ${esc(w.claimName)} đang xử lý` : ''}</div>
      ${w.tx ? `<code>Mã giao dịch: ${esc(w.tx)}</code>` : ''}${w.why ? `<div class="warn">${esc(w.why)}</div>` : ''}
      ${w.st !== 'wait' ? '' : own ? '<div class="muted">Yêu cầu của bạn, cần quản trị viên khác duyệt.</div>' : `<div class="duo">${!w.claim ? `<button class="btn-gold" data-act="claim" data-arg="${w.no}"${s.busy ? ' disabled' : ''}>Nhận lệnh</button>` : mine ? `<button class="btn-gold" data-act="paid" data-arg="${w.no}">Đã chuyển Pi</button>` : ''}${!w.claim || mine ? `<button class="btn-reject" data-act="reject" data-arg="${w.no}">Từ chối</button>` : ''}</div>`}
    </div>`;
  }

  DM.screen('quan-tri', {
    title: 'Quản trị rút Pi',
    state: () => ({ tab: DM.HUB ? 'rep' : 'wait', q: '', wd: null, dep: [], reports: [], form: null, text: '', busy: false, note: '', bad: false, n: 0 }),
    async enter(ctx) { const r = await net.send('admin', { do: 'list' }); ctx.set({ ...pick(r), note: r.error || '', bad: !!r.error }); },
    actions: {
      tab: (ctx, tab) => ctx.set({ tab, note: '' }),
      find: (ctx, q) => ctx.set({ q }),
      claim: (ctx, no) => run(ctx, 'admin', { do: 'claim', no }, pick),
      paid: (ctx, no) => ctx.set({ form: { do: 'paid', no }, text: '' }),
      reject: (ctx, no) => ctx.set({ form: { do: 'reject', no }, text: '' }),
      type: (ctx, text) => ctx.set({ text }),
      close: (ctx) => ctx.set({ form: null }),
      ok(ctx) { const { form, text } = ctx.state; run(ctx, 'admin', { ...form, [form.do === 'paid' ? 'tx' : 'why']: text }, (r) => ({ ...pick(r), form: null })); }
    },
    view(s) {
      const f = s.form, w = f && s.wd.find((x) => x.no === f.no), q = s.q.trim().toLowerCase(), list = (s.wd || []).filter((x) => (s.tab === 'all' || x.st === s.tab) && (!q || [x.no, x.name, x.addr, x.tx || ''].some((v) => v.toLowerCase().includes(q))));
      return `
        ${header('Quản trị', back('vi', 'Về ví'))}
        ${scroll(`<div class="stack">
          ${note(s)}
          ${!s.wd ? '<div class="panel board__empty">Chỉ tài khoản quản trị viên được vào trang này.</div>' : `
          <div class="muted">${DM.HUB ? 'Người chơi bị báo cáo trong chat. Nạp và rút đang đóng.' : 'Game không tự gửi Pi. Bạn chuyển trong Pi Wallet của mình rồi nhập mã giao dịch vào đây.'}</div>
          ${DM.HUB ? '' : tabs('tab', [['wait', 'Chờ'], ['paid', 'Đã chuyển'], ['rejected', 'Từ chối'], ['dep', 'Nạp'], ['rep', 'Báo cáo']], s.tab, 'tabs--5')}
          ${s.tab === 'dep' ? s.dep.map((d) => `<div class="panel wd"><div class="wd__top"><b>${d.no}</b><span>${d.demo ? '<span class="demo">DEMO</span> ' : ''}${d.st === 'paid' ? 'Đã cộng' : 'Chờ Pi xác nhận'}</span></div><div class="wd__top"><span>${esc(d.name || '?')}</span><b>${num(d.pi)} Pi → ${num(d.get)} ${d.to === 'hub' ? 'H' : 'xu'}</b></div><div class="muted">${when(d.at)}</div>${d.tx ? `<code>Mã giao dịch: ${esc(d.tx)}</code>` : ''}</div>`).join('') || '<div class="muted">Chưa có đơn nạp.</div>' : s.tab === 'rep' ? s.reports.map((x) => `<div class="panel wd"><b>${esc(x.name || '?')}</b><div>${esc(x.why)}</div><div class="muted">${esc(x.from || '?')} báo lúc ${when(x.at)}</div></div>`).join('') || '<div class="muted">Chưa có báo cáo.</div>'
            : `<label class="field"><input data-input="find" value="${esc(s.q)}" placeholder="Tìm mã, tên, ví, giao dịch" aria-label="Tìm yêu cầu"></label>${list.map((x) => item(x, s)).join('') || '<div class="panel board__empty">Không có yêu cầu nào.</div>'}`}`}
        </div>`, 'scroll--full')}
        ${f ? sheet(f.do === 'paid' ? 'Xác nhận đã chuyển' : 'Từ chối yêu cầu', `${row('Yêu cầu', w.no)}${row('Số Pi', `${num(w.pi, 4)} Pi`)}<code>${esc(w.addr)}</code>
          <label class="field">${f.do === 'paid' ? 'Mã giao dịch Pi' : 'Lý do'}<input data-input="type" value="${esc(s.text)}" placeholder="${f.do === 'paid' ? (w.demo ? 'Acc thử: DEMO-0001' : '64 ký tự') : 'Người chơi sẽ thấy lý do này'}" autocomplete="off"></label>
          <div class="muted">${f.do === 'paid' ? `Bấm xong, ${num(w.h)} H bị trừ vĩnh viễn và không hoàn tác được.` : `Trả lại ${num(w.h)} H cho người chơi.`}</div>`, 'Xác nhận', { busy: s.busy, off: !s.text.trim() }) : ''}`;
    }
  });
})();
