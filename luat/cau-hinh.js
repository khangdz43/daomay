// Mọi con số cân bằng ở phía máy chủ. Sửa ở đây rồi khởi động lại máy chủ là có hiệu lực.
const PHUT = 60e3, GIO = 3600e3, NGAY = 24 * GIO;
// Bản thử nghiệm trong HubPi (hub/chay.js bật): đóng nạp và rút, H thưởng cũng không rút được.
const THU_NGHIEM = process.env.THU_NGHIEM === '1';
module.exports = {
  GIO, NGAY, THU_NGHIEM,
  // Bản thử nghiệm: mỗi người (cũ và mới) nhận thêm một lần, cùng 500 H và 500 xu ban đầu, gộp lại là 10.000 Hub ảo, không rút được.
  QUA_THU: { hub: 4500, xu: 4500 },

  // Rút H ra Pi: người thật chuyển, game không tự gửi. FEE = 0 nghĩa là không thu phí.
  RUT: { HUB_PER_PI: 100, MIN: 100, FEE: 0, MAX_OPEN: 3 },

  // Nạp bằng Pi: 1 Pi đổi được đúng bằng số H khi rút, hoặc số xu tương đương.
  NAP: { XU_PER_HUB: 1, MIN: 0.1, MAX: 100, TIMEOUT: 12000 },

  // Vườn. `yield`: tỉ lệ ra 1, 2, 3 củ/quả. Cây thứ ba là ngô: thức ăn gà quen thuộc nhất, lâu lớn nhất nên giá cao nhất.
  VUON: {
    CROPS: {
      'ca-chua': { seed: 3, time: 20 * PHUT, yield: [50, 35, 15] },
      'khoai-tay': { seed: 4, time: 40 * PHUT, yield: [45, 38, 17] },
      ngo: { seed: 5, time: 60 * PHUT, yield: [40, 40, 20] }
    },
    PLOTS: 4, MAX_PLOTS: 12, PLOT_COST: (n) => 25 * (n - 3), // giá mở ô thứ n+1
    HEN: 15, COOPS: 3, MAX_COOPS: 12, COOP_COST: (n) => 30 * (n - 2), COOP_EGGS: (n) => 8 * (n - 2), // mở thêm chuồng: xu và tổng trứng đã thu
    FAST: 40e3, // vài lượt đầu trong Hành trình lớn nhanh từng này
    STARVE: 24 * GIO, WARN: [12, 6, 2], // còn từng này giờ thì cảnh báo
    LAY: 3 * GIO, NEST: 4, // 3 giờ một trứng, ổ chứa tối đa 4
    // Ao cá: mỗi con chiếm một chỗ, lớn xong đợi vớt, không chết. Cho ăn một lần mỗi con thì rút ngắn phần thời gian còn lại.
    FISH: { ro: { seed: 5, time: 1 * GIO }, chep: { seed: 8, time: 2 * GIO }, tram: { seed: 13, time: 4 * GIO } },
    POND: 4, MAX_POND: 16, POND_ADD: 2, POND_COST: (n) => 18 * (n - 2), FISH_FEED: 0.3 // mở thêm 2 chỗ mỗi lần; cho ăn bớt 30%
    // Nhà: mỗi cấp cộng thêm vào mọi thứ dưới đây (%), cấp 1 chưa cộng gì. HOUSE_COST[i]: xu để lên cấp i + 2.
    , HOUSE_COST: [40, 80, 140, 220, 320, 450, 620, 820, 1050], HOUSE: { time: 2, lay: 2, fish: 2, crop: 3, egg: 2 }
  },

  // Trứng Bí Ẩn. Giá tăng thật theo lịch: cứ 7 ngày thêm 10 H tính từ ngày mở bán, tới mức trần. DAY: cả máy chủ chỉ mở được từng này quả mỗi ngày.
  TRUNG: { BASE: 200, STEP: 10, EVERY: 7 * NGAY, MAX: 600, DAY: 60 },

  // Tháp Mây, không giới hạn tầng. Tỉ lệ (%) theo tầng f, từ tầng CAP trở lên tính như tầng CAP.
  THAP: {
    RUNS: 15, MIN_SEC: 3, CAP: 15, PER_RUN: 10, // số lượt có đồ mỗi ngày, thời gian tối thiểu mỗi tầng, PER_RUN: mỗi lượt chỉ quay đồ cho từng này tầng cao nhất
    XU: (f) => (f > 20 ? 2 : 1) + (f > 50) + (f > 80) + (f > 100), // tầng 21, 51, 81, 101 mỗi mốc thêm 1 xu
    FIRST: { floor: 5, hub: 5 }, // lượt đầu mỗi ngày qua tầng 5 được Hub tặng (không rút được)
    CR: { trang: [1, 90, 0], xanh: [1, 0, 6], vang: [3, 0, 3], tim: [5, 0, 2], do: [8, 0, 1] }, // [từ tầng, gốc, thêm mỗi tầng]
    FOOD: 35, GEAR: (f) => Math.min(24, 5 + 1.5 * f),
    STAR: (f) => (f < 4 ? [90, 10] : f < 8 ? [60, 32, 8] : f < 15 ? [35, 35, 22, 8] : [22, 34, 30, 14]) // 0, 1, 2, 3 sao
  },

  CHO: {
    MAX_ORDERS: 10, LIVE: 3 * NGAY, MAX_QTY: 99,
    FLAT: 0.1, // pet, trang bị, tinh thể
    // Trứng, lương thực và cá: phí giảm theo hoạt động thật, không theo số tiền nạp.
    TIERS: [
      { fee: 0.3 }, { fee: 0.25, days: 3, harvest: 10 }, { fee: 0.2, days: 7, harvest: 25, match: 10 },
      { fee: 0.15, days: 14, harvest: 60, match: 25, partner: 5 }, { fee: 0.1, days: 30, harvest: 120, match: 50, partner: 10 }
    ],
    PARTNER: { days: 3, match: 5 }, // người mua phải chơi thật mới được tính là một bạn hàng
    BASE: { egg: 2, 'ca-chua': 3, 'khoai-tay': 3, ngo: 4, ro: 6, chep: 10, tram: 17 }, // xu
    GEAR_BASE: [14, 28, 60, 140, 330, 760], GEAR_MIN: 2, RANGE: [0.3, 5]
  },

  // Săn tinh thể, giờ Việt Nam (UTC+7). n: tỉ lệ theo số người online, min/max: tổng cả map, cap: mỗi người nhặt tối đa.
  SAN: {
    HOURS: [4, 12, 22], REACH: 60, // 20 đơn vị là 1 mét trên bản đồ
    KINDS: { trang: { n: 1, min: 5, max: 300, cap: 8 }, xanh: { n: 0.1, min: 1, max: 40, cap: 2 }, vang: { n: 0.05, min: 1, max: 20, cap: 1 }, do: { n: 0.02, min: 1, max: 8, cap: 1, weekend: true } },
    FAIR: 2 // không ai nhặt quá 2 lần phần chia đều
  },

  // Làng chia thành nhiều kênh. Kênh đầu gần đầy thì người mới vào kênh sau; người chơi cũng tự đổi được.
  KENH: { FULL: 40, SOFT: 30, MAX: 20 }, // FULL: tối đa mỗi kênh, SOFT: tới mức này thì mở kênh kế tiếp cho người mới

  // Dân làng do máy điều khiển ở Thế giới (luat/dan-lang.js). MOI_KENH: số người mỗi kênh, khoảng 3/4 có mặt cùng lúc. IT_NHAT: kênh đông người thật vẫn còn từng này.
  // BAO_HIEU: true thì tên hiện "Dân làng 1234" để người chơi biết đây là máy.
  DAN: { MOI_KENH: 24, IT_NHAT: 6, BAO_HIEU: false },

  MUA: {
    WEEK: { win: 3, loss: 1, botWin: 1 }, // điểm tuần
    // Điều kiện nhận thưởng, để không dùng tài khoản phụ tự đấu lấy Pi. Chỉ tính trận với người thật.
    // match: số trận hợp lệ, foes: số đối thủ khác nhau, days: số ngày (UTC) có đấu, same: tối đa bao nhiêu trận với cùng một người được tính.
    NEED: { week: { match: 5, foes: 3, days: 2, same: 3 }, month: { match: 20, foes: 6, days: 5, same: 5 } },
    AGE: 3, // tài khoản phải tạo đủ 3 ngày mới được nhận thưởng, và mới được tính là một đối thủ
    H_RUT_DUOC: !THU_NGHIEM, // Hub thưởng tuần và mùa rút ra Pi được, chủ game trả bằng Pi thật. Hub tặng lúc tạo tài khoản và lượt tháp đầu ngày vẫn không rút được.
    WEEKLY: [[1, { hub: 60, xu: 100, tim: 3 }], [3, { hub: 30, xu: 60, tim: 1 }], [10, { hub: 10, xu: 30, vang: 3 }]],
    MONTHLY: [[1, { hub: 200, xu: 300, do: 3 }], [3, { hub: 100, xu: 180, do: 1 }], [10, { hub: 40, xu: 90, tim: 3 }], [50, { hub: 10, xu: 30, vang: 3 }]],
    ITEM: { xu: 50, vang: 2 } // chủ của anh hùng và pet đứng đầu
  },

  CHAT: { LEN: 200, MAP_LEN: 80, PER_MIN: 12, STRANGER: 3, KEEP: 60, LOG: 30, LOG_AGE: 15 * 60e3, REQ_HOUR: 10, REPORT_DAY: 5 }
};

// Bản trong HubPi chỉ có một loại tiền: gộp phần xu của giải thưởng vào Hub.
if (THU_NGHIEM) for (const z of [...module.exports.MUA.WEEKLY, ...module.exports.MUA.MONTHLY].map((x) => x[1]).concat(module.exports.MUA.ITEM)) { z.hub = (z.hub || 0) + (z.xu || 0); delete z.xu; }
