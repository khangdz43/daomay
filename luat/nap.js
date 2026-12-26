// Nạp H hoặc xu bằng Pi, theo luồng thanh toán chính thức của Pi (người chơi trả cho ứng dụng):
//   tạo đơn -> Pi.createPayment trên trình duyệt -> máy chủ duyệt (/approve) -> người chơi ký trong Pi Wallet -> máy chủ hoàn tất (/complete) -> cộng tiền.
// Khóa API chỉ nằm ở biến môi trường PI_API_KEY của máy chủ. Tiền chỉ được cộng khi Pi trả lời /complete thành công.
// Chưa có khóa thì không nạp thật được; acc thử có nút nạp DEMO, luôn ghi rõ là không có Pi thật.
const A = require('../js/account.js'), { NAP: C, RUT } = require('./cau-hinh.js');
const { fail, money } = A;
const API = 'https://api.minepi.com/v2/payments/', PAY = /^[\w-]{6,80}$/, TX = /^[0-9a-f]{64}$/i;

module.exports = ({ players, book, now, save = () => {}, key = process.env.PI_API_KEY || '', sandbox = process.env.PI_SANDBOX === '1', http = fetch }) => {
  const note = (a, text) => { a.log = [{ at: now(), text }, ...(a.log || [])].slice(0, 50); };
  const busy = new Set(); // đơn đang chờ Pi trả lời, để không cộng hai lần
  const rate = { hub: RUT.HUB_PER_PI, xu: RUT.HUB_PER_PI * C.XU_PER_HUB }, unit = { hub: 'H', xu: 'xu' };

  async function pi(path, body) {
    const cut = AbortSignal.timeout(C.TIMEOUT);
    let r;
    try { r = await http(API + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Key ' + key, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: cut }); } catch { fail('Chưa nối được tới Pi, hãy thử lại sau ít phút'); }
    if (!r.ok) fail(`Pi từ chối yêu cầu (mã ${r.status})`);
    return r.json();
  }
  const mineOf = (id, no) => book.dep.find((d) => d.no === no && d.pid === id) || fail('Không có đơn nạp này');

  function credit(d) {
    if (d.st === 'paid') return;
    const a = players[d.pid].acct;
    d.st = 'paid'; d.doneAt = now();
    A.move(a, d.to, d.get, `Nạp ${d.no}${d.demo ? ' (DEMO)' : ''}`);
    note(a, `${d.no}: ${d.demo ? 'nạp DEMO, không có Pi thật' : `đã nhận ${d.pi} Pi`}, cộng ${d.get} ${unit[d.to]}`);
  }

  function create(id, { pi: amount, to }) {
    if (to !== 'hub' && to !== 'xu') fail('Hãy chọn nạp H hay xu');
    if (typeof amount !== 'number' || !Number.isFinite(amount) || Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6) fail('Số Pi tối đa 2 chữ số thập phân');
    amount = Math.round(amount * 100) / 100;
    if (amount < C.MIN || amount > C.MAX) fail(`Mỗi lần nạp từ ${C.MIN} tới ${C.MAX} Pi`);
    const p = players[id];
    if (!p.test && !key) fail('Chủ game chưa bật nạp Pi');
    // Đơn chưa trả thì bỏ khi mở đơn mới; đơn đã duyệt giữ lại vì người chơi có thể đã ký chuyển.
    for (const d of book.dep) if (d.pid === id && d.st === 'new') d.st = 'dropped';
    const d = { no: 'NAP-' + String(++book.depNext).padStart(6, '0'), pid: id, pi: amount, to, get: money(amount * rate[to]), st: 'new', at: now(), demo: !!p.test };
    book.dep.push(d);
    if (book.dep.length > 5000) { const i = book.dep.findIndex((x) => x.st === 'dropped'); if (i >= 0) book.dep.splice(i, 1); }
    if (d.demo) { credit(d); return `${d.no}: nạp DEMO, cộng ${d.get} ${unit[to]}. Không có Pi thật nào được chuyển`; }
    return '';
  }

  // Khoản trả trên Pi phải khớp đơn: đúng chiều, đúng số Pi, đúng mã đơn, đúng mạng.
  function match(d, q) {
    if (!q || q.direction !== 'user_to_app' || Math.abs(Number(q.amount) - d.pi) > 1e-7 || !q.metadata || q.metadata.no !== d.no) fail('Khoản trả không khớp đơn nạp');
    if (q.network !== (sandbox ? 'Pi Testnet' : 'Pi Network')) fail('Khoản trả ở sai mạng Pi');
    if (q.status.cancelled || q.status.user_cancelled) fail('Khoản trả đã bị hủy');
  }
  async function lock(d, f) { if (busy.has(d.no)) fail('Đơn này đang được xử lý'); busy.add(d.no); try { return await f(); } finally { busy.delete(d.no); } }

  const approve = (id, { no, pay }) => {
    const d = mineOf(id, no);
    if (!key) fail('Chủ game chưa bật nạp Pi');
    if (!PAY.test(String(pay))) fail('Mã thanh toán sai');
    if (d.st === 'approved' && d.pay === pay) return '';
    if (d.st !== 'new') fail('Đơn này không còn chờ trả');
    if (book.dep.some((x) => x.pay === pay)) fail('Mã thanh toán đã dùng cho đơn khác');
    return lock(d, async () => {
      const q = await pi(pay);
      match(d, q);
      if (d.st !== 'new') fail('Đơn này không còn chờ trả');
      Object.assign(d, { st: 'approved', pay }); save(); // ghi mã trước khi duyệt, để đơn trả rồi luôn tìm lại được
      if (!q.status.developer_approved) try { await pi(pay + '/approve', {}); } catch (e) { d.st = 'new'; delete d.pay; throw e; }
      return '';
    });
  };
  // Gọi lại nhiều lần vẫn chỉ cộng một lần. Không có mã đơn thì tìm theo mã thanh toán (đơn trả dở lần trước).
  const complete = (id, { no, pay, tx }) => {
    const d = no ? mineOf(id, no) : book.dep.find((x) => x.pid === id && x.pay === pay) || fail('Không có đơn nạp này');
    if (!key) fail('Chủ game chưa bật nạp Pi');
    if (d.pay !== pay) fail('Mã thanh toán không khớp đơn');
    if (d.st === 'paid') return 'Đơn này đã được cộng rồi';
    if (d.st !== 'approved') fail('Đơn này chưa được duyệt');
    if (!TX.test(String(tx))) fail('Mã giao dịch sai');
    if (book.dep.some((x) => x !== d && x.tx && x.tx.toLowerCase() === tx.toLowerCase())) fail('Mã giao dịch đã dùng cho đơn khác');
    return lock(d, async () => {
      let q = await pi(pay);
      match(d, q);
      if (!q.status.developer_completed) q = await pi(pay + '/complete', { txid: tx });
      if (!q.status || !q.status.developer_completed || !q.status.transaction_verified) fail('Pi chưa xác nhận giao dịch, hãy thử lại sau');
      if (q.transaction && q.transaction.txid && q.transaction.txid.toLowerCase() !== tx.toLowerCase()) fail('Mã giao dịch không khớp');
      d.tx = tx; credit(d);
      return `Đã nhận ${d.pi} Pi, cộng ${d.get} ${unit[d.to]}`;
    });
  };
  const run = (id, b) => (b.do === 'nap' ? create(id, b) : b.do === 'napDuyet' ? approve(id, b) : complete(id, b));
  const mine = (id) => book.dep.filter((d) => d.pid === id && (d.st === 'paid' || d.st === 'approved' || d.st === 'new')).slice(-20).reverse().map(({ pid, ...d }) => d);
  const all = () => book.dep.filter((d) => d.st === 'paid' || d.st === 'approved').slice(-300).reverse().map((d) => ({ ...d, name: (players[d.pid] || {}).name }));
  return { run, mine, all, info: (id) => ({ on: !!key || !!players[id].test, live: !!key && !players[id].test, sandbox, min: C.MIN, max: C.MAX, rate }) };
};
