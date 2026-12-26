// Kiểm tra phần nối HubPi trên một database TRỐNG (sẽ ghi vào đó):  DATABASE_URL=... PGPASSWORD=... node kiem-tra/hub.js
const { spawn } = require('child_process'), path = require('path'), assert = require('assert'), crypto = require('crypto'), { Client } = require('pg');
const SECRET = 'k'.repeat(40), PORT = 8600 + Math.floor(Math.random() * 90), BASE = `http://127.0.0.1:${PORT}`, MAIN = process.argv[2] || path.join(__dirname, '../hub/chay.js');
let srv, ok = 0, bad = 0, n = 0;
const env = { ...process.env, HUB_SECRET: SECRET, PORT, HOST: '127.0.0.1' };
const start = () => new Promise((yes, no) => { srv = spawn(process.execPath, [MAIN], { env, stdio: ['ignore', 'pipe', 'inherit', 'ipc'] }); srv.stdout.on('data', (d) => /http:/.test(d) && yes()); srv.on('exit', (c) => no(new Error('thoát ' + c))); });
const stop = () => new Promise((yes) => { srv.removeAllListeners('exit'); srv.on('exit', yes); srv.send('stop'); });
const ticket = (v, key = SECRET) => { const b = Buffer.from(JSON.stringify({ name: 'An Nguyễn', exp: Date.now() / 1000 + 60 | 0, ...v })).toString('base64url'); return b + '.' + crypto.createHmac('sha256', key).update('ticket:' + b).digest('hex'); };
const raw = (name, body, token) => fetch(`${BASE}/api/${name}`, { method: 'POST', headers: token ? { Authorization: 'Bearer ' + token } : {}, body: JSON.stringify(body || {}) });
const login = async (v) => (await raw('login', { ticket: ticket(v) })).json();
const call = async (t, name, body) => (await raw(name, { rid: 'r' + ++n, ...body }, t)).json();
const test = async (name, f) => { try { await f(); ok++; console.log('  đạt  ' + name); } catch (e) { bad++; console.log('  HỎNG ' + name + '\n       ' + String(e.stack || e).split('\n').slice(0, 3).join('\n       ')); } };

(async () => {
  await start();
  const a = await login({ uid: 7 });
  await test('người mới có 10.000 Hub ảo, không còn xu, không rút được', () => { assert.equal(a.acct.hub, 10000); assert.equal(a.acct.xu, 0); assert.equal(a.acct.promo, 10000); assert.equal(a.me.name, 'An Nguyễn'); });
  await test('vào lại vẫn là người đó, không được tặng thêm', async () => { const b = await login({ uid: 7 }); assert.equal(b.me.id, a.me.id); assert.equal(b.acct.hub, 10000); assert.notEqual((await login({ uid: 8 })).me.id, a.me.id); });
  await test('vé giả, vé hết hạn, không vé, acc thử đều bị chặn', async () => {
    for (const b of [{ ticket: ticket({ uid: 7 }, 'x'.repeat(40)) }, { ticket: ticket({ uid: 7, exp: 1 }) }, {}, { acc: 'test1' }, { token: a.token }, { ticket: a.token }]) assert.equal((await raw('login', b)).status, 401);
    assert.equal((await raw('farm', { do: 'view' }, ticket({ uid: 7 }))).status, 401); // vé không dùng làm phiên được
  });
  await test('tên lạ được làm sạch', async () => { assert.equal((await login({ uid: 9, name: '<img src=x onerror=1>' })).me.name, 'img src=x onerro'); assert.match((await login({ uid: 10, name: '<>' })).me.name, /^Mây \d{4}$/); });
  await test('chỉ quản trị viên HubPi vào được trang quản trị', async () => { assert(!(await call(a.token, 'admin', { do: 'list' })).wd); const q = await login({ uid: 11, admin: true }); await call(q.token, 'acct', { do: 'choose', id: 'moc' }); assert(q.me.admin); assert((await call(q.token, 'admin', { do: 'list' })).reports); });
  await call(a.token, 'acct', { do: 'choose', id: 'van' });
  await test('đóng nạp và rút, chỉ còn Hub nên không đổi sang xu', async () => {
    for (const b of [{ do: 'nap', pi: 1, to: 'xu' }, { do: 'ask', h: 100, addr: 'G' + 'B'.repeat(55) }, { do: 'napDuyet' }, { do: 'cancel', no: 'RUT-000001' }]) assert.match((await call(a.token, 'wallet', b)).error, /thử nghiệm/);
    await call(a.token, 'jr', { do: 'all' }); assert.match((await call(a.token, 'acct', { do: 'toxu', n: 100 })).error, /một loại tiền/); const r = await call(a.token, 'acct', { do: 'gear', id: 'giay-van' }); assert(!r.error, r.error); assert.equal(r.acct.hub, 10000 - 100); assert.equal(r.acct.xu, 0); // giá ghi bằng xu, trừ vào Hub
  });
  await test('chuyển Hub từ HubPi bị từ chối hẳn, sai khóa thì 403', async () => { const f = (k) => fetch(BASE + '/internal/hub/transfer', { method: 'POST', headers: { 'X-Hub-Secret': k }, body: '{}' }); const r = await (await f(SECRET)).json(); assert.equal(r.ok, false); assert.match(r.error, /thử nghiệm/); assert.equal((await f('sai')).status, 403); });
  await test('không phục vụ file nào', async () => { for (const u of ['/', '/index.html', '/js/data.js', '/may-chu.js']) assert.equal((await fetch(BASE + u)).status, 404); assert.equal((await fetch(BASE + '/healthz')).status, 200); });
  await test('máy chủ thứ hai không chạy chồng lên cùng database', async () => { const c = spawn(process.execPath, [MAIN], { env: { ...env, PORT: PORT + 100 }, stdio: 'ignore' }); assert.equal(await new Promise((y) => c.on('exit', y)), 1); });
  await test('tắt rồi mở lại: dữ liệu, phiên chơi và sổ cái còn nguyên', async () => {
    await stop(); await start();
    const r = await call(a.token, 'farm', { do: 'view' }); assert.equal(r.acct.hub, 9900); assert.equal(r.acct.xu, 0); assert.equal((await login({ uid: 7 })).me.id, a.me.id);
    const c = new Client({ connectionString: process.env.DATABASE_URL }); await c.connect(); const q = await c.query("SELECT count(*)::int AS n FROM daomay.v1_so_cai WHERE id = $1 AND data->>'cur' = 'hub'", [a.me.id]); await c.end(); assert.equal(q.rows[0].n, 4); // hai phần quà chơi thử, gộp xu, mua giày
  });
  await test('Đấu P2P chạy trọn một trận với máy', async () => { const r = await raw('fight', {}, a.token); assert.match(r.headers.get('content-type'), /event-stream/); const l = (await r.text()).trim().split('\n').map((x) => JSON.parse(x)); assert.equal(l.at(-1).k, 'end'); });
  await stop();
  console.log(`\n${ok} đạt, ${bad} hỏng`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); if (srv) srv.kill(); process.exit(1); });
