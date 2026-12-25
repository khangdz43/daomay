// Kiểm tra luật game với đồng hồ giả, không đụng dữ liệu thật:  node kiem-tra/luat.js
global.window = global;
require('../js/data.js');
const assert = require('assert'), { DM } = global;
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), P = require('../js/pvp.js'), C = require('../luat/cau-hinh.js'), U = require('../luat/nang-cap.js'), M = require('../luat/mua.js');
const GIO = C.GIO, NGAY = C.NGAY;
let t = Date.UTC(2026, 11, 26, 3, 0, 0), ok = 0, bad = 0; // thứ Bảy 10:00 giờ Việt Nam
const test = (name, f) => { try { f(); ok++; console.log('  đạt  ' + name); } catch (e) { bad++; console.log('  HỎNG ' + name + '\n       ' + (e.stack || e).split('\n').slice(0, 3).join('\n       ')); } };
const no = (f, re) => assert.throws(f, (e) => { assert(e.friendly, 'lỗi lạ: ' + e.stack); if (re) assert.match(e.message, re); return true; });

function world() {
  const w = { players: {}, book: { next: 0, orders: [], v: 2 }, now: () => t, test: true, isAdmin: (id) => id === 'ad' };
  for (const id of ['a', 'b', 'c', 'ad']) {
    const p = (w.players[id] = { name: 'Tên ' + id, rating: 1000, win: 0, loss: 0, heroes: {}, pets: {}, acct: A.fresh(false) });
    A.choose(p.acct, 'hoa'); A.move(p.acct, 'hub', 5000, 'thử'); A.move(p.acct, 'xu', 500, 'thử');
  }
  U(w, 'khong-co-file', t);
  w.farm = require('../luat/vuon.js')(w); w.tower = require('../luat/thap.js')(w); w.social = require('../luat/giao-luu.js')(w);
  w.season = M.create(w); w.cash = require('../luat/rut.js')(w); w.market = require('../cho.js')(w);
  w.a = w.players.a.acct; w.b = w.players.b.acct;
  return w;
}
const ADDR = 'G' + 'A'.repeat(55), TX = 'ab'.repeat(32);
// Tổng tài sản của cả thế giới, tính cả phần đang giữ trong chợ.
const sum = (w, f) => Object.values(w.players).reduce((s, p) => s + f(p.acct), 0);
const allHub = (w) => A.money(sum(w, (a) => a.hub + a.lockH + a.payH + a.paidH) + w.book.orders.reduce((s, o) => s + (o.side === 'buy' && o.cur === 'hub' ? o.hold : 0), 0));
const cleanHub = (w) => A.money(sum(w, (a) => a.hub - a.promo) + w.book.orders.reduce((s, o) => s + (o.side === 'buy' && o.cur === 'hub' ? o.hold - o.promo : 0), 0));

console.log('Anh hùng');
test('acc mới chọn đúng 1 anh hùng, không chọn lại được', () => { const a = A.fresh(false); assert(a.needHero && A.valid(a)); A.choose(a, 'lam'); assert.equal(a.cards.filter((c) => A.kindOf(c.id) === 'hero').length, 1); no(() => A.choose(a, 'hoa'), /đã chọn/); });
test('5 hệ cùng 2.000 máu và cùng thủ gốc, tối đa cấp 100', () => { const s = DM.HEROES.map((h) => P.stats(h.id, 'ty', 1, 1, 1, { tired: true })); assert(s.every((x) => x.hp === 2000 && x.def === s[0].def)); const a = A.fresh(false); A.choose(a, 'moc'); A.addExp(a, 1e9); assert.equal(A.card(a, a.hero).lv, 100); assert(A.statsOf(a).hp > 3000); });
test('vòng khắc Kim > Mộc > Thổ > Thủy > Hỏa > Kim', () => { const by = (n) => DM.HEROES.find((h) => h.el === n).id, ring = ['Kim', 'Mộc', 'Thổ', 'Thủy', 'Hỏa', 'Kim']; for (let i = 0; i < 5; i++) { assert(DM.beats(by(ring[i]), by(ring[i + 1]))); assert.equal(P.BEATS[by(ring[i])], by(ring[i + 1])); assert(!DM.beats(by(ring[i + 1]), by(ring[i]))); } });
test('mua anh hùng 1.000 H, mua trùng không trừ Hub', () => { const { a } = world(), h = a.hub; A.buy(a, 'moc'); assert.equal(a.hub, h - 1000); no(() => A.buy(a, 'moc'), /đã có/); assert.equal(a.hub, h - 1000); });

console.log('Hub và xu');
test('1 H = 1 xu, không có chiều ngược lại', () => { const { a } = world(), h = a.hub, x = a.xu; A.toXu(a, 100); assert.equal(a.hub, h - 100); assert.equal(a.xu, x + 100); for (const n of [-5, 0, 1.5, NaN, '1e999', null]) no(() => A.toXu(a, n)); assert.equal(Object.keys(A).filter((k) => /toHub/i.test(k)).length, 0); });
test('mọi thay đổi Hub, xu đều có lịch sử', () => { const { a } = world(), n = a.hist.length; A.toXu(a, 7); assert.equal(a.hist.length, n + 2); assert.equal(a.hist[0].bal, a.xu); });

console.log('Trang bị');
test('đủ 6 ô, nâng sao chỉ dùng đúng 20 tinh thể đúng màu, tối đa 5 sao', () => {
  const { a } = world(); assert.equal(G.SLOTS.length, 6); const it = A.addGear(a, 'kiem-chien', 0, 1);
  for (const c of G.CRYSTALS) a.cr[c.id] = 20; a.cr.trang = 19; no(() => A.gearUp(a, it.u), /Trắng/); assert.equal(a.cr.xanh, 20); a.cr.trang = 20;
  for (let i = 0; i < 5; i++) { const before = { ...a.cr }, c = G.CRYSTALS[i].id; A.gearUp(a, it.u); for (const k of Object.keys(a.cr)) assert.equal(before[k] - a.cr[k], k === c ? 20 : 0); }
  assert.equal(it.s, 5); no(() => A.gearUp(a, it.u), /tối đa/);
});
test('hồ sơ công khai không lộ chỉ số, độ tốt, số dư', () => { const w = world(), it = A.addGear(w.a, 'ao-ngoc', 2, 1.07); A.wear(w.a, it.u); const s = JSON.stringify(w.social.card('a', 'b')); assert.match(s, /Áo Thạch Ngọc/); for (const k of ['"q"', '1.07', 'hub', 'xu', '"hp"', '"atk"', '"def"']) assert(!s.includes(k), 'lộ ' + k); });
test('loot Tháp: trao một lần, không tin số tầng vô lý, tầng cao tốt hơn', () => {
  const w = world(), r = w.tower.start('a', 0); t += 1000; assert.equal(w.tower.end('a', { run: r.run, cleared: 10, win: true }), null); no(() => w.tower.end('a', { run: r.run, cleared: 10 }), /đã nhận/);
  const q = w.tower.start('a', 0); t += 200e3; assert(w.tower.end('a', { run: q.run, cleared: 10, win: true }).xu === 10); no(() => w.tower.end('a', { run: q.run, cleared: 10 }));
  let lo = 0, hi = 0; for (let i = 0; i < 400; i++) { lo += w.tower.roll(w.players.b, 3, 0).cr.tim || 0; hi += w.tower.roll(w.players.b, 10, 0).cr.tim || 0; } assert.equal(lo, 0); assert(hi > 100);
});
test('hết lượt có đồ trong ngày thì thôi rơi', () => { const w = world(); let out = 0; for (let i = 0; i < 20; i++) { const r = w.tower.start('a', 0); t += 60e3; const g = w.tower.end('a', { run: r.run, cleared: 1 }); if (g.out) out++; } assert.equal(out, 5); });

console.log('Pet');
test('đủ 12 con giáp và 4 pet đặc biệt', () => { assert.equal(DM.PETS.filter((p) => p.kind === 'giap').length, 12); assert.equal(DM.PETS.filter((p) => p.kind === 'db').length, 4); assert(DM.PETS.every((p) => P.PET[p.id])); assert.equal(DM.PETS.reduce((s, p) => s + p.rate, 0), 100); });
test('pet dưới cấp 10, pet khóa, pet đang ra trận không bán được', () => {
  const w = world(), c = A.give(w.a, 'dan', { lv: 9 }); no(() => w.market.sell('a', { item: 'dan', u: c.u, price: 1200 }), /cấp 10/); c.lv = 10; w.a.pet = c.u; no(() => w.market.sell('a', { item: 'dan', u: c.u, price: 1200 }), /ra trận/);
  w.a.pet = w.a.cards.find((x) => x.id === 'meo-may').u; w.market.sell('a', { item: 'dan', u: c.u, price: 1200 }); assert(!A.card(w.a, c.u)); no(() => w.market.sell('a', { item: 'dan', u: c.u, price: 1200 })); no(() => A.equip(w.a, c.u));
});
test('pet đói không giúp nữa, cho ăn thì đánh tiếp', () => { const { a } = world(), c = A.card(a, a.pet), full = A.statsOf(a).hp; for (let i = 0; i < 20; i++) A.tire(a); assert(A.team(a).x.tired && A.card(a, a.pet)); assert(A.statsOf(a).hp < full); A.feedPet(a, c.u); assert(!A.team(a).x.tired); assert.equal(A.statsOf(a).hp, full); });
test('nâng cấp pet tốn Hub và lương thực, thiếu thì không trừ gì', () => { const { a } = world(), c = A.card(a, a.pet); a.food = { 'ca-chua': 0, 'khoai-tay': 0, ngo: 0 }; const h = a.hub; no(() => A.petLevel(a, c.u), /lương thực/); assert.equal(a.hub, h); a.food.ngo = 5; A.petLevel(a, c.u); assert.equal(c.lv, 2); assert.equal(a.food.ngo, 4); });

console.log('Vườn');
test('cây lớn theo giờ máy chủ, thu hoạch không nhân đôi', () => {
  const w = world(), run = (b) => w.farm.run('a', b); run({ do: 'seed', c: 'ngo', n: 1 }); run({ do: 'plant', i: 0, c: 'ngo' }); no(() => run({ do: 'plant', i: 0, c: 'ngo' })); no(() => run({ do: 'harvest', i: 0 }), /chưa lớn/);
  t += 3 * GIO; const n = w.a.food.ngo; run({ do: 'harvest', i: 0 }); const got = w.a.food.ngo - n; assert(got >= 1 && got <= 3); no(() => run({ do: 'harvest', i: 0 }), /đã thu/); assert.equal(w.a.food.ngo, n + got); for (const i of [-1, 99, 'x', null]) no(() => run({ do: 'harvest', i }));
});
test('gà cần đủ 3 loại, đói 24 giờ thì chết, có cảnh báo trước', () => {
  const w = world(), run = (b) => w.farm.run('a', b); run({ do: 'hen' }); const h = w.players.a.farm.hens[0]; w.a.food.ngo = 0; no(() => run({ do: 'feed', u: h.u }), /Ngô/); w.a.food.ngo = 5; run({ do: 'feed', u: h.u });
  t += 9 * GIO; run({ do: 'eggs' }); assert(w.a.egg >= 1); no(() => run({ do: 'eggs' }), /Chưa có/);
  t += 10 * GIO; assert(w.farm.view('a').hens[0].warn >= 1); t += 4.9 * GIO; assert.equal(w.farm.view('a').hens.length, 1); t += 0.2 * GIO; assert.equal(w.farm.view('a').hens.length, 0); assert.match(w.a.log[0].text, /chết vì đói/);
});
test('máy chủ tắt 5 ngày: gà không chết, cây vẫn lớn', () => { const w = world(); w.farm.run('a', { do: 'hen' }); w.farm.run('a', { do: 'seed', c: 'ca-chua', n: 1 }); w.farm.run('a', { do: 'plant', i: 0, c: 'ca-chua' }); t += 5 * NGAY; w.farm.pause(5 * NGAY); const v = w.farm.view('a'); assert.equal(v.hens.length, 1); assert(v.hens[0].full >= 99); w.farm.run('a', { do: 'harvest', i: 0 }); });
test('khách chỉ xem, không thấy kho và không có quyền sửa', () => { const w = world(); const s = JSON.stringify(w.social.visit('a', 'b')); for (const k of ['"food"', '"egg"', '"xu"', '"hub"', '"cost"']) assert(!s.includes(k)); no(() => w.social.social('b', { do: 'harvest', id: 'a' })); });
test('nuôi gà có lãi vừa phải', () => { const c = C.VUON.CROPS, avg = (y) => (y[0] + 2 * y[1] + 3 * y[2]) / 100, feed = Object.values(c).reduce((s, x) => s + x.seed / avg(x.yield), 0), eggs = NGAY / C.VUON.LAY; const day = eggs * C.CHO.BASE.egg - feed; console.log(`       thức ăn ${feed.toFixed(2)} xu/ngày, ${eggs} trứng, lãi trước phí ${day.toFixed(2)} xu/ngày`); assert(day > 0 && day < 6); });

console.log('Chợ');
test('giữ chỗ, hủy trả đúng, hết hạn trả đúng', () => {
  const w = world(); w.a.egg = 10; w.market.sell('a', { item: 'egg', price: 3, n: 6 }); assert.equal(w.a.egg, 4); no(() => w.market.sell('a', { item: 'egg', price: 3, n: 5 }), /chỉ còn/); w.market.cancel('a', w.book.orders[0].id); assert.equal(w.a.egg, 10);
  const x = w.b.xu; w.market.buy('b', { item: 'egg', price: 4, n: 5 }); assert.equal(w.b.xu, x - 20); t += C.CHO.LIVE + 1; w.market.sweep(); assert.equal(w.b.xu, x); assert.equal(w.book.orders.length, 0);
});
test('mua một phần, bán xong xử lý đúng một lần, phí 30% cho acc mới', () => {
  const w = world(); w.a.egg = 10; const xa = w.a.xu, xb = w.b.xu; w.market.sell('a', { item: 'egg', price: 10, n: 4 }); const id = w.book.orders[0].id; w.market.take('b', { id, n: 1 }); assert.equal(w.a.xu, xa + 7); assert.equal(w.b.xu, xb - 10); assert.equal(w.b.egg, 1);
  w.market.take('b', { id, n: 3 }); no(() => w.market.take('b', { id, n: 1 }), /vừa hết/); assert.equal(w.b.egg, 4); no(() => { w.market.sell('a', { item: 'egg', price: 10, n: 1 }); w.market.take('a', { id: w.book.orders[0].id, n: 1 }); }, /của bạn/);
});
test('pet, trang bị, tinh thể phí 10%; trang bị phải từ 2 sao và không đang mặc', () => {
  const w = world(), h = w.a.hub; w.a.cr.tim = 5; w.market.sell('a', { item: 'cr-tim', price: 20, n: 5 }); w.market.take('b', { id: w.book.orders[0].id, n: 5 }); assert.equal(w.a.hub, h + 90); assert.equal(w.b.cr.tim, 5);
  const g = A.addGear(w.a, 'kiem-chien', 1, 1); no(() => w.market.sell('a', { item: 'kiem-chien', u: g.u, price: 45 }), /2 sao/); g.s = 2; A.wear(w.a, g.u); no(() => w.market.sell('a', { item: 'kiem-chien', u: g.u, price: 45 }), /đang mặc/); A.unwear(w.a, 'kiem'); w.market.sell('a', { item: 'kiem-chien', u: g.u, price: 45 }); assert(!JSON.stringify(w.market.list('b')).includes('"q"')); w.market.take('b', { id: w.book.orders[0].id }); assert.equal(w.b.gear.length, 1); assert.equal(w.a.gear.length, 0);
});
test('phí giảm dần tới 10% theo hoạt động', () => { const w = world(), p = w.players.a; assert.equal(w.market.feeInfo('a').now, 0.3); p.born = t - 40 * NGAY; assert.equal(w.market.feeInfo('a').now, 0.3); p.st = { harvest: 200, match: 80, partners: Object.fromEntries([...Array(12)].map((_, i) => [i, 1])) }; assert.equal(w.market.feeInfo('a').now, 0.1); });
test('lệnh mua khớp nhiều người bán, giá trị xấu bị chặn', () => { const w = world(); w.a.egg = 3; w.players.c.acct.egg = 3; w.market.sell('a', { item: 'egg', price: 3, n: 3 }); w.market.sell('c', { item: 'egg', price: 4, n: 3 }); const x = w.b.xu; w.market.buy('b', { item: 'egg', price: 5, n: 8 }); assert.equal(w.b.egg, 6); assert.equal(w.b.xu, x - 9 - 12 - 10); for (const n of [0, -1, 1.5, 1e9, '2']) no(() => w.market.buy('b', { item: 'egg', price: 3, n })); no(() => w.market.buy('b', { item: '__proto__', price: 3, n: 1 })); no(() => w.market.sell('b', { item: 'hoa', u: 1, price: 500 })); });

console.log('Rút Pi');
test('rút 1.000 H = 10 Pi: khóa, nhận, xác nhận mới trừ hẳn', () => {
  const w = world(), h = w.a.hub, all = allHub(w); w.cash.ask('a', { h: 1000, addr: ADDR }); const q = w.book.wd[0]; assert.equal(q.pi, 10); assert.equal(q.fee, 0); assert.equal(w.a.hub, h - 1000); assert.equal(w.a.lockH, 1000);
  no(() => w.cash.admin('b', { do: 'claim', no: q.no }), /quản trị/i); no(() => w.cash.admin('ad', { do: 'paid', no: q.no, tx: TX }), /nhận lệnh/); w.cash.admin('ad', { do: 'claim', no: q.no }); assert.equal(w.a.payH, 1000); assert.equal(w.a.lockH, 0); no(() => w.cash.cancel('a', q.no));
  no(() => w.cash.admin('ad', { do: 'paid', no: q.no, tx: 'ngắn' }), /64/); w.cash.admin('ad', { do: 'paid', no: q.no, tx: TX }); assert.equal(w.a.paidH, 1000); assert.equal(w.a.payH, 0); assert.equal(q.st, 'paid'); no(() => w.cash.admin('ad', { do: 'paid', no: q.no, tx: TX }), /xong/); no(() => w.cash.admin('ad', { do: 'reject', no: q.no, why: 'x' }), /xong/); assert.equal(allHub(w), all);
  w.cash.ask('b', { h: 100, addr: ADDR }); const z = w.book.wd[1]; w.cash.admin('ad', { do: 'claim', no: z.no }); no(() => w.cash.admin('ad', { do: 'paid', no: z.no, tx: TX.toUpperCase() }), /đã dùng/);
});
test('từ chối hoặc hủy trả lại đủ H, không trả hai lần', () => { const w = world(), h = w.a.hub, f = A.free(w.a); w.cash.ask('a', { h: 500, addr: ADDR }); w.cash.cancel('a', w.book.wd[0].no); assert.equal(w.a.hub, h); no(() => w.cash.cancel('a', w.book.wd[0].no)); w.cash.ask('a', { h: 500, addr: ADDR }); const no2 = w.book.wd[1].no; w.cash.admin('ad', { do: 'claim', no: no2 }); w.cash.admin('ad', { do: 'reject', no: no2, why: 'thử' }); assert.equal(w.a.hub, h); assert.equal(w.a.lockH + w.a.payH, 0); assert.equal(A.free(w.a), f); });
test('Hub tặng không rút được, kể cả khi mua bán qua acc phụ', () => {
  const w = world(), a = w.players.c.acct; a.hub = a.promo = 320; no(() => w.cash.ask('c', { h: 100, addr: ADDR }), /chỉ rút được 0/); const clean = cleanHub(w); w.b.cr.do = 5; w.market.sell('b', { item: 'cr-do', price: 60, n: 5 }); w.market.take('c', { id: w.book.orders[0].id, n: 5 }); assert(cleanHub(w) <= clean, 'Hub tặng đã hóa thành Hub rút được');
  w.market.buy('b', { item: 'cr-trang', price: 5, n: 10 }); w.market.cancel('b', w.book.orders[0].id); assert(cleanHub(w) <= clean);
});
test('chặn khóa bí mật, địa chỉ sai, số âm; admin không tự duyệt', () => { const w = world(); no(() => w.cash.ask('a', { h: 100, addr: 'S' + 'A'.repeat(55) }), /bí mật/); for (const [h, addr] of [[100, 'abc'], [-100, ADDR], [99, ADDR], [1e9, ADDR], [100.5, ADDR]]) no(() => w.cash.ask('a', { h, addr })); w.cash.ask('ad', { h: 100, addr: ADDR }); no(() => w.cash.admin('ad', { do: 'claim', no: w.book.wd[0].no }), /chính mình/); });

console.log('Săn tinh thể');
test('đúng khung giờ Việt Nam, đúng số lượng, đỏ chỉ cuối tuần', () => {
  const w = world(), s = w.social, old = t; for (const [h, open] of [[3.99, 0], [4, 1], [4.99, 1], [5, 0], [12.5, 1], [13, 0], [22, 1], [23, 0]]) assert.equal(s.slot(Date.UTC(2026, 11, 26) + (h - 7) * GIO).open, !!open, 'giờ ' + h);
  assert.equal(s.target('trang', 100), 100); assert.equal(s.target('xanh', 100), 10); assert.equal(s.target('vang', 100), 5);
  t = Date.UTC(2026, 11, 26, 5, 1); s.map('a', { do: 'move', x: 100, y: 100 }); s.map('b', { do: 'move', x: 100, y: 100 }); s.hunt(); const e = w.book.hunt; assert.equal(e.made.trang, 5); assert.equal(e.made.do, 1); s.hunt(); assert.equal(e.items.length, 8);
  t = Date.UTC(2026, 11, 28, 5, 1); s.at.clear(); s.map('a', { do: 'move', x: 1, y: 1 }); s.hunt(); assert.equal(w.book.hunt.made.do, undefined); t = old;
});
test('không nhặt từ xa, không nhặt trùng, không vượt giới hạn, không dịch chuyển', () => {
  const w = world(), s = w.social, old = t; t = Date.UTC(2026, 11, 28, 5, 1); s.map('a', { do: 'move', x: 30, y: 80 }); s.hunt(); const e = w.book.hunt; e.items = [...Array(12)].map((_, i) => ({ id: 'x' + i, k: 'trang', x: 380, y: 600 })); e.made.trang = 12; no(() => s.map('a', { do: 'pick', id: 'x0' }), /Lại gần/);
  t += 50; s.map('a', { do: 'move', x: 380, y: 600 }); assert(s.at.get('a').x < 250, 'nhảy cóc'); s.at.get('a').x = 380; s.at.get('a').y = 600; const n = w.a.cr.trang; for (let i = 0; i < 8; i++) s.map('a', { do: 'pick', id: 'x' + i }); no(() => s.map('a', { do: 'pick', id: 'x0' }), /nhặt mất/); no(() => s.map('a', { do: 'pick', id: 'x9' }), /đủ 8/); assert.equal(w.a.cr.trang, n + 8); t = old;
});

console.log('Giao lưu');
test('kết bạn, nhắn tin, chặn, tắt tin, chống spam', () => {
  const w = world(), s = (id, b) => w.social.social(id, b); s('a', { do: 'ask', id: 'b' }); no(() => s('a', { do: 'ask', id: 'b' })); s('b', { do: 'accept', id: 'a' }); assert(w.players.a.soc.fr.includes('b')); s('a', { do: 'say', id: 'b', text: 'chào' }); assert.equal(w.social.chat('b', 'a')[0].text, 'chào');
  for (let i = 0; i < 3; i++) s('c', { do: 'say', id: 'b', text: 'x' }); no(() => s('c', { do: 'say', id: 'b', text: 'x' }), /chờ/); for (let i = 0; i < 11; i++) s('a', { do: 'say', id: 'b', text: 'x' }); no(() => s('a', { do: 'say', id: 'b', text: 'x' }), /nhanh/);
  s('b', { do: 'block', id: 'a' }); assert(!w.players.a.soc.fr.includes('b')); t += 61e3; no(() => s('a', { do: 'say', id: 'b', text: 'x' })); no(() => w.social.visit('b', 'a')); s('b', { do: 'mute' }); no(() => s('ad', { do: 'say', id: 'b', text: 'x' }), /tắt/); s('a', { do: 'report', id: 'b', why: 'spam' }); assert.equal(w.book.reports.length, 1);
});

console.log('Mùa giải');
test('khóa tuần là thứ Hai UTC, khóa tháng theo UTC', () => { assert.equal(M.weekKey(Date.UTC(2026, 11, 27, 23, 59)), '2026-12-21'); assert.equal(M.weekKey(Date.UTC(2026, 11, 28)), '2026-12-28'); assert.equal(M.monthKey(Date.UTC(2026, 11, 31, 23, 59)), '2026-12'); });
// Cho p đấu đủ điều kiện mùa: 6 đối thủ, 4 trận mỗi người, rải trong 6 ngày trước thời điểm t.
function due(w, p, { foes = 6, each = 4, days = 6, born = 30 } = {}) {
  const end = t; for (const q of Object.values(w.players)) q.born = end - 30 * NGAY;
  for (let f = 0; f < foes; f++) { const id = 'f' + f; w.players[id] = w.players[id] || { ...structuredClone(w.players.c), name: 'Bạn ' + f }; w.players[id].born = end - born * NGAY; for (let i = 0; i < each; i++) { t = end - ((f * each + i) % days) * NGAY; w.season.record(p, { win: true, bot: false, hero: 'hoa', pet: 'ty', delta: 20, foe: 'Bạn', foeId: id }); } }
  t = end;
}
test('tài khoản phụ không lấy được thưởng: ít đối thủ, đấu lặp, dồn một ngày, tài khoản mới', () => {
  const old = t, end = Date.UTC(2026, 11, 30, 12);
  const run = (o, self = 30) => { t = end; const w = world(), a = w.players.a; w.book.week = M.weekKey(t); w.book.month = M.monthKey(t); due(w, a, o); a.born = end - self * NGAY; a.rating = 1200; const hub = a.acct.hub; t = Date.UTC(2027, 0, 1, 0, 0, 1); w.season.roll(false); return a.acct.hub - hub; };
  assert.equal(run({}), 200, 'chơi thật phải có thưởng'); assert.equal(run({ foes: 2, each: 60 }), 0, 'chỉ 2 đối thủ'); assert.equal(run({ foes: 5, each: 60 }), 0, 'đấu lặp'); assert.equal(run({ days: 1 }), 0, 'dồn một ngày'); assert.equal(run({ born: 1 }), 0, 'đối thủ là tài khoản mới'); assert.equal(run({}, 1), 0, 'tài khoản mới tạo');
  t = end; const w = world(), a = w.players.a; due(w, a, { foes: 1, each: 50, days: 1 }); assert.equal(a.wk.pts, 9, 'điểm tuần chỉ tính 3 trận với cùng một người');
  delete a.wk.foes; delete a.wk.days; assert.deepEqual(w.season.goals('a').week.match, [0, 5]); w.season.record(a, { win: true, bot: false, hero: 'hoa', pet: 'ty', delta: 1, foe: 'B', foeId: 'b' }); assert.equal(a.wk.foes.b, 1); t = old;
});
test('chờ trận đang đánh, chốt đúng một lần, giữ lịch sử, thưởng đúng', () => {
  const old = t; t = Date.UTC(2026, 11, 30, 12); const w = world(), a = w.players.a; w.book.week = M.weekKey(t); w.book.month = M.monthKey(t); due(w, a); w.season.record(w.players.b, { win: true, bot: true, hero: 'hoa', pet: 'ty', delta: 9, foe: 'Máy X' }); a.rating = 1200; const hub = a.acct.hub, clean = A.free(a.acct);
  t = Date.UTC(2027, 0, 1, 0, 0, 1); assert.equal(w.season.roll(true), true); assert.equal(a.rating, 1200); assert.equal(w.season.roll(false), false); assert.equal(a.rating, 1000); assert.equal(w.book.seasons.length, 1); assert.equal(w.book.seasons[0].key, '2026-12'); assert.equal(w.book.seasons[0].players[0].rating, 1200); assert.equal(a.acct.hub, hub + 200); assert.equal(A.free(a.acct), clean + 200, 'thưởng mùa phải rút được'); const pr = a.acct.promo; w.season.roll(false); assert.equal(A.free(a.acct), clean + 200); assert.equal(a.acct.promo, pr); w.season.roll(false); assert.equal(a.acct.hub, hub + 200);
  assert(!w.book.seasons[0].players.find((x) => x.name === 'Tên b').prize, 'chỉ đánh máy thì không có quà'); assert.equal(w.players.b.hist[0].foe, 'Máy tập luyện'); assert(!JSON.stringify(w.season.past('b')).includes('"id"')); t = Date.UTC(2027, 0, 4); w.season.roll(false); assert.equal(w.book.seasons.length, 2); t = old;
});

console.log('Kinh tế');
test('5.000 thao tác ngẫu nhiên: không sinh Hub, xu hay vật phẩm', () => {
  const w = world(), ids = ['a', 'b', 'c'], items = ['egg', 'ngo', 'cr-trang', 'cr-tim'], R = (n) => Math.floor(Math.random() * n); for (const id of ids) { const a = w.players[id].acct; a.egg = 50; a.food.ngo = 50; a.cr.trang = 50; a.cr.tim = 50; a.promo = 300; }
  const goods = () => items.map((i) => sum(w, (a) => (i === 'egg' ? a.egg : i === 'ngo' ? a.food.ngo : a.cr[i.slice(3)])) + w.book.orders.filter((o) => o.side === 'sell' && o.item === i).reduce((s, o) => s + o.qty, 0)).join();
  const money = () => A.money(allHub(w) + sum(w, (a) => a.xu) + w.book.orders.filter((o) => o.side === 'buy' && o.cur === 'xu').reduce((s, o) => s + o.hold, 0)); let m = money(), cl = cleanHub(w); const g = goods(); let done = 0;
  for (let i = 0; i < 5000; i++) { const id = ids[R(3)], item = items[R(4)], o = w.book.orders[R(w.book.orders.length || 1)], b = w.market.bounds(item); try { [() => w.market.sell(id, { item, price: b.min + R(b.max - b.min), n: 1 + R(5) }), () => w.market.buy(id, { item, price: b.min + R(b.max - b.min), n: 1 + R(5) }), () => o && w.market.take(id, { id: o.id, n: 1 + R(5) }), () => o && w.market.cancel(id, o.id), () => A.toXu(w.players[id].acct, 1 + R(3))][R(5)](); done++; } catch (e) { if (!e.friendly) throw e; } const x = money(); assert(x <= m + 0.001, 'sinh tiền ở bước ' + i); m = x; assert.equal(goods(), g); const c = cleanHub(w); assert(c <= cl + 0.001, 'Hub tặng hóa Hub sạch ở bước ' + i); cl = c; for (const q of ids) assert(w.players[q].acct.hub >= 0 && w.players[q].acct.xu >= 0 && w.players[q].acct.promo <= w.players[q].acct.hub + 0.001); }
  assert(done > 500);
});
console.log(`\n${ok} đạt, ${bad} hỏng`);
process.exit(bad ? 1 : 0);
