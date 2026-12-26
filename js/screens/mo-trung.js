(() => {
  const { row, tierClass, num, cardAbout } = DM.ui;
  const TAPS = 3;
  const PROMPTS = ['Gõ 3 lần để mở', 'Nứt rồi, gõ tiếp!', 'Một lần nữa!'];
  const TILTS = ['none', 'rotate(-7deg)', 'rotate(8deg) scale(1.06)'];

  // Máy chủ trừ H và chọn pet, trình duyệt chỉ vẽ kết quả.
  async function open(ctx) {
    if (ctx.state.busy) return;
    ctx.set({ busy: true, error: '' });
    const r = await DM.net.send('acct', { do: 'hatch', price: ctx.state.price });
    if (r.error) return ctx.set({ busy: false, taps: 0, price: DM.net.egg().price, error: r.lack ? '' : r.error, lack: r.lack || null });
    DM.sound.play('fusion');
    ctx.set({ busy: false, taps: TAPS, price: DM.net.egg().price, got: r.note, pet: DM.account.info(r.note.id) });
  }

  const free = () => DM.net.acct().ve || 0;
  const closedEgg = ({ taps, error, price }) => `
    <div class="egg-prompt" data-key="prompt"><h1>${error || PROMPTS[Math.min(taps, 2)]}</h1></div>
    <div class="egg-halo" data-key="halo" style="--glow: ${0.35 + taps * 0.25}"></div>
    <button class="egg" data-key="egg" data-act="tap" aria-label="Gõ vào trứng" style="transform: ${TILTS[Math.min(taps, 2)]}"><img src="assets/trung-bi-an.webp" alt=""></button>
    <div class="egg-foot" data-key="foot">
      <div class="muted">${free() ? `Dùng vé miễn phí, còn ${free()} vé` : `Mở một quả tốn ${num(price)} H, trừ khi trứng nở`}</div>
      <div class="egg-dots">${PROMPTS.map((_, i) => `<div class="${taps > i ? 'is-on' : ''}"></div>`).join('')}</div>
      <button class="btn-blue egg-skip" data-act="skip">Bỏ qua hoạt cảnh</button>
    </div>`;

  const gift = { star: (g) => row('Đã có pet này', `Lên ${g.star} sao`), gem: () => row('Pet đã 5 sao', 'Nhận 5 tinh thể Tím') };
  const openedEgg = ({ pet, got, price }) => `
    <div class="reveal-glow ${tierClass(pet.tier)}" data-key="glow"></div>
    <div class="reveal-title ${tierClass(pet.tier)}" data-key="title"><div>${DM.tierName(pet.tier)}, tỉ lệ ${DM.rarity(pet.tier).rate}%</div><h1>${pet.name}</h1></div>
    <img class="reveal-pet" data-key="pet" src="${pet.src}" alt="${pet.name}">
    <div class="reveal-foot" data-key="actions">
      <div class="panel reveal-info">${cardAbout(got.id, got.star || 1)}${got.dup ? gift[got.dup](got) : row('Loại', 'Khóa theo tài khoản')}</div>
      <button class="btn-gold" data-act="again">${free() ? `Mở tiếp bằng vé, còn ${free()}` : `Mở quả nữa, ${num(price)} H`}</button>
      <a class="btn-blue" href="#/suu-tap">Xem bộ sưu tập</a>
    </div>`;

  DM.screen('mo-trung', {
    title: 'Mở trứng',
    state: () => ({ taps: 0, pet: null, busy: false, error: '', got: null, price: DM.net.egg().price }),
    enter: (ctx) => { DM.net.send('acct', { do: 'view' }).then(() => ctx.set((s) => (s.busy ? null : { price: DM.net.egg().price }))); },
    actions: {
      tap(ctx) { if (ctx.state.busy) return; if (ctx.state.taps + 1 >= TAPS) open(ctx); else ctx.set((s) => ({ taps: s.taps + 1, error: '' })); },
      skip: open,
      again: (ctx) => ctx.set({ taps: 0, pet: null })
    },
    view: (s) => `
      <img class="backdrop" src="assets/bg-thap.webp" alt="">
      <header class="egg-header"><a class="btn-teal" href="#/cua-hang">Về cửa hàng</a></header>
      ${s.pet ? openedEgg(s) : closedEgg(s)}`
  });
})();
