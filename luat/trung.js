// Trứng Bí Ẩn: giá tăng dần theo lịch và số trứng mỗi ngày có hạn, tính chung cả máy chủ.
const A = require('../js/account.js'), { TRUNG: C, GIO } = require('./cau-hinh.js');

module.exports = ({ players, book, now, rng = Math.random }) => {
  const today = () => { const day = new Date(now() + 7 * GIO).toISOString().slice(0, 10), e = book.egg; if (e.day !== day) { e.day = day; e.sold = 0; } return e; }; // ngày Việt Nam
  const step = () => Math.max(0, Math.floor((now() - book.egg.from) / C.EVERY));
  const price = () => Math.min(C.MAX, C.BASE + C.STEP * step());
  const info = () => { const e = today(), p = price(); return { price: p, left: Math.max(0, C.DAY - e.sold), day: C.DAY, next: p < C.MAX ? { price: Math.min(C.MAX, p + C.STEP), at: book.egg.from + (step() + 1) * C.EVERY } : null, now: now() }; };
  // Trình duyệt gửi kèm giá đang hiện; giá vừa đổi thì hỏi lại chứ không trừ giá mới.
  function open(id, seen) {
    const e = today(), p = price(), a = players[id].acct;
    // Vé quà: cùng tỉ lệ cố định, không tốn H và không tính vào số trứng bán trong ngày.
    if (a.ve > 0) { const got = A.hatch(a, 0, rng); a.ve--; return got; }
    if (e.sold >= C.DAY) A.fail('Hôm nay đã hết trứng, mai có thêm nhé');
    if (seen !== p) A.fail(`Giá trứng bây giờ là ${p} H, hãy bấm lại để đồng ý`);
    const got = A.hatch(a, p, rng);
    e.sold++;
    return got;
  }
  return { info, open, price };
};
