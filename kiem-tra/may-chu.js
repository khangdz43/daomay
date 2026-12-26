// Chạy máy chủ thật trên BẢN SAO dữ liệu và thử qua HTTP:  node kiem-tra/may-chu.js [file nguoi-choi.json bản cũ]
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dao-may-')), file = path.join(dir, 'nguoi-choi.json'), src = process.argv[2] || path.join(__dirname, '../du-lieu/nguoi-choi.json');
if (fs.existsSync(src)) fs.copyFileSync(src, file);
const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
// Chép thêm một người chơi thường từ acc thử để chắc rằng việc hạ acc thử không đụng tới ai khác.
if (before) { const p = JSON.parse(JSON.stringify(before.players.test1)); delete p.test; delete p.low; p.name = 'Người Cũ'; before.players.cu = p; fs.writeFileSync(file, JSON.stringify(before)); }
const PORT = 8700 + Math.floor(Math.random() * 80), URL = `http://127.0.0.1:${PORT}`;
let srv, ok = 0, bad = 0, n = 0;
const start = () => new Promise((yes, no) => { srv = spawn(process.execPath, [path.join(__dirname, '../may-chu.js')], { env: { ...process.env, PORT, DU_LIEU: dir, TU_DUNG: '0', QUAN_TRI: 'test1', PI_API_KEY: '' } }); srv.stdout.on('data', (d) => /acc test/.test(d) && yes()); srv.stderr.on('data', (d) => process.stdout.write('  [máy chủ] ' + d)); srv.on('exit', () => no(new Error('máy chủ dừng'))); });
const stop = () => new Promise((yes) => { srv.removeAllListeners('exit'); srv.on('exit', yes); srv.kill(); });
const raw = (name, body, token) => fetch(`${URL}/api/${name}`, { method: 'POST', headers: token ? { Authorization: 'Bearer ' + token } : {}, body: JSON.stringify(body || {}) });
const call = async (token, name, body) => (await raw(name, { rid: 'r' + ++n + Math.random(), ...body }, token)).json();
const login = async (b) => (await raw('login', b)).json();
const test = async (name, f) => { try { await f(); ok++; console.log('  đạt  ' + name); } catch (e) { bad++; console.log('  HỎNG ' + name + '\n       ' + String(e.stack || e).split('\n').slice(0, 3).join('\n       ')); } };
const ADDR = 'G' + 'B'.repeat(55);

async function fight(token, act) {
  const r = await raw('fight', {}, token), dec = new TextDecoder(); let buf = '', out = []; out.snaps = [];
  for await (const c of r.body) { buf += dec.decode(c, { stream: true }); const l = buf.split('\n'); buf = l.pop(); for (const x of l) { const m = JSON.parse(x); (m.k === 's' ? out.snaps : out).push(m); } }
  return out;
}
(async () => {
  await start();
  let t1 = await login({ acc: 'test1' }), t2 = await login({ acc: 'test2' });
  if (before && !before.book.v) await test('dữ liệu cũ giữ nguyên: Hub, thẻ, cấp, sao, điểm, lệnh chợ', async () => {
    await call(t1.token, 'farm', { do: 'view' }); await new Promise((r) => setTimeout(r, 900));
    { const old = before.players.cu, now = JSON.parse(fs.readFileSync(file, 'utf8')).players.cu;
      assert.equal(now.acct.hub, old.acct.hub); assert.equal(now.rating, old.rating); assert.equal(now.win, old.win); assert(!now.low); assert.equal(now.acct.hero, old.acct.hero); assert.equal(now.acct.pet, old.acct.pet);
      for (const c of old.acct.cards) { const x = now.acct.cards.find((q) => q.u === c.u); assert(x && x.id === c.id && x.star === c.star && (!c.exp || x.exp === c.exp)); if (/^(moc|lam|hoa|nguyet|van)$/.test(c.id)) assert.equal(x.lv, c.lv); }
    }
    const m = await call(t1.token, 'market', { do: 'list' }); const sold = before.book.orders.filter((o) => ['moc', 'lam', 'hoa', 'nguyet', 'van'].includes(o.item)); assert.equal(m.orders.length, before.book.orders.length - sold.length); assert(m.orders.every((o) => o.kind !== 'hero')); for (const o of sold.filter((x) => x.card)) assert(JSON.parse(fs.readFileSync(file, 'utf8')).players[o.pid].acct.cards.some((c) => c.id === o.item && c.lv === o.card.lv), 'trả lại ' + o.item); assert(fs.existsSync(path.join(dir, 'nguoi-choi.truoc-ngu-hanh.json')));
  });
  if (before) await test('acc thử được hạ cấp, giữ thắng thua, có bản chép trước khi hạ', async () => {
    for (const [id, now] of [['test1', t1], ['test2', t2]]) { const old = before.players[id], hero = before.book.orders.filter((o) => o.pid === id && ['moc', 'lam', 'hoa', 'nguyet', 'van'].includes(o.item)), held = hero.filter((o) => o.side === 'buy').reduce((n, o) => n + o.price * (o.n || 1), 0); assert(now.acct.hub <= 1500 + held * 1.1 && now.me.rating <= 1200); assert(now.acct.cards.every((c) => c.lv <= 10 || hero.some((o) => o.card && o.card.id === c.id))); assert.equal(now.me.win, old.win); assert.equal(now.me.name, old.name); }
    if (!before.players.test1.low) { const keep = JSON.parse(fs.readFileSync(path.join(dir, 'nguoi-choi.truoc-ha-cap.json'), 'utf8')); assert(keep.players.test1.acct.hub >= before.players.test1.acct.hub); assert.equal(keep.players.test1.rating, before.players.test1.rating); }
  });
  let me = await login({});
  await test('acc mới phải chọn anh hùng; refresh và đăng nhập lại vẫn giữ', async () => {
    assert(me.acct.needHero); assert.match((await call(me.token, 'farm', { do: 'view' })).error, /chọn anh hùng/); assert.equal((await raw('fight', {}, me.token)).status, 409); const r = await call(me.token, 'acct', { do: 'choose', id: 'nguyet' }); assert(!r.error); assert.match((await call(me.token, 'acct', { do: 'choose', id: 'hoa' })).error, /đã chọn/); const again = await login({ token: me.token }); assert.equal(again.me.id, me.me.id); assert.equal(again.acct.cards.filter((c) => c.id === 'nguyet').length, 1);
  });
  await test('gửi trùng 20 lần cùng một mã chỉ xử lý một lần', async () => { const r = await Promise.all([...Array(20)].map(() => call(t1.token, 'acct', { do: 'toxu', n: 10, rid: 'cung-ma' }))); assert.equal(r.filter((x) => !x.dup).length, 1); const l = await login({ acc: 'test1' }); assert.equal(l.acct.hub, Math.round((t1.acct.hub - 10) * 100) / 100); });
  await test('không vào được trang quản trị nếu không phải admin; không tải được file dữ liệu, mã máy chủ', async () => { const r = await call(t2.token, 'admin', { do: 'list' }); assert(r.error && !r.wd); assert.equal((await raw('admin', { do: 'list' })).status, 401); for (const p of ['/du-lieu/nguoi-choi.json', '/may-chu.js', '/luat/cau-hinh.js', '/js/../may-chu.js', '/js/%2e%2e/may-chu.js']) assert.equal((await fetch(URL + p)).status, 404, p); });
  await test('rút 1.000 H qua HTTP: 10 Pi, khóa, admin xác nhận DEMO', async () => {
    const h = (await login({ acc: 'test2' })).acct.hub, a = await call(t2.token, 'wallet', { do: 'ask', h: 1000, addr: ADDR }); assert(!a.error, a.error); assert.equal(a.wd[0].pi, 10); assert.equal(a.acct.lockH, 1000); const no = a.wd[0].no; await call(t1.token, 'admin', { do: 'claim', no }); assert.match((await call(t1.token, 'admin', { do: 'paid', no, tx: 'ab'.repeat(32) })).error, /DEMO/); const r = await call(t1.token, 'admin', { do: 'paid', no, tx: 'DEMO-0001' }); assert.equal(r.wd[0].st, 'paid'); assert(r.wd[0].byName && r.wd[0].doneAt); const e = await login({ acc: 'test2' }); assert.equal(e.acct.hub, h - 1000); assert.equal(e.acct.paidH, 1000); assert.equal(e.acct.payH, 0);
  });
  await test('người mới: tính năng khóa ở máy chủ, nhận quà đúng bước, mở hết vẫn giữ Chợ đóng', async () => {
    for (const [g, b] of [['farm', { do: 'plant', i: 0, c: 'ngo' }], ['acct', { do: 'buy', id: 'lan' }], ['map', { do: 'move' }], ['market', { do: 'sell' }]]) assert.match((await call(me.token, g, b)).error, /mở khi xong bước/); assert.equal((await raw('fight', {}, me.token)).status, 409);
    assert.match((await call(me.token, 'jr', { do: 'claim', id: 'thap1' })).error, /Chưa xong/); const run = (await call(me.token, 'tower', { do: 'start', from: 1 })).note.run; await new Promise((r) => setTimeout(r, 3200)); await call(me.token, 'tower', { do: 'end', run, cleared: 1 });
    const r = await Promise.all([1, 2, 3].map(() => call(me.token, 'jr', { do: 'claim', id: 'thap1' }))); assert.equal(r.filter((x) => !x.error).length, 1); const a = (await login({ token: me.token })).acct; assert.equal(a.jr.i, 1); assert.equal(a.gear.filter((g) => g.g === 'ao-may').length >= 1, true); await call(me.token, 'jr', { do: 'all' }); assert(!(await call(me.token, 'map', { do: 'move' })).error); assert.match((await call(me.token, 'market', { do: 'sell' })).error, /mở khi xong/); assert((await call(t1.token, 'acct', { do: 'view' })).acct.jr.i === 99);
  });
  await test('nạp: acc thử nhận DEMO đúng một lần, người thường bị chặn khi chưa có khóa Pi; thiếu xu thì được báo', async () => {
    const x = (await login({ acc: 'test1' })).acct.xu, r = await Promise.all([1, 2, 3].map(() => call(t1.token, 'wallet', { do: 'nap', pi: 1, to: 'xu', rid: 'nap-trung' }))); assert.equal(r.filter((q) => !q.dup).length, 1); const l = await call(t1.token, 'wallet', { do: 'list' }); assert.equal(l.acct.xu, Math.round((x + 100) * 100) / 100); assert(l.dep[0].demo);
    const g = await call(me.token, 'wallet', { do: 'nap', pi: 1, to: 'xu' }); assert.match(g.error, /chưa bật/); const b = await call(me.token, 'acct', { do: 'buy', id: 'lan' }); assert.equal(b.lack.cur, 'xu'); assert.equal(b.lack.n, 3600 - b.acct.xu); assert(!JSON.stringify(l).includes('PI_API'));
  });
  await test('vườn: hai lệnh thu hoạch cùng lúc chỉ được một', async () => { await call(t1.token, 'farm', { do: 'plant', i: 0, c: 'ngo' }); const r = await Promise.all([1, 2].map(() => call(t1.token, 'farm', { do: 'plant', i: 0, c: 'ngo' }))); assert(r.every((x) => x.error)); assert.match((await call(t1.token, 'farm', { do: 'harvest', i: 0 })).error, /chưa lớn/); });
  await test('bản đồ, hồ sơ công khai, ghé thăm chỉ xem', async () => { await call(t1.token, 'map', { do: 'move', x: 100, y: 200 }); const m = await call(t2.token, 'map', { do: 'move', x: 100, y: 200 }); assert(m.map.others.some((o) => o.id === 'test1')); assert(!m.acct); const v = await call(t2.token, 'look', { do: 'visit', id: 'test1' }); assert(v.visit.farm.plots[0]); assert(!JSON.stringify(v.visit).match(/"hub"|"q"|"food"/)); });
  await test('sau khi khởi động lại, mọi thứ còn nguyên', async () => { const a = (await call(t1.token, 'farm', { do: 'view' })), h = a.acct.hub; await new Promise((r) => setTimeout(r, 700)); await stop(); await start(); t1 = await login({ acc: 'test1' }); t2 = await login({ acc: 'test2' }); assert.equal(t1.acct.hub, h); assert((await call(t1.token, 'farm', { do: 'view' })).farm.plots[0]); assert.equal((await login({ token: me.token })).me.id, me.me.id); assert.equal((await call(t2.token, 'wallet', { do: 'list' })).wd[0].st, 'paid'); assert(fs.readFileSync(path.join(dir, 'so-cai.jsonl'), 'utf8').split('\n').length > 5); });
  await test('hai người thật được ghép với nhau, người mới gặp máy, mỗi trận tính đúng một lần', async () => {
    const [a, b, c] = await Promise.all([fight(t1.token), fight(t2.token), fight(me.token)]); const ma = a.find((x) => x.k === 'match'), ea = a.filter((x) => x.k === 'end'), eb = b.filter((x) => x.k === 'end'); assert.equal(ea.length, 1); assert.equal(eb.length, 1); assert(ma.f.every((f) => !f.bot)); assert.notEqual(ea[0].win, eb[0].win); assert.equal(ea[0].me.rating, t1.me.rating + ea[0].delta); const snaps = a.snaps; assert(snaps.length > 5 && snaps.every((x) => x.f[ma.side].sk && !x.f[1 - ma.side].sk && x.f[1 - ma.side].au === undefined), 'không gửi giờ hồi kỹ năng của đối thủ');
    const mc = c.find((x) => x.k === 'match'); assert(mc.f[1].bot && !/máy/i.test(mc.f[1].name)); assert(Math.abs(mc.f[1].rating - 1000) < 60); const bd = await (await raw('board', {}, me.token)).json(); assert(!bd.players.concat(bd.week).some((x) => x.name === mc.f[1].name)); assert.equal(bd.hist.length, 1); assert(bd.hist[0].bot && bd.hist[0].foe === mc.f[1].name); assert(!JSON.stringify(bd).match(/"x":|"atk"/));
  });
  await stop(); fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\n${ok} đạt, ${bad} hỏng`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); if (srv) srv.kill(); process.exit(1); });
