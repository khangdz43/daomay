// Hành trình: toàn bộ 18 bước theo chương, quà 7 ngày đầu, nút mở hết cho người đã rành.
(() => {
  const J = DM.jr, { header, back, scroll, sheet, note, run, jrChips, jrItems } = DM.ui, { net } = DM;

  function days(a) {
    const d = a.jr.d, open = a.jr.i >= J.DAY_FROM, can = J.dayReady(a, Date.now());
    if (!d || d.n >= J.DAYS.length) return '';
    return `<h2 class="team__title">Quà 7 ngày đầu</h2><div class="panel jr-days">
      <div class="jr-days__row">${J.DAYS.map((g, i) => `<div class="${i < d.n ? 'is-got' : i === d.n && can ? 'is-now' : ''}"><small>Ngày ${i + 1}</small><b>${i < d.n ? '✓' : jrItems(g)[0][0]}</b></div>`).join('')}</div>
      ${can ? '<button class="btn-gold" data-act="jrClaim" data-arg="day">Nhận quà hôm nay</button>' : `<div class="muted">${open ? 'Hôm nay đã nhận. Mai quay lại nhé, nghỉ một ngày cũng không mất lượt.' : `Mở khi xong bước ${J.DAY_FROM}.`}</div>`}</div>`;
  }

  function line(s, i, a) {
    const st = i < a.jr.i ? 'done' : i === a.jr.i ? 'now' : 'wait', ok = st === 'now' && J.ready(a);
    return `<div class="panel jr-step is-${st}"${st === 'now' ? ' data-now' : ''}>
      <span class="jr-step__icon">${st === 'done' ? '✓' : s.icon}</span>
      <div><b>${i + 1}. ${s.title}</b>${st === 'now' ? `<div class="muted">${s.hint}${s.need > 1 ? ` (${J.count(a, s)}/${s.need})` : ''}</div>` : ''}${st === 'done' ? '' : jrChips(s.gift)}${s.open && st !== 'done' ? `<div class="jr-step__open">🔓 ${s.open.map((f) => J.FEATURES[f].replace(/^\S+ /, '')).join(', ')}</div>` : ''}</div>
      ${ok ? '<button class="btn-gold btn-gold--small" data-act="jrClaim">Nhận</button>' : st === 'now' ? `<a class="btn-gold btn-gold--small" href="#/${s.go}">Làm</a>` : ''}</div>`;
  }

  DM.screen('hanh-trinh', {
    title: 'Hành trình',
    state: () => ({ sure: false, busy: false, note: '', bad: false, n: 0 }),
    enter() { const el = document.querySelector('[data-now]'); if (el) el.scrollIntoView({ block: 'center' }); },
    actions: {
      ask: (ctx) => ctx.set({ sure: true }), close: (ctx) => ctx.set({ sure: false }),
      ok: (ctx) => run(ctx, 'jr', { do: 'all' }, (r) => ({ sure: false, note: r.error || 'Đã mở các tính năng. Quà từng bước vẫn chờ bạn.' }))
    },
    view(s) {
      const a = net.acct(), now = J.step(a);
      return `${header('Hành trình', back())}
        ${scroll(`<div class="stack">${note(s)}
          ${now ? '' : `<div class="panel board__empty">Bạn đã mở hết tính năng. Mốc quà tiếp theo: qua tầng ${((a.jr.m || 0) + 1) * 5} Tháp Mây.<a class="btn-gold" href="#/leo-thap">Leo tháp</a></div>`}
          ${days(a)}
          ${J.rookie(a) ? J.CHAPS.map((c, k) => `<h2 class="team__title">Chương ${k + 1}: ${c}</h2>${J.STEPS.map((x, i) => (x.chap === k ? line(x, i, a) : '')).join('')}`).join('') : ''}
          ${now && !a.jr.all && Object.keys(J.FEATURES).some((f) => !J.has(a, f)) ? '<button class="btn-blue" data-act="ask">Tôi rành rồi, mở hết tính năng</button>' : ''}
        </div>`, 'scroll--full')}
        ${s.sure ? sheet('Mở hết tính năng?', '<div class="muted">Mọi nơi trên đảo mở ngay, bạn vẫn làm từng bước để nhận quà. Riêng Chợ P2P mở khi xong bước 15.</div>', 'Mở hết', { busy: s.busy }) : ''}`;
    }
  });
})();
