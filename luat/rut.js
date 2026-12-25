// Rút Hub ra Pi, trả bằng tay. Game chỉ khóa Hub và ghi sổ; người quản trị tự chuyển Pi trong Pi Wallet của mình.
// Hub đi qua các ngăn: hub (khả dụng) -> lockH (đang khóa) -> payH (đang chuyển) -> paidH (đã trả).
const A = require('../js/account.js'), { RUT: C } = require('./cau-hinh.js');
const { fail, money } = A;
const ADDR = /^G[A-Z2-7]{55}$/, TX = /^[0-9a-f]{64}$/i, DEMO = /^DEMO-[\w-]{4,40}$/;

module.exports = ({ players, book, now, isAdmin }) => {
  const feeOf = (h) => Math.ceil(h * C.FEE * 100) / 100;
  const quote = (h) => ({ h, fee: feeOf(h), pi: money(h - feeOf(h)) / C.HUB_PER_PI });
  const note = (a, text) => { a.log = [{ at: now(), text }, ...(a.log || [])].slice(0, 50); };

  function ask(id, body) {
    const p = players[id], a = p.acct, h = body.h, addr = String(body.addr || '').trim().toUpperCase();
    if (!Number.isInteger(h) || h < C.MIN) fail(`Rút ít nhất ${C.MIN} H, số nguyên`);
    if (/^S[A-Z2-7]{55}$/.test(addr)) fail('Đây là khóa bí mật của ví. Đừng đưa cho ai! Hãy dán địa chỉ ví bắt đầu bằng G');
    if (!ADDR.test(addr)) fail('Địa chỉ ví Pi phải bắt đầu bằng G và dài 56 ký tự');
    if (h > A.free(a)) fail(`Bạn chỉ rút được ${A.free(a)} H. Hub được tặng chỉ dùng trong game`);
    if (book.wd.filter((w) => w.pid === id && w.st === 'wait').length >= C.MAX_OPEN) fail(`Tối đa ${C.MAX_OPEN} yêu cầu đang chờ`);
    const no = 'RUT-' + String(++book.wdNext).padStart(6, '0'), q = quote(h);
    // Trừ khỏi phần rút được chứ không đụng Hub tặng.
    const promo = a.promo; a.promo = 0;
    A.move(a, 'hub', -h, `Khóa để rút ${no}`);
    a.promo = promo;
    a.lockH = money(a.lockH + h);
    book.wd.push({ no, pid: id, h, fee: q.fee, pi: q.pi, addr, st: 'wait', at: now(), demo: !!p.test });
    return `Đã gửi yêu cầu ${no}, khóa ${h} H`;
  }

  const back = (w) => { const a = players[w.pid].acct, k = w.claim ? 'payH' : 'lockH'; a[k] = money(a[k] - w.h); A.move(a, 'hub', w.h, `Trả lại Hub của ${w.no}`); };
  function cancel(id, no) {
    const w = book.wd.find((x) => x.no === no && x.pid === id) || fail('Không có yêu cầu này');
    if (w.st !== 'wait') fail('Yêu cầu này đã xử lý xong');
    if (w.claim) fail('Quản trị viên đang chuyển Pi, không hủy được nữa');
    back(w);
    Object.assign(w, { st: 'rejected', why: 'Người chơi tự hủy', doneAt: now(), by: id });
    return `Đã hủy ${no}, trả lại ${w.h} H`;
  }

  function admin(id, body) {
    if (!isAdmin(id)) fail('Chỉ quản trị viên được vào');
    if (body.do === 'list') return '';
    const w = book.wd.find((x) => x.no === body.no) || fail('Không có yêu cầu này'), a = players[w.pid].acct;
    if (w.pid === id) fail('Không được tự duyệt yêu cầu của chính mình');
    if (w.st !== 'wait') fail('Yêu cầu này đã xử lý xong');
    if (body.do === 'claim') {
      if (w.claim) fail(w.claim === id ? 'Bạn đã nhận lệnh này' : 'Quản trị viên khác đang xử lý');
      a.lockH = money(a.lockH - w.h); a.payH = money(a.payH + w.h);
      Object.assign(w, { claim: id, claimAt: now() });
      return `Đã nhận ${w.no}, hãy chuyển ${w.pi} Pi`;
    }
    if (body.do === 'reject') {
      if (w.claim && w.claim !== id) fail('Quản trị viên khác đang xử lý');
      const why = String(body.why || '').trim().slice(0, 200) || fail('Hãy ghi lý do từ chối');
      back(w);
      Object.assign(w, { st: 'rejected', why, doneAt: now(), by: id });
      note(a, `${w.no} bị từ chối: ${why}. Đã trả lại ${w.h} H`);
      return `Đã từ chối ${w.no}, trả lại ${w.h} H`;
    }
    if (body.do === 'paid') {
      if (w.claim !== id) fail('Hãy bấm nhận lệnh trước khi chuyển');
      const tx = String(body.tx || '').trim();
      if (w.demo ? !DEMO.test(tx) : !TX.test(tx)) fail(w.demo ? 'Yêu cầu của acc thử: nhập mã dạng DEMO-xxxx, không có Pi thật' : 'Mã giao dịch Pi gồm 64 ký tự 0-9, a-f');
      if (book.wd.some((x) => x.tx && x.tx.toLowerCase() === tx.toLowerCase())) fail('Mã giao dịch này đã dùng cho yêu cầu khác');
      a.payH = money(a.payH - w.h); a.paidH = money(a.paidH + w.h); // tới đây Hub mới bị trừ vĩnh viễn
      Object.assign(w, { st: 'paid', tx, doneAt: now(), by: id });
      note(a, `${w.no} đã chuyển ${w.pi} Pi${w.demo ? ' (DEMO, không có Pi thật)' : ''}, mã ${tx}`);
      return `Đã xác nhận ${w.no}`;
    }
    return fail('Không hiểu yêu cầu');
  }

  const nameOf = (id) => (id && players[id] ? players[id].name : '');
  const mine = (id) => book.wd.filter((w) => w.pid === id).slice(-30).reverse().map(({ pid, by, claim, claimAt, ...w }) => ({ ...w, sending: !!claim && w.st === 'wait' }));
  const all = () => [...book.wd].reverse().slice(0, 300).map((w) => ({ ...w, name: nameOf(w.pid), byName: nameOf(w.by), claimName: nameOf(w.claim) }));
  return { ask, cancel, admin, mine, all, quote, rule: C };
};
