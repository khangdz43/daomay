(() => {
  const { header, row, tierClass } = DM.ui;

  const parent = (pet, slot, label) => `
    <button class="parent stage ${tierClass(pet.tier)}" data-act="next" data-arg="${slot}">
      <img src="${pet.src}" alt="">
      <span class="parent__name">${pet.name}</span><span class="tier-text">${DM.tierName(pet.tier)}</span><span class="parent__hint">Chạm để đổi ${label}</span>
    </button>`;

  DM.screen('lai-pet', {
    title: 'Lai pet',
    state: () => ({ father: 2, mother: 1, hatching: false }), // vị trí trong DM.PETS
    actions: {
      next: (ctx, slot) => ctx.set((s) => ({ [slot]: (s[slot] + 1) % DM.PETS.length, hatching: false })),
      breed: (ctx) => ctx.set({ hatching: true })
    },
    view(s) {
      // Con theo bậc thấp hơn, mang nét riêng của bậc cao hơn.
      const kid = DM.PETS[Math.min(s.father, s.mother)], trait = DM.PETS[Math.max(s.father, s.mother)].trait;
      return `
        ${header('Lai pet', '<a class="btn-teal" href="#/dao">Về đảo</a>')}
        <div class="stack">
          <div class="parents">${parent(DM.PETS[s.father], 'father', 'bố')}${parent(DM.PETS[s.mother], 'mother', 'mẹ')}</div>
          <div class="panel kid ${tierClass(kid.tier)}">
            <div class="kid__art stage"><img src="${kid.src}" alt=""></div>
            <div><div class="muted">Con chắc chắn là</div><div class="kid__name">${kid.name}</div><div class="tier-text strong">${DM.tierName(kid.tier)}</div><div class="kid__trait">Nét riêng: ${trait}</div></div>
          </div>
          <div class="panel breed-info">
            ${row('Phí lai', '20 xu')}${row('Thời gian ấp', '24 giờ')}${row('Lượt lai còn lại', s.hatching ? '2 và 2' : '3 và 3')}${row('Bán ở Chợ P2P', 'Được')}
          </div>
          <button class="btn-gold" disabled>Sắp mở</button>
          <div class="muted">Đây là bản xem trước, chưa trừ xu và chưa tạo pet. Mỗi pet lai tối đa 3 lần.</div>
        </div>`;
    }
  });
})();
