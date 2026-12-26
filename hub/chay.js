// Chạy Đảo Mây trong HubPi: đọc dữ liệu từ Postgres rồi mới mở máy chủ game. frontend/chay.mjs gọi file này (đã đóng gói).
//   HUB_SECRET     khóa chung với HubPi, từ 32 ký tự
//   DATABASE_URL   database của HubPi (mật khẩu ở PGPASSWORD)
(async () => {
  const secret = (process.env.HUB_SECRET || '').trim();
  if (secret.length < 32) throw new Error('HUB_SECRET phải dài ít nhất 32 ký tự');
  // HubPi giữ tài khoản và tiền: không acc thử, không cổng Pi riêng của game, không tự tắt.
  Object.assign(process.env, { ACC_TEST: '0', TU_DUNG: '0', QUAN_TRI: '', PI_API_KEY: '', THU_NGHIEM: '1' });
  const kho = await require('./kho.js')(process.env.DATABASE_URL);
  global.DAO_MAY_HUB = { ...require('./ve.js')(secret), kho, data: await kho.load() };
  require('../may-chu.js');
})().catch((e) => { console.error('Không mở được Đảo Mây:', e.message); process.exit(1); });
