// Màn dành cho chủ game, không có trong thanh điều hướng: mở bằng #/duyet-rut.
(() => {
  const { esc, row } = DM.ui;
  const MIN_TXID = 8;

  const STATUS = { waiting: 'Chờ xử lý', sending: 'Đang gửi', done: 'Hoàn tất', rejected: 'Từ chối' };

  const waiting = () => `
    <button class="btn-gold" data-key="claim" data-act="claim">Nhận lệnh này</button>
    <button class="btn-reject" data-key="reject" data-act="reject">Từ chối, trả lại Hub</button>`;

  const sending = (s) => `
    <div class="panel txid" data-key="txid">
      <div>Mở Pi Wallet, gửi 4,9 Pi, rồi dán mã giao dịch vào đây.</div>
      <label for="txid">Mã giao dịch (txid)</label>
      <input id="txid" data-input="type" value="${esc(s.txid)}" placeholder="Dán txid" autocomplete="off">
      <button class="btn-gold" data-act="check">Đối chiếu blockchain</button>
      <div class="txid__error" role="status">${s.error}</div>
    </div>`;

  const finished = (title, text) => `
    <div class="panel review-done" data-key="done">
      <h2>${title}</h2><div>${text}</div>
      <button class="btn-blue" data-act="reset">Xem lại từ đầu</button>
    </div>`;

  const STEP = {
    waiting,
    sending,
    done: () => finished('Giao dịch khớp', 'Bản thật kiểm tra người gửi, người nhận, số Pi và txid chưa dùng, rồi mới trừ Hub.'),
    rejected: () => finished('Đã trả 500 Hub cho khách', 'Khách nhận thông báo kèm lý do.')
  };

  const fresh = () => ({ status: 'waiting', txid: '', error: '' });

  DM.screen('duyet-rut', {
    title: 'Duyệt rút',
    state: fresh,
    actions: {
      claim: (ctx) => ctx.set({ status: 'sending' }),
      reject: (ctx) => ctx.set({ status: 'rejected' }),
      type: (ctx, txid) => ctx.set({ txid, error: '' }),
      check: (ctx) => ctx.set((s) => (s.txid.trim().length < MIN_TXID ? { error: 'Txid quá ngắn. Hub vẫn đang khóa.' } : { status: 'done' })),
      reset: (ctx) => ctx.set(fresh())
    },
    view: (s) => `
      <header class="review-header"><h1>Duyệt rút</h1><div class="muted">Dành cho chủ game, dữ liệu mẫu</div></header>
      <div class="stack">
        <div class="panel order">
          <div class="order__top"><span class="strong">Lệnh #1042</span><span class="status status--${s.status}">${STATUS[s.status]}</span></div>
          <div class="muted">Gửi đúng</div>
          <div class="order__amount">4,9 Pi</div>
          ${row('Khách', 'mi***an')}${row('Rút', '500 Hub, phí 10')}${row('Địa chỉ, 6 ký tự cuối', '7QK2MX')}
        </div>
        <div class="panel risk">
          <h2>Kiểm tra rủi ro</h2>
          ${row('Tuổi tài khoản', '43 ngày')}${row('Hub từ Chợ P2P', 'Đã qua 24 giờ')}${row('Đổi ví gần đây', 'Không')}${row('Sổ cái khớp với ví Pi', 'Có')}
        </div>
        ${STEP[s.status](s)}
      </div>`
  });
})();
