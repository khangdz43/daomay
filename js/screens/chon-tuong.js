// Người mới xem cả 5 anh hùng ngũ hành rồi chọn đúng một. Mỗi lần chỉ hiện một anh hùng thật to, có gợi ý sẵn cho người chưa biết chọn ai.
(() => {
  const { scroll, sheet, esc } = DM.ui, { net } = DM, EASY = 'moc';
  const TAG = { moc: '👍 Dễ chơi nhất', nguyet: 'Lì đòn', van: 'Nhanh, sắc', lam: 'Làm chậm địch', hoa: 'Đánh đau, khó hơn' };
  // Thanh so sánh lấy từ chỉ số thật, dài nhất là anh hùng mạnh nhất ở mặt đó.
  const BARS = [['hp', '❤️', 'Máu'], ['atk', '⚔️', 'Sức đánh'], ['def', '🛡️', 'Thủ']];
  const bars = (id) => BARS.map(([k, icon, name]) => { const best = Math.max(...DM.HEROES.map((h) => DM.pvp.base(h.id)[k])); return `<div><span>${icon} ${name}</span><i><b style="width: ${Math.round((DM.pvp.base(id)[k] / best) * 100)}%"></b></i></div>`; }).join('');

  DM.screen('chon-tuong', {
    title: 'Chọn anh hùng',
    state: () => ({ id: EASY, sure: false, busy: false, error: '' }),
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
        DM.go('leo-thap'); // vào trận đầu tiên ngay
        DM.reopen();
      }
    },
    view(s) {
      const h = DM.byId(DM.HEROES, s.id), foe = DM.byId(DM.HEROES, h.beats), by = DM.HEROES.find((q) => q.beats === h.id), ult = DM.pvp.ULT[h.id];
      return `
        ${scroll(`<div class="hero-pick tier-${h.tier}">
          <h1>Bạn muốn đi cùng ai?</h1>
          <div class="hero-pick__stage" data-key="${h.id}"><div class="rays"></div><i class="aura"></i><img src="${h.src}" alt="Anh hùng hệ ${h.el}"><em>${TAG[h.id]}</em></div>
          <div class="hero-pick__row">${DM.HEROES.map((x) => `<button class="tier-${x.tier}" data-act="pick" data-arg="${x.id}" aria-pressed="${s.id === x.id}"><img src="${x.src}" alt=""><b>${x.el}</b></button>`).join('')}</div>
          <div class="panel hero-pick__info">
            ${s.error ? `<div class="warn">${esc(s.error)}</div>` : ''}
            <div class="strong">${h.about}</div>
            <div class="hero-pick__bars">${bars(h.id)}</div>
            <div>🌟 <b class="gold">${ult.name}</b>: ${ult.text}</div>
            <div class="muted">Đánh hệ ${foe.el} đau hơn, gặp hệ ${by.el} thì yếu hơn</div>
          </div>
        </div>`, 'scroll--pick')}
        <div class="say"><button class="btn-gold" style="flex: 1" data-act="ask">Chọn hệ ${h.el}</button></div>
        ${s.sure ? sheet(`Đi cùng hệ ${h.el} nhé?`, `<div class="muted" style="text-align: center">Anh hùng đầu tiên không đổi lại được. Chọn xong là vào trận đầu tiên, thắng có áo mới.</div>`, 'Vào trận', { busy: s.busy }) : ''}`;
    }
  });
})();
