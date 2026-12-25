// Mọi con số cân bằng ở phía máy chủ. Sửa ở đây rồi khởi động lại máy chủ là có hiệu lực.
const GIO = 3600e3, NGAY = 24 * GIO;
module.exports = {
  GIO, NGAY,

  // Rút H ra Pi: người thật chuyển, game không tự gửi. FEE = 0 nghĩa là không thu phí.
  RUT: { HUB_PER_PI: 100, MIN: 100, FEE: 0, MAX_OPEN: 3 },

  // Vườn. `yield`: tỉ lệ ra 1, 2, 3 củ/quả. Cây thứ ba là ngô: thức ăn gà quen thuộc nhất, lâu lớn nhất nên giá cao nhất.
  VUON: {
    CROPS: {
      'ca-chua': { seed: 2, time: 1 * GIO, yield: [50, 35, 15] },
      'khoai-tay': { seed: 3, time: 2 * GIO, yield: [45, 38, 17] },
      ngo: { seed: 4, time: 3 * GIO, yield: [40, 40, 20] }
    },
    PLOTS: 4, MAX_PLOTS: 12, PLOT_COST: (n) => 20 * (n - 3), // giá mở ô thứ n+1
    HEN: 10, COOPS: 3, MAX_COOPS: 12, COOP_COST: (n) => 25 * (n - 2), COOP_EGGS: (n) => 8 * (n - 2), // mở thêm chuồng: xu và tổng trứng đã thu
    STARVE: 24 * GIO, WARN: [12, 6, 2], // còn từng này giờ thì cảnh báo
    LAY: 8 * GIO, NEST: 3 // 8 giờ một trứng, ổ chứa tối đa 3
  },

  // Tháp Mây. Tỉ lệ (%) theo tầng f (1 tới 10).
  THAP: {
    RUNS: 15, MIN_SEC: 4, // số lượt có đồ mỗi ngày, thời gian tối thiểu mỗi tầng
    XU: 1, FIRST: { floor: 5, hub: 5 }, // lượt đầu mỗi ngày qua tầng 5 được Hub tặng (không rút được)
    CR: { trang: [1, 90, 0], xanh: [1, 0, 6], vang: [3, 0, 3], tim: [5, 0, 2], do: [8, 0, 1] }, // [từ tầng, gốc, thêm mỗi tầng]
    FOOD: 35, GEAR: (f) => 5 + 1.5 * f,
    STAR: (f) => (f < 4 ? [90, 10] : f < 8 ? [60, 32, 8] : [35, 35, 22, 8]), // 0, 1, 2, 3 sao
    ASC: 0.15 // mỗi bậc Mây tăng 15% cơ hội
  },

  CHO: {
    MAX_ORDERS: 10, LIVE: 3 * NGAY, MAX_QTY: 99,
    FLAT: 0.1, // pet, trang bị, tinh thể (tính bằng Hub)
    // Trứng và lương thực (tính bằng xu): phí giảm theo hoạt động thật, không theo số tiền nạp.
    TIERS: [
      { fee: 0.3 }, { fee: 0.25, days: 3, harvest: 10 }, { fee: 0.2, days: 7, harvest: 25, match: 10 },
      { fee: 0.15, days: 14, harvest: 60, match: 25, partner: 5 }, { fee: 0.1, days: 30, harvest: 120, match: 50, partner: 10 }
    ],
    PARTNER: { days: 3, match: 5 }, // người mua phải chơi thật mới được tính là một bạn hàng
    BASE: { egg: 3, 'ca-chua': 2, 'khoai-tay': 2, ngo: 3 }, // xu
    GEAR_BASE: [10, 20, 45, 110, 260, 600], GEAR_MIN: 2, RANGE: [0.3, 5]
  },

  // Săn tinh thể, giờ Việt Nam (UTC+7). n: tỉ lệ theo số người online, min/max: tổng cả map, cap: mỗi người nhặt tối đa.
  SAN: {
    HOURS: [4, 12, 22], REACH: 46,
    KINDS: { trang: { n: 1, min: 5, max: 300, cap: 8 }, xanh: { n: 0.1, min: 1, max: 40, cap: 2 }, vang: { n: 0.05, min: 1, max: 20, cap: 1 }, do: { n: 0.02, min: 1, max: 8, cap: 1, weekend: true } },
    FAIR: 2 // không ai nhặt quá 2 lần phần chia đều
  },

  MUA: {
    WEEK: { win: 3, loss: 1, botWin: 1 }, // điểm tuần
    // Điều kiện nhận thưởng, để không dùng tài khoản phụ tự đấu lấy Pi. Chỉ tính trận với người thật.
    // match: số trận hợp lệ, foes: số đối thủ khác nhau, days: số ngày (UTC) có đấu, same: tối đa bao nhiêu trận với cùng một người được tính.
    NEED: { week: { match: 5, foes: 3, days: 2, same: 3 }, month: { match: 20, foes: 6, days: 5, same: 5 } },
    AGE: 3, // tài khoản phải tạo đủ 3 ngày mới được nhận thưởng, và mới được tính là một đối thủ
    H_RUT_DUOC: true, // Hub thưởng tuần và mùa rút ra Pi được, chủ game trả bằng Pi thật. Hub tặng lúc tạo tài khoản và lượt tháp đầu ngày vẫn không rút được.
    WEEKLY: [[1, { hub: 60, xu: 100, tim: 3 }], [3, { hub: 30, xu: 60, tim: 1 }], [10, { hub: 10, xu: 30, vang: 3 }]],
    MONTHLY: [[1, { hub: 200, xu: 300, do: 3 }], [3, { hub: 100, xu: 180, do: 1 }], [10, { hub: 40, xu: 90, tim: 3 }], [50, { hub: 10, xu: 30, vang: 3 }]],
    ITEM: { xu: 50, vang: 2 } // chủ của anh hùng và pet đứng đầu
  },

  CHAT: { LEN: 200, PER_MIN: 12, STRANGER: 3, KEEP: 60, REQ_HOUR: 10, REPORT_DAY: 5 }
};
