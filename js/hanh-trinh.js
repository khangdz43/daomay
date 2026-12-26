// Hành trình tân thủ: việc cần làm từng bước, quà mỗi bước và tính năng mở theo bước. Máy chủ và trình duyệt dùng chung.
// Tiến độ nằm ở acct.jr: { i: bước đang làm, ev: { việc: số lần đã làm }, d: { n, day } quà 7 ngày, m: mốc tháp đã nhận, q: lượt làm nhanh, all: đã bấm mở hết }.
// Tài khoản có từ trước khi có Hành trình thì i = DONE: mọi tính năng mở sẵn, không phải làm lại từ đầu.
(() => {
  const DONE = 99;
  // Quà: xu, exp, ve (vé mở Trứng Bí Ẩn miễn phí), food và seed (mỗi loại bấy nhiêu), cr (tinh thể), gear (dấu * là bộ đúng hệ anh hùng đang ra trận), ga (gà),
  // q: vài lượt đầu ở nông trại lớn thật nhanh, để người mới thấy kết quả ngay.
  const CHAPS = ['Bước đầu lên tháp', 'Dựng nông trại', 'Ra thế giới', 'Vững tay'];
  const STEPS = [
    { id: 'thap1', chap: 0, icon: '⚔️', title: 'Vượt tầng 1 Tháp Mây', hint: 'Vòng xanh khép thì Đỡ, vòng cam khép thì Né', go: 'leo-thap', kind: 'tower', need: 1, gift: { xu: 30, exp: 150, gear: ['ao-may'] }, open: ['trang-bi'] },
    { id: 'mac', chap: 0, icon: '👕', title: 'Mặc chiếc áo vừa nhận', hint: 'Chạm vào chiếc áo trong Kho đồ rồi bấm Mặc vào', go: 'trang-bi', kind: 'worn', need: 1, gift: { xu: 20, exp: 100, gear: ['kiem-may'] } },
    { id: 'thap3', chap: 0, icon: '⚔️', title: 'Qua tầng 3 Tháp Mây', hint: 'Mặc thêm kiếm sẽ đánh mạnh hơn', go: 'leo-thap', kind: 'tower', need: 3, gift: { xu: 30, exp: 200, cr: { trang: 30 }, gear: ['ao-may'] } },
    { id: 'sao', chap: 0, icon: '⭐', title: 'Nâng một món đồ lên 1 sao', hint: 'Cần một món cùng tên, 30 tinh thể trắng và một ít xu. Quà vừa rồi có đủ cho chiếc áo', go: 'trang-bi', kind: 'star', need: 1, gift: { xu: 20, exp: 150, ve: 1 }, open: ['cua-hang', 'mo-trung', 'vi'] },
    { id: 'trung', chap: 0, icon: '🥚', title: 'Mở Trứng Bí Ẩn miễn phí', hint: 'Gõ trứng 3 lần để nở ra một con giáp', go: 'mo-trung', kind: 'ev', ev: 'acct.hatch', need: 1, gift: { xu: 30, exp: 100, food: 3 }, open: ['suu-tap'] },
    { id: 'pet', chap: 1, icon: '🐾', title: 'Nuôi một pet lên cấp 3', hint: 'Chọn pet trong Đội hình rồi bấm Lên cấp', go: 'doi-hinh', kind: 'pet', need: 3, gift: { xu: 30, exp: 150, seed: 3, q: { cay: 3 } }, open: ['vuon'] },
    { id: 'trong', chap: 1, icon: '🌱', title: 'Trồng 3 cây ở nông trại', hint: 'Đi tới ô đất trống rồi bấm Trồng cây. 3 cây đầu lớn trong 40 giây', go: 'vuon', kind: 'ev', ev: 'farm.plant', need: 3, gift: { xu: 30, exp: 150 } },
    { id: 'gat', chap: 1, icon: '🧺', title: 'Thu hoạch 3 cây', hint: 'Đợi cây chín rồi lại gần để thu hoạch', go: 'vuon', kind: 'ev', ev: 'farm.harvest', need: 3, gift: { exp: 150, food: 2, ga: 1, q: { ga: 1 } }, open: ['ga'] },
    { id: 'trum5', chap: 1, icon: '🐉', title: 'Hạ trùm tầng 5', hint: 'Đỡ, né chuẩn để trùm mất thế, rồi chạm liên tục', go: 'leo-thap', kind: 'tower', need: 5, gift: { xu: 60, exp: 300, gear: ['giay-*', 'quan-*'] } },
    { id: 'ga', chap: 1, icon: '🐔', title: 'Cho gà ăn', hint: 'Đi tới máng ăn, mỗi bữa cần đủ 🍅 🥔 🌽', go: 'vuon', kind: 'ev', ev: 'farm.feed', need: 1, gift: { xu: 30, exp: 100, seed: 2 } },
    { id: 'nhat', chap: 1, icon: '🥚', title: 'Nhặt quả trứng đầu tiên', hint: 'Đợi chưa tới 1 phút rồi đi tới chuồng gà', go: 'vuon', kind: 'ev', ev: 'farm.eggs', need: 1, gift: { xu: 40, exp: 100, q: { ca: 1 } }, open: ['ao'] },
    { id: 'ca', chap: 1, icon: '🐟', title: 'Thả rồi vớt một con cá', hint: 'Đi tới ao. Lứa cá đầu lớn trong 40 giây', go: 'vuon', kind: 'ev', ev: 'farm.fishing', need: 1, gift: { xu: 50, exp: 100, food: 3 }, open: ['nha', 'ban-do', 'ban-be'] },
    { id: 'chao', chap: 2, icon: '🌏', title: 'Chào mọi người ở thế giới', hint: 'Bấm 💬 rồi gửi một câu chào', go: 'ban-do', kind: 'ev', ev: 'map.say', need: 1, gift: { xu: 40, exp: 150, cr: { xanh: 10 } } },
    { id: 'nha', chap: 2, icon: '🏠', title: 'Nâng nhà lên cấp 2', hint: 'Đi tới nhà ở nông trại, nhà giúp mọi thứ lớn nhanh hơn', go: 'vuon', kind: 'ev', ev: 'farm.house', need: 1, gift: { exp: 150, ve: 1 }, open: ['dau-truong', 'bxh'] },
    { id: 'dau', chap: 2, icon: '🥊', title: 'Đấu P2P một trận', hint: 'Thắng hay thua đều có quà', go: 'dau-truong', kind: 'ev', ev: 'dau', need: 1, gift: { xu: 200, exp: 200, cr: { xanh: 10 } }, open: ['cho-p2p'] },
    { id: 'mua', chap: 3, icon: '🛍️', title: 'Mua một món quần áo', hint: 'Đủ 3 món cùng bộ được thưởng thêm chỉ số', go: 'cua-hang?muc=do', kind: 'ev', ev: 'acct.gear', need: 1, gift: { xu: 40, exp: 150, cr: { trang: 20 } } },
    { id: 'cho', chap: 3, icon: '🏪', title: 'Đăng một lệnh ở Chợ P2P', hint: 'Bán lương thực thừa hoặc đăng mua tinh thể đang thiếu', go: 'cho-p2p?kind=food', kind: 'ev', ev: 'cho', need: 1, gift: { xu: 50, exp: 150, food: 3 } },
    { id: 'trum10', chap: 3, icon: '🐋', title: 'Hạ Cá Voi Bão ở tầng 10', hint: 'Nâng đồ, nuôi pet rồi thử lại nếu chưa qua', go: 'leo-thap', kind: 'tower', need: 10, gift: { xu: 200, exp: 400, ve: 1, cr: { vang: 5 }, gear: ['ao-*'] } }
  ];
  // Quà 7 ngày đầu, nhận mỗi ngày một lần, nghỉ một ngày không bị mất lượt.
  const DAYS = [{ xu: 40, food: 2 }, { cr: { trang: 20 }, xu: 20 }, { ve: 1 }, { xu: 60, seed: 4 }, { cr: { xanh: 20 } }, { xu: 120, food: 4 }, { ve: 1, gear: ['mu-*'] }];
  const DAY_FROM = 2; // xong 2 bước đầu mới hiện quà ngày, để màn đầu tiên đỡ rối
  // Xong Hành trình vẫn còn mốc: cứ 5 tầng tháp mới (từ tầng 15) một phần quà, mỗi 20 tầng thêm một vé trứng.
  // Qua hết một vùng (mỗi 10 tầng, từ tầng 20 tới 110) thêm một món quần áo đúng hệ và 50 xu.
  const ZONE_GEAR = ['choang', 'khien', 'mu', 'kiem', 'quan', 'giay', 'ao', 'khien', 'mu', 'kiem'], zoneEnd = (k) => k % 2 === 0 && k >= 4 && k <= 22;
  const milestone = (k) => ({ xu: Math.min(100, 20 + 5 * k) + (zoneEnd(k) ? 50 : 0), cr: k < 6 ? { vang: 5 } : k < 10 ? { tim: 3 } : { do: 1 }, ...(k % 4 === 0 ? { ve: 1 } : {}), ...(zoneEnd(k) ? { gear: [ZONE_GEAR[k / 2 - 2] + '-*'] } : {}) });
  const FEATURES = { 'trang-bi': '👕 Trang bị', 'cua-hang': '🛍️ Cửa hàng', 'mo-trung': '🥚 Mở trứng', vi: '💰 Ví', 'suu-tap': '📖 Bộ sưu tập', vuon: '🌱 Nông trại', ga: '🐔 Chuồng gà', ao: '🐟 Ao cá', nha: '🏠 Nâng nhà', 'ban-do': '🌏 Thế giới', 'ban-be': '💬 Bạn bè', 'dau-truong': '🥊 Đấu P2P', bxh: '🏆 Xếp hạng', 'cho-p2p': '🏪 Chợ P2P' };

  const start = () => ({ i: 0, ev: {}, d: { n: 0, day: '' }, m: 2 }); // m = 2: quà tầng 5 và 10 đã nằm trong các bước
  const old = (tower = 0) => ({ i: DONE, m: Math.floor(tower / 5) });
  const step = (a) => (a && a.jr && a.jr.i < STEPS.length ? STEPS[a.jr.i] : null);
  const rookie = (a) => !!(a && a.jr && a.jr.d); // tài khoản bắt đầu từ Hành trình

  const COUNT = {
    tower: (a) => a.tower || 0,
    worn: (a) => Object.keys(a.wear).length,
    star: (a) => a.gear.reduce((n, g) => Math.max(n, g.s), 0),
    pet: (a) => a.cards.reduce((n, c) => Math.max(n, c.star ? c.lv : 0), 0),
    ev: (a, s) => (a.jr.ev || {})[s.ev] || 0
  };
  const count = (a, s) => Math.min(s.need, COUNT[s.kind](a, s));
  const ready = (a) => { const s = step(a); return !!s && !a.needHero && count(a, s) >= s.need; };

  const opener = (f) => STEPS.findIndex((s) => (s.open || []).includes(f));
  // Bấm "mở hết" vẫn giữ Chợ đóng tới đúng bước, để tài khoản phụ không tạo ra chỉ để chuyển quà.
  const has = (a, f) => { const k = opener(f), j = a && a.jr; return k < 0 || !j || j.i > k || (!!j.all && f !== 'cho-p2p'); };

  const day = (t) => new Date(t + 7 * 3600e3).toISOString().slice(0, 10); // ngày Việt Nam
  const dayReady = (a, t) => rookie(a) && a.jr.i >= DAY_FROM && a.jr.d.n < DAYS.length && a.jr.d.day !== day(t);
  const mocReady = (a) => !!(a && a.jr) && !step(a) && (a.tower || 0) >= ((a.jr.m || 0) + 1) * 5;

  const api = { DONE, CHAPS, STEPS, DAYS, DAY_FROM, FEATURES, milestone, start, old, step, rookie, count, ready, opener, has, day, dayReady, mocReady };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.jr = api;
})();
