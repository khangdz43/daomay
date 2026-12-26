// Người mới xem cả 5 anh hùng ngũ hành rồi chọn đúng một.
(() => {
  const { header, scroll, sheet, esc } = DM.ui, { net } = DM;
  DM.screen('chon-tuong', {
    title: 'Chọn anh hùng',
    state: () => ({ id: '', sure: false, busy: false, error: '' }),
    actions: {
      pick: (ctx, id) => ctx.set({ id, error: '' }),
      ask: (ctx) => ctx.set({ sure: true }),
      close: (ctx) => ctx.set({ sure: false }),
      async ok(ctx) {
        if (ctx.state.busy) return;
        ctx.set({ busy: true });
        const r = await net.op({ do: 'choose', id: ctx.state.id });
        if (r.error && net.acct().needHero) return ctx.set({ busy: false, sure: false, error: r.error });
        DM.sound.play('fusion');
        location.hash = '#/leo-thap'; // vào trận đầu tiên ngay
        DM.reopen();
      }
    },
    view(s) {
      const h = DM.byId(DM.HEROES, s.id), foe = (x) => DM.byId(DM.HEROES, x.beats), by = (x) => DM.HEROES.find((q) => q.beats === x.id);
      return `
        ${header('Chọn anh hùng')}
        ${scroll(`<div class="choose">
          <div class="muted">Mỗi người bắt đầu với một anh hùng. Cả 5 đều có 2.000 máu và thủ như nhau, khác ở kỹ năng.</div>
          ${s.error ? `<div class="panel arena-note">${esc(s.error)}</div>` : ''}
          ${DM.HEROES.map((x) => `<button class="choose__card tier-${x.tier}" data-act="pick" data-arg="${x.id}" aria-pressed="${s.id === x.id}">
            <span class="choose__art"><i class="aura"></i><img src="${x.src}" alt=""></span>
            <span><b>Hệ ${x.el}</b><span>${x.about}</span><span class="gold">${DM.pvp.ULT[x.id].name}: ${DM.pvp.ULT[x.id].text}</span><span class="muted">Khắc ${foe(x).el}, sợ ${by(x).el}</span></span></button>`).join('')}
        </div>`, 'scroll--pick')}
        <div class="say"><button class="btn-gold" style="flex: 1" data-act="ask"${h ? '' : ' disabled'}>${h ? `Bắt đầu với ${h.name}` : 'Chạm để chọn'}</button></div>
        ${s.sure ? sheet(`Chọn hệ ${h.el}?`, `<div class="muted" style="text-align: center">Anh hùng đầu tiên không đổi lại được. Chọn xong là vào trận đầu tiên, thắng có áo mới.</div>`, 'Chọn và vào trận', { busy: s.busy }) : ''}`;
    }
  });
})();
