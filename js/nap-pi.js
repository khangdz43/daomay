// Trả Pi qua Pi SDK chính thức. Trình duyệt chỉ chuyển mã thanh toán; máy chủ mới là nơi duyệt, đối chiếu với Pi và cộng tiền.
DM.pi = (() => {
  const SDK = 'https://sdk.minepi.com/pi-sdk.js';
  let ready = null;
  const load = (sandbox) => ready || (ready = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = SDK;
    s.onload = () => { try { window.Pi.init({ version: '2.0', ...(sandbox ? { sandbox: true } : {}) }); ok(window.Pi); } catch (e) { ready = null; no(e); } };
    s.onerror = () => { ready = null; no(new Error('Không tải được Pi SDK')); };
    document.head.append(s);
  }));
  const send = (b) => DM.net.send('wallet', b);

  // top: cấu hình nạp từ máy chủ. Trả về { note } khi xong, { error } khi hỏng hoặc bị hủy.
  async function pay(top, amount, to) {
    if (!top.sandbox && !/PiBrowser/i.test(navigator.userAgent)) return { error: 'Hãy mở game trong Pi Browser để nạp Pi' };
    try {
      const Pi = await load(top.sandbox);
      // Khoản trả dở từ lần trước phải được hoàn tất trước.
      await Promise.race([Pi.authenticate(['payments'], (p) => { if (p.transaction && p.transaction.txid) send({ do: 'napXong', pay: p.identifier, tx: p.transaction.txid }); }), new Promise((_, no) => setTimeout(() => no(new Error('Pi Browser không trả lời, hãy thử lại')), 30000))]);
      const r = await send({ do: 'nap', pi: amount, to });
      if (r.error) return r;
      const no = r.dep[0].no;
      return await new Promise((done) => {
        Pi.createPayment({ amount, memo: `Đảo Mây ${no}`, metadata: { no } }, {
          onReadyForServerApproval: (id) => send({ do: 'napDuyet', no, pay: id }).then((x) => { if (x.error) done(x); }),
          onReadyForServerCompletion: (id, tx) => send({ do: 'napXong', no, pay: id, tx }).then(done),
          onCancel: () => done({ error: 'Bạn đã hủy, chưa có Pi nào bị trừ' }),
          onError: (e) => done({ error: 'Pi báo lỗi: ' + ((e && e.message) || 'không rõ') })
        });
      });
    } catch (e) { return { error: (e && e.message) || 'Không mở được Pi' }; }
  }
  return { pay };
})();
