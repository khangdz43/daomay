// Nhiệm vụ hằng ngày và sự kiện tuần. Máy chủ và trình duyệt dùng chung; đếm và trao quà ở luat/nhiem-vu.js.
// Tiến độ: acct.nv = { day, n: { việc: số lần }, c: [mã đã nhận] }, acct.sk = { w: số tuần, pt, day, dp: điểm hôm nay, c: [mốc đã nhận] }.
// Quà chỉ gồm xu, EXP, tinh thể, nông sản và vé trứng, không có H rút được.
(() => {
  const J = typeof module !== 'undefined' ? require('./hanh-trinh.js') : window.DM.jr;
  // need: cần làm mấy lần, go: màn để làm, f: tính năng phải mở trước.
  const QUESTS = [
    { id: 'run', icon: '⚔️', text: 'Leo tháp 3 lượt', need: 3, go: 'leo-thap', gift: { exp: 100, xu: 5 } },
    { id: 'floor', icon: '🗼', text: 'Vượt 15 tầng tháp', need: 15, go: 'leo-thap', gift: { exp: 150, cr: { trang: 3 } } },
    { id: 'boss', icon: '🐲', text: 'Hạ 3 trùm tháp', need: 3, go: 'leo-thap', gift: { exp: 120, cr: { xanh: 2 } } },
    { id: 'perfect', icon: '✨', text: 'Đỡ, né Hoàn hảo 15 lần', need: 15, go: 'leo-thap', gift: { exp: 100, cr: { trang: 2 } } },
    { id: 'ult', icon: '💥', text: 'Tung 6 tuyệt chiêu', need: 6, go: 'leo-thap', gift: { exp: 100, xu: 4 } },
    { id: 'plant', icon: '🌱', text: 'Trồng 5 cây', need: 5, go: 'vuon', f: 'vuon', gift: { exp: 60, seed: 1 } },
    { id: 'harvest', icon: '🧺', text: 'Thu hoạch 8 cây', need: 8, go: 'vuon', f: 'vuon', gift: { exp: 80, xu: 6 } },
    { id: 'hen', icon: '🐔', text: 'Cho gà ăn 2 lần', need: 2, go: 'vuon', f: 'ga', gift: { exp: 60, food: 1 } },
    { id: 'eggs', icon: '🥚', text: 'Nhặt 4 quả trứng', need: 4, go: 'vuon', f: 'ga', gift: { exp: 80, xu: 5 } },
    { id: 'fish', icon: '🎣', text: 'Vớt 3 con cá', need: 3, go: 'vuon', f: 'ao', gift: { exp: 80, xu: 5 } },
    { id: 'pet', icon: '🐾', text: 'Cho pet ăn 3 lần', need: 3, go: 'doi-hinh', gift: { exp: 80, food: 1 } },
    { id: 'petup', icon: '⬆️', text: 'Lên cấp cho pet 1 lần', need: 1, go: 'doi-hinh', gift: { exp: 100, xu: 4 } },
    { id: 'gearup', icon: '⭐', text: 'Nâng sao một món trang bị', need: 1, go: 'trang-bi', f: 'trang-bi', gift: { exp: 120, cr: { xanh: 2 } } },
    { id: 'say', icon: '💬', text: 'Trò chuyện ở Thế giới', need: 1, go: 'ban-do', f: 'ban-do', gift: { exp: 60, xu: 3 } },
    { id: 'dau', icon: '🥊', text: 'Đấu P2P 3 trận', need: 3, go: 'dau-truong', f: 'dau-truong', gift: { exp: 120, xu: 6 } },
    { id: 'win', icon: '🏆', text: 'Thắng 1 trận P2P', need: 1, go: 'dau-truong', f: 'dau-truong', gift: { exp: 100, cr: { vang: 1 } } }
  ];
  // Rương theo số nhiệm vụ đã nhận quà trong ngày.
  const BOXES = [{ id: 'b4', need: 4, gift: { xu: 10, cr: { trang: 5 } } }, { id: 'b8', need: 8, gift: { xu: 20, cr: { xanh: 4, vang: 2 } } }, { id: 'b12', need: 12, gift: { xu: 30, cr: { tim: 2 }, food: 2 } }];

  // Mỗi tuần một lễ hội, xoay vòng. Việc nào cũng có điểm, việc hợp chủ đề được nhân HOT.
  const POINT = { floor: 1, boss: 3, harvest: 1, eggs: 1, fish: 2, pet: 1, petup: 3, gearup: 5, dau: 3, win: 3, quest: 4 }, HOT = 3, CAP = 100;
  const NAMES = { floor: 'Vượt một tầng tháp', boss: 'Hạ một trùm tháp', harvest: 'Thu hoạch một cây', eggs: 'Nhặt một quả trứng', fish: 'Vớt một con cá', pet: 'Cho pet ăn', petup: 'Lên cấp cho pet', gearup: 'Nâng sao trang bị', dau: 'Đấu một trận P2P', win: 'Thắng một trận P2P', quest: 'Xong một nhiệm vụ ngày' };
  const GO = { floor: 'leo-thap', boss: 'leo-thap', harvest: 'vuon', eggs: 'vuon', fish: 'vuon', pet: 'doi-hinh', petup: 'doi-hinh', gearup: 'trang-bi', dau: 'dau-truong', win: 'dau-truong', quest: 'nhiem-vu' };
  const EVENTS = [
    { id: 'tinh-the', icon: '💎', name: 'Lễ Hội Tinh Thể', text: 'Tháp Mây rung chuyển, tinh thể tuôn ra khắp nơi.', color: '#B05CFF', hot: ['floor', 'boss', 'gearup'], gifts: [{ cr: { trang: 15 } }, { cr: { xanh: 12 } }, { cr: { vang: 10 }, xu: 20 }, { cr: { tim: 8 } }, { cr: { do: 6 }, ve: 1 }] },
    { id: 'mua-gat', icon: '🌾', name: 'Mùa Gặt Vàng', text: 'Cả đảo rủ nhau ra đồng, ao cá đầy ắp.', color: '#F2B63A', hot: ['harvest', 'eggs', 'fish'], gifts: [{ seed: 3, xu: 15 }, { food: 5 }, { xu: 40, cr: { xanh: 8 } }, { food: 8, cr: { vang: 8 } }, { xu: 80, ve: 1 }] },
    { id: 'vo-dai', icon: '🥊', name: 'Đại Hội Võ Đài', text: 'Trống đã nổi, các anh hùng lên sàn.', color: '#FF5A4A', hot: ['dau', 'win', 'boss'], gifts: [{ xu: 20, exp: 200 }, { cr: { xanh: 10 } }, { cr: { vang: 10 }, exp: 400 }, { cr: { tim: 6 }, gear: ['choang-*'] }, { xu: 60, ve: 1, gear: ['kiem-*'] }] },
    { id: 'thu-cung', icon: '🐾', name: 'Ngày Hội Thú Cưng', text: 'Pet nào cũng được cưng, chăm nhiều quà nhiều.', color: '#3FC98A', hot: ['pet', 'petup', 'eggs'], gifts: [{ food: 4 }, { xu: 25, food: 4 }, { ve: 1 }, { xu: 50, cr: { tim: 4 } }, { ve: 2 }] }
  ];
  const MARKS = [60, 150, 280, 440, 600];

  const DAY = 864e5, vn = (t) => Math.floor((t + 7 * 3600e3) / DAY); // số ngày, giờ Việt Nam
  const week = (t) => Math.floor((vn(t) + 3) / 7), endOf = (t) => ((week(t) + 1) * 7 - 3) * DAY - 7 * 3600e3; // tuần đổi lúc 0 giờ thứ Hai
  const weekend = (t) => (vn(t) + 3) % 7 >= 5, event = (t) => EVENTS[week(t) % EVENTS.length], cap = (t) => CAP * (weekend(t) ? 2 : 1);
  const rate = (k, t) => (POINT[k] || 0) * (event(t).hot.includes(k) ? HOT : 1) * (weekend(t) ? 2 : 1);
  // Bản hôm nay và bản tuần này; sang ngày hoặc tuần mới thì bắt đầu lại.
  const nv = (a, t) => (a.nv && a.nv.day === J.day(t) ? a.nv : { day: J.day(t), n: {}, c: [] });
  function sk(a, t) { const q = a.sk && a.sk.w === week(t) ? a.sk : { w: week(t), pt: 0, day: '', dp: 0, c: [] }; return q.day === J.day(t) ? q : { ...q, day: J.day(t), dp: 0 }; }

  const list = (a, t) => { const q = nv(a, t); return QUESTS.map((x) => ({ ...x, open: !x.f || J.has(a, x.f), n: Math.min(x.need, q.n[x.id] || 0), got: q.c.includes(x.id) })); };
  const boxes = (a, t) => { const q = nv(a, t), n = QUESTS.filter((x) => q.c.includes(x.id)).length; return BOXES.map((x) => ({ ...x, n: Math.min(x.need, n), got: q.c.includes(x.id) })); };
  const marks = (a, t) => { const q = sk(a, t); return MARKS.map((need, i) => ({ i, need, gift: event(t).gifts[i], n: Math.min(need, q.pt), got: q.c.includes(i) })); };
  const ripe = (l) => l.filter((x) => !x.got && x.n >= x.need).length;
  const due = (a, t) => ripe(list(a, t)) + ripe(boxes(a, t)), dueEvent = (a, t) => ripe(marks(a, t));

  const api = { QUESTS, BOXES, EVENTS, MARKS, NAMES, GO, POINT, HOT, CAP, week, endOf, weekend, event, cap, rate, nv, sk, list, boxes, marks, due, dueEvent };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.nv = api;
})();
