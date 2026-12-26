// Kiểm tra luật game với đồng hồ giả, không đụng dữ liệu thật:  node kiem-tra/luat.js
global.window = global;
require('../js/data.js');
const assert = require('assert'), { DM } = global;
const B = require('../js/battle.js'), seed = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), P = require('../js/pvp.js'), C = require('../luat/cau-hinh.js'), U = require('../luat/nang-cap.js'), L = require('../js/dia-hinh.js'), M = require('../luat/mua.js');
const GIO = C.GIO, NGAY = C.NGAY, C0 = L.SIZE / 2;
let t = Date.UTC(2026, 11, 26, 3, 0, 0), ok = 0, bad = 0; // thứ Bảy 10:00 giờ Việt Nam
const later = [], test = (name, f) => { try { const r = f(); if (r && r.then) return void later.push(r.then(() => { ok++; console.log('  đạt  ' + name); }, (e) => { bad++; console.log('  HỎNG ' + name + '\n       ' + (e.stack || e)); })); ok++; console.log('  đạt  ' + name); } catch (e) { bad++; console.log('  HỎNG ' + name + '\n       ' + (e.stack || e).split('\n').slice(0, 3).join('\n       ')); } };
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
test('đồ và pet chỉ cộng theo %: anh hùng máu càng cao được cộng càng nhiều; lên cấp tăng theo % chỉ số gốc', () => {
  const g = G.total([{ g: 'ao-moc', s: 0, q: 1 }, { g: 'kiem-hoa', s: 2, q: 1 }]), base = (h, lv = 1) => P.stats(h, 'ty', lv, 1, 1, { tired: true });
  for (const h of DM.HEROES) { const b = base(h.id), w = P.stats(h.id, 'ty', 1, 1, 1, { tired: true, g }); assert(Math.abs(w.hp / b.hp - 1 - (g.hp + g.hpP) / 100) < 0.002, h.id); assert(Math.abs(w.atk / b.atk - 1 - (g.atk + g.atkP) / 100) < 0.002); const p = P.stats(h.id, 'su-tu', 1, 1, 1), k = P.bonus('su-tu'); assert(Math.abs(p.hp / b.hp - 1 - k.hp / 100) < 0.002); const m = base(h.id, 51); for (const q of ['hp', 'atk']) assert(Math.abs(m[q] / b[q] - 1 - P.GROW / 100 * 50) < 0.002); assert(m.def > b.def && m.aspd > b.aspd && m.crit >= b.crit); }
});
test('5 hệ có máu và thủ khác nhau, tối đa cấp 100', () => { const s = DM.HEROES.map((h) => P.base(h.id)); assert.equal(new Set(s.map((x) => x.hp)).size, 5); assert.equal(new Set(s.map((x) => x.def)).size, 5); const a = A.fresh(false); A.choose(a, 'moc'); A.addExp(a, 1e9); assert.equal(A.card(a, a.hero).lv, 100); assert(A.statsOf(a).hp > 3000); });
test('vòng khắc Kim > Mộc > Thổ > Thủy > Hỏa > Kim', () => { const by = (n) => DM.HEROES.find((h) => h.el === n).id, ring = ['Kim', 'Mộc', 'Thổ', 'Thủy', 'Hỏa', 'Kim']; for (let i = 0; i < 5; i++) { assert(DM.beats(by(ring[i]), by(ring[i + 1]))); assert.equal(P.BEATS[by(ring[i])], by(ring[i + 1])); assert(!DM.beats(by(ring[i + 1]), by(ring[i]))); } });
test('mua anh hùng 1.000 H, mua trùng không trừ Hub', () => { const { a } = world(), h = a.hub; A.buy(a, 'moc'); assert.equal(a.hub, h - 1000); no(() => A.buy(a, 'moc'), /đã có/); assert.equal(a.hub, h - 1000); });

console.log('Hub và xu');
test('1 H = 1 xu, không có chiều ngược lại', () => { const { a } = world(), h = a.hub, x = a.xu; A.toXu(a, 100); assert.equal(a.hub, h - 100); assert.equal(a.xu, x + 100); for (const n of [-5, 0, 1.5, NaN, '1e999', null]) no(() => A.toXu(a, n)); assert.equal(Object.keys(A).filter((k) => /toHub/i.test(k)).length, 0); });
test('mọi thay đổi Hub, xu đều có lịch sử', () => { const { a } = world(), n = a.hist.length; A.toXu(a, 7); assert.equal(a.hist.length, n + 2); assert.equal(a.hist[0].bal, a.xu); });

console.log('Hành trình tân thủ');
{
  const J = require('../js/hanh-trinh.js'), setup = () => { const w = world(); w.j = require('../luat/hanh-trinh.js')(w); w.egg = require('../luat/trung.js')(w); return w; };
  // Làm một lệnh như máy chủ: kiểm khóa, chạy, rồi đếm.
  const doing = (w, name, mod, body) => { w.j.gate('a', name, body.do); const r = mod(body); w.j.on('a', name, body); return r; };
  const claim = (w) => w.j.run('a', { do: 'claim', id: J.step(w.a).id });
  test('người mới bị khóa đúng chỗ, xem và rút không bao giờ bị khóa', () => {
    const w = setup(); for (const [n, d] of [['farm', 'plant'], ['acct', 'gear'], ['acct', 'hatch'], ['map', 'move'], ['social', 'ask'], ['market', 'sell'], ['fight', 'fight']]) no(() => w.j.gate('a', n, d), /mở khi xong bước/);
    for (const [n, d] of [['farm', 'view'], ['market', 'list'], ['wallet', 'ask'], ['acct', 'equip'], ['tower', 'start'], ['market', 'cancel']]) w.j.gate('a', n, d);
    w.j.run('a', { do: 'all' }); w.j.gate('a', 'farm', 'hen'); w.j.gate('a', 'fight', 'fight'); no(() => w.j.gate('a', 'market', 'sell')); });
  test('mỗi tính năng đều có bước mở, bước nào cũng làm được bằng thứ đã mở', () => {
    const seen = new Set(); for (const s of J.STEPS) { const path = s.go.split('?')[0]; assert(J.opener(path) < 0 || seen.has(path), s.id + ' cần ' + path); for (const f of s.open || []) { assert(J.FEATURES[f]); seen.add(f); } } assert.equal(seen.size, Object.keys(J.FEATURES).length); });
  test('chơi trọn 18 bước chỉ bằng quà và thưởng, không nạp gì; quà nhận đúng một lần', () => {
    const w = setup(), a = w.a, f = w.players.a.farm; a.hub = a.promo = DM.BALANCE; a.xu = DM.STARTER_XU; const farm = (b) => doing(w, 'farm', (x) => w.farm.run('a', x), b), acct = (b, g) => doing(w, 'acct', g, b), climb = (n) => { const r = w.tower.start('a', (a.tower || 0) + 1); t += n * 40e3; w.tower.end('a', { run: r.run, cleared: n }); }; let min = 1e9; const clean = a.hub - a.promo;
    const play = {
      thap1: () => climb(1), mac: () => acct({ do: 'wear' }, () => A.wear(a, a.gear.find((g) => g.g === 'ao-may').u)), thap3: () => climb(2), sao: () => acct({ do: 'gearup' }, () => A.gearUp(a, a.gear.find((g) => g.g === 'ao-may').u)),
      trung: () => { const h = a.hub, n = w.book.egg.sold; acct({ do: 'hatch' }, () => w.egg.open('a')); assert.equal(a.hub, h); assert.equal(a.ve, 0); assert.equal(w.book.egg.sold, n); },
      pet: () => { while (A.card(a, a.pet).lv < 3) A.petLevel(a, a.pet); }, trong: () => { for (const i of [0, 1, 2]) farm({ do: 'plant', i, c: 'ngo' }); }, gat: () => { t += 41e3; farm({ do: 'harvestAll' }); }, trum5: () => climb(2),
      ga: () => { assert.equal(f.hens.length, 1); farm({ do: 'feed', u: f.hens[0].u }); }, nhat: () => { t += 41e3; farm({ do: 'eggs' }); }, ca: () => { farm({ do: 'stock', k: 'ro', n: 1 }); t += 41e3; farm({ do: 'fishing' }); }, chao: () => w.j.on('a', 'map', { do: 'say' }), nha: () => farm({ do: 'house' }), dau: () => w.j.on('a', 'dau'),
      mua: () => acct({ do: 'gear' }, () => A.buyGear(a, 'giay-moc')), cho: () => doing(w, 'market', (b) => w.market.run('a', b), { do: 'sell', kind: 'food', item: 'ngo', price: 4, n: 1 }), trum10: () => climb(5)
    };
    for (const s of J.STEPS) { assert.equal(J.step(a).id, s.id); if (!J.ready(a)) { no(() => claim(w), /Chưa xong/); play[s.id](); } assert(J.ready(a), s.id + ' chưa xong'); claim(w); no(() => w.j.run('a', { do: 'claim', id: s.id })); min = Math.min(min, a.xu); }
    assert.equal(J.step(a), null); assert(min >= 0); assert.equal(a.hub - a.promo, clean, 'quà không tạo ra H rút được'); assert(A.valid(a)); console.log('       hết 18 bước: cấp ' + A.card(a, a.hero).lv + ', ' + a.xu + ' xu, ' + a.gear.length + ' món đồ, ' + a.ve + ' vé'); });
  test('bán và mua bắp ngô ở Chợ không nhầm sang con Ngựa', () => { const w = setup(), b = w.players.b.acct; w.a.food.ngo = 5; const n = b.food.ngo; w.market.run('a', { do: 'sell', item: 'ngo', price: 4, n: 2 }); assert.equal(w.a.food.ngo, 3); assert.equal(w.book.orders[0].kind, 'food'); w.market.run('b', { do: 'buy', item: 'ngo', price: 4, n: 2 }); assert.equal(b.food.ngo, n + 2); });
  test('quà 7 ngày: mỗi ngày một lần, nghỉ không mất lượt, hết 7 thì thôi', () => { const w = setup(); no(() => w.j.run('a', { do: 'day' })); w.a.jr.i = 2; for (let i = 0; i < 7; i++) { w.j.run('a', { do: 'day' }); no(() => w.j.run('a', { do: 'day' })); t += (i === 3 ? 3 : 1) * NGAY; } no(() => w.j.run('a', { do: 'day' })); });
  test('người chơi cũ: mở sẵn hết, không phải làm lại, chỉ nhận mốc tháp mới', () => { const w = setup(), p = w.players.a; delete p.acct.jr; delete p.acct.ve; p.acct.tower = 12; const had = JSON.stringify([p.acct.hub, p.acct.xu, p.acct.cards]); U.player(p, t); assert.equal(JSON.stringify([p.acct.hub, p.acct.xu, p.acct.cards]), had); assert(Object.keys(J.FEATURES).every((f) => J.has(p.acct, f))); assert(!J.step(p.acct) && !J.mocReady(p.acct)); no(() => w.j.run('a', { do: 'moc' })); no(() => w.j.run('a', { do: 'day' })); p.acct.tower = 20; w.j.run('a', { do: 'moc' }); w.j.run('a', { do: 'moc' }); no(() => w.j.run('a', { do: 'moc' })); assert.equal(p.acct.ve, 1); });
  test('lượt làm nhanh chỉ dùng được đúng số lần tặng', () => { const w = setup(), p = w.players.a; p.acct.jr.q = { cay: 1 }; p.acct.seed.ngo = 5; w.farm.run('a', { do: 'plant', i: 0, c: 'ngo' }); w.farm.run('a', { do: 'plant', i: 1, c: 'ngo' }); assert.equal(p.farm.plots[0].done - t, C.VUON.FAST); assert(p.farm.plots[1].done - t > GIO / 2); });
}

console.log('Trang bị');
test('đủ 7 ô, nâng sao tốn đúng số tinh thể đúng màu và đúng số món trùng, tối đa 5 sao', () => {
  const { a } = world(); assert.equal(G.SLOTS.length, 7); const it = A.addGear(a, 'kiem-chien', 0, 1);
  G.CRYSTALS.forEach((c, i) => { a.cr[c.id] = G.NEED[i]; }); a.cr.trang--; assert.throws(() => A.gearUp(a, it.u), (e) => e.lack.item === 'cr-trang' && e.lack.n === 1); a.cr.trang++;
  assert.throws(() => A.gearUp(a, it.u), (e) => e.lack.item === 'kiem-chien' && e.lack.n === 1); assert.equal(a.cr.trang, G.NEED[0], 'thiếu món trùng thì không mất gì');
  const other = A.addGear(a, 'kiem-may', 0, 1), all = G.COPIES.reduce((x, y) => x + y, 0); for (let i = 0; i < all; i++) A.addGear(a, 'kiem-chien', 0, 1); const high = A.addGear(a, 'kiem-chien', 5, 1);
  for (let i = 0; i < 5; i++) { const before = { ...a.cr }, n = a.gear.length, c = G.CRYSTALS[i].id; if (i === 4) assert.equal(A.spare(a, it).length, G.COPIES[4]); A.gearUp(a, it.u); assert.equal(n - a.gear.length, G.COPIES[i]); for (const k of Object.keys(a.cr)) assert.equal(before[k] - a.cr[k], k === c ? G.NEED[i] : 0); }
  assert(a.gear.includes(other) && a.gear.includes(high), 'không đụng món khác tên hay món nhiều sao hơn');
  assert.equal(it.s, 5); no(() => A.gearUp(a, it.u), /tối đa/);
  const x = A.addGear(a, 'mu-may', 0, 1), y = A.addGear(a, 'mu-may', 0, 1); A.wear(a, y.u); a.cr.trang = 99; no(() => A.gearUp(a, x.u), /ghép/); A.gearUp(a, (A.unwear(a, 'mu'), y).u); assert(!a.gear.includes(x)); // món đang mặc không bị đem ghép
});
test('quần áo ở Cửa hàng: 35 món, 100 tới 1.000 xu, có chỉ số và lợi ích nông trại riêng', () => {
  const shop = Object.values(G.ITEMS).filter((x) => x.price); assert.equal(shop.length, 35); assert(shop.every((x) => x.price >= 100 && x.price <= 1000 && x.farm[1] > 0 && Object.values(G.stats({ g: x.id, s: 0, q: 1 })).some((v) => v > 0)));
  const { a } = world(); a.xu = 1000; const n = a.gear.length; no(() => A.buyGear(a, 'kiem-may'), /không bán/); no(() => A.buyGear(a, '__proto__')); A.buyGear(a, 'kiem-hoa'); assert.equal(a.xu, 0); assert.equal(a.gear.length, n + 1); assert.throws(() => A.buyGear(a, 'mu-hoa'), (e) => e.lack.n === 300); A.wear(a, a.gear[n].u); assert.equal(A.team(a).look.kiem, 'hoa'); assert(A.farm(a)[G.info('kiem-hoa').farm[0]] >= 6); });
test('hồ sơ công khai không lộ chỉ số, độ tốt, số dư', () => { const w = world(), it = A.addGear(w.a, 'ao-ngoc', 2, 1.07); A.wear(w.a, it.u); const s = JSON.stringify(w.social.card('a', 'b')); assert.match(s, /Áo Thạch Ngọc/); for (const k of ['"q"', '1.07', 'hub', 'xu', '"hp"', '"atk"', '"def"']) assert(!s.includes(k), 'lộ ' + k); });
test('loot Tháp: trao một lần, không tin số tầng vô lý, tầng cao tốt hơn', () => {
  const w = world(), r = w.tower.start('a', 1); t += 1000; assert.equal(w.tower.end('a', { run: r.run, cleared: 10, win: true }), null); no(() => w.tower.end('a', { run: r.run, cleared: 10 }), /đã nhận/);
  const q = w.tower.start('a', 1); t += 200e3; assert(w.tower.end('a', { run: q.run, cleared: 10, win: true }).xu === 10); no(() => w.tower.end('a', { run: q.run, cleared: 10 }));
  let lo = 0, hi = 0; for (let i = 0; i < 400; i++) { lo += w.tower.roll(w.players.b, 3).cr.tim || 0; hi += w.tower.roll(w.players.b, 10).cr.tim || 0; } assert.equal(lo, 0); assert(hi > 100);
});
test('hết lượt có đồ trong ngày thì thôi rơi', () => { const w = world(); let out = 0; for (let i = 0; i < 20; i++) { const r = w.tower.start('a', 1); t += 60e3; const g = w.tower.end('a', { run: r.run, cleared: 1 }); if (g.out) out++; } assert.equal(out, 5); });

test('tháp không giới hạn: lưu từng tầng, chơi lại từ tầng 1 tới tầng kế tiếp, không nhảy cóc', () => {
  const w = world(), climb = (from, n, wait = 200e3) => { const r = w.tower.start('a', from); t += wait; return w.tower.end('a', { run: r.run, cleared: n }); }; for (const x of [0, 2, 1.5, -1, '1', null]) no(() => w.tower.start('a', x));
  climb(1, 9); assert.equal(w.a.tower, 9); no(() => w.tower.start('a', 11), /tầng 10/); climb(10, 7); assert.equal(w.a.tower, 16); climb(3, 2); assert.equal(w.a.tower, 16, 'chơi lại tầng thấp không tụt');
  const r = w.tower.start('a', 17); t += 60e3; w.tower.mark('a', { run: 'sai', cleared: 5 }); assert.equal(w.a.tower, 16); w.tower.mark('a', { run: r.run, cleared: 2 }); assert.equal(w.a.tower, 18, 'ghi ngay khi qua tầng'); w.tower.mark('a', { run: r.run, cleared: 999 }); assert.equal(w.a.tower, 36, 'chỉ tin theo thời gian');
  let hp = 0; for (const from of [0, 9, 19, 49, 199]) { const b = B.create({ hero: 'moc', pet: 'ty', from }); assert(b.foe.maxHp > hp && Number.isFinite(b.foe.maxHp)); hp = b.foe.maxHp; } for (let i = 4; i < 60; i += 5) assert(B.foeAt(i).boss); });
test('tháp thêm 100 tầng: tầng 1 tới 110 đều có quái riêng, đủ hình, trùm mỗi 5 tầng; sau tầng 110 quay lại mạnh hơn', () => {
  const T = require('../js/thap-tang.js'), fs = require('fs'), seen = new Set(); assert.equal(T.LAST, 110); assert.equal(T.ZONES.length, 11);
  for (let i = 0; i < 110; i++) { const f = B.foeAt(i); assert(f.name && !seen.has(f.name), 'trùng tên ' + f.name); seen.add(f.name); assert(P.BEATS[f.el], f.name); assert(fs.existsSync(__dirname + '/../' + T.pic(f.src)), f.src); assert.equal(!!f.boss, i % 5 === 4); assert(!f.trait || T.TRAITS[f.trait]); assert(Number.isFinite(f.hue)); }
  assert.equal(B.foeAt(3).name, 'Người Đá Rêu', '10 tầng đầu giữ nguyên'); assert.match(B.foeAt(110).name, /^Dơi Lá \+1$/); assert.match(B.foeAt(210).name, /\+2$/); let hp = 0; for (let i = 0; i < 230; i += 5) { const h = B.create({ hero: 'hoa', pet: 'ty', from: i }).foe.maxHp; assert(h > hp); hp = h; }
  assert(C.THAP.XU(20) === 1 && C.THAP.XU(21) === 2 && C.THAP.XU(110) === 5); const J = require('../js/hanh-trinh.js'); for (let k = 3; k < 30; k++) for (const id of J.milestone(k).gear || []) assert(G.info(id.replace('*', 'hoa')), id); });
test('tài riêng của quái: khiên phép phải phá trước, gần hết máu thì hóa điên', () => {
  const at = (trait) => { for (let i = 10; i < 110; i++) if (B.foeAt(i).trait === trait && !B.foeAt(i).boss) return B.create({ hero: 'van', pet: 'ty', from: i, rng: seed(5) }); };
  let b = at('khien'); const sh = b.foe.sh, hp = b.foe.hp; assert(sh > 0); b.sk[0] = 0; assert(B.skill(b, 0)); assert(b.foe.sh < sh && b.foe.hp === hp);
  b = at('dien'); b.foe.hp = Math.round(b.foe.maxHp * 0.351); b.sk[0] = 0; B.skill(b, 0); assert.equal(b.foe.phase, 2); });

console.log('Kỹ năng');
test('mỗi hệ đủ 5 kỹ năng, dùng xong phải đợi hồi, kỹ năng chưa mở thì không dùng được', () => {
  for (const h of DM.HEROES) { const k = P.SKILLS[h.id]; assert.equal(k.length, 4); assert(P.ULT[h.id] && B.KITS[h.id].ult); for (const x of k) assert(P.skillText(x).length > 8 && x.cd >= 6 && !/undefined|NaN/.test(P.skillText(x)));
    const b = B.create({ hero: h.id, pet: 'ty', rng: seed(3) }); b.sk = [0, 0, 0, 0]; for (let n = 0; n < 4; n++) { b.gcd = 0; b.foe.hp = b.foe.maxHp; assert(B.skill(b, n), h.id + n); b.gcd = 0; assert(!B.skill(b, n)); } assert(!B.skill(b, 4) && !B.skill(b, -1));
    const q = B.create({ hero: h.id, pet: 'ty', skills: 1 }); q.sk = [0, 0, 0, 0]; assert(!B.skill(q, 1)); assert(B.skill(q, 0)); } });
test('P2P: lệnh lạ bị từ chối, choáng thì không dùng được kỹ năng, đối thủ không thấy giờ hồi và Tự đánh', () => {
  const f = (hero) => ({ hero, pet: 'ty', star: 1, level: 5, x: {} }), m = P.create(f('moc'), f('hoa'), seed(4)); assert(!P.act(m, 0, 's0'), 'chưa vào trận'); while (m.mode !== 'fight') P.step(m, 0.05);
  for (const x of ['s4', 's-1', 's', '__proto__', null, {}, 5, 'auto:2']) assert(!P.act(m, 0, x)); m.f[0].sk = [0, 0, 0, 0]; const hp = m.f[1].hp; assert(P.act(m, 0, 's0')); assert(m.f[1].hp < hp); assert(!P.act(m, 0, 's1'), 'phải nghỉ giữa hai kỹ năng'); m.f[0].gcd = 0; assert(P.act(m, 0, 's1')); assert(m.f[1].hold > 0); m.f[1].sk[0] = 0; m.f[1].ch = 100; assert(!P.act(m, 1, 's0') && !P.act(m, 1, 'ult'));
  P.act(m, 0, 'auto:1'); const s = P.snap(m, 1); assert(s.f[1].sk && !('sk' in s.f[0]) && !('au' in s.f[0])); });
test('P2P: tự đánh ngang máy cân sức, bấm tay giỏi thắng nhiều hơn; năm hệ không lệch quá', () => {
  const ids = DM.HEROES.map((h) => h.id), rng = seed(77), f = (hero, x) => ({ hero, pet: 'meo-may', star: 1, level: 10, x: {}, ...x }), run = (m, tick) => { while (m.mode !== 'end') { if (tick) tick(m); P.step(m, 0.05); } return m.winner === 0; };
  const win = Object.fromEntries(ids.map((x) => [x, 0])), N = 120; for (const a of ids) for (const b of ids) if (a !== b) for (let i = 0; i < N; i++) win[a] += run(P.create(f(a, { bot: 1 }), f(b, { bot: 1 }), rng)) / N / 4; for (const a of ids) assert(win[a] > 0.38 && win[a] < 0.63, a + ' ' + win[a]);
  let auto = 0, hand = 0; const human = (m) => { const [me, foe] = m.f; if (foe.cast > 0 && foe.cast < 0.45) P.act(m, 0, 'guard'); if (me.ch >= 100) P.act(m, 0, 'ult'); for (let k = 0; k < 4; k++) if (rng() < 0.2) P.act(m, 0, 's' + k); };
  for (let i = 0; i < 400; i++) { const me = f(ids[i % 5]), a = P.create(me, P.makeBot(me, 1000, rng), rng); P.act(a, 0, 'auto:1'); auto += run(a) / 400; hand += run(P.create(me, P.makeBot(me, 1000, rng), rng), human) / 400; } assert(auto > 0.3 && auto < 0.55, 'auto ' + auto); assert(hand > auto + 0.12, hand + ' ' + auto); });
test('Tự đánh tháp: người mới qua được mấy tầng đầu, tự chọn phước lành và đường, không treo', () => {
  const rng = seed(8), floors = []; for (let i = 0; i < 20; i++) { const b = B.create({ hero: 'hoa', pet: 'meo-may', skills: 2, rng }); let n = 0; while (b.mode !== 'dead' && n++ < 2e5) { if (b.mode === 'pick') { const ids = B.offers(b).map((x) => x.id), id = B.autoBoon(b, ids); assert(ids.includes(id)); B.takeBoon(b, id); } else if (b.mode === 'path') { const p = B.paths(b), k = B.autoPath(b, p); assert(p.includes(k)); B.takePath(b, k); } else { B.pilot(b, 1 / 60); B.step(b, 1 / 60); b.ev.length = 0; } } assert.equal(b.mode, 'dead'); floors.push(b.floor); } floors.sort((x, y) => x - y); assert(floors[2] >= 12, String(floors)); assert(floors[10] >= 35 && floors[10] < 100, String(floors)); });

console.log('Pet');
test('đủ 12 con giáp và 4 pet đặc biệt', () => { assert.equal(DM.PETS.filter((p) => p.kind === 'giap').length, 12); assert.equal(DM.PETS.filter((p) => p.kind === 'db').length, 4); assert(DM.PETS.every((p) => P.PET[p.id])); assert.equal(DM.RARITY.reduce((s, x) => s + x.rate, 0), 100); assert.deepEqual(DM.RARITY.map((x) => x.name), ['Phổ biến', 'Hiếm', 'Sử thi', 'Huyền thoại', 'Thần thoại']); });
test('12 con giáp: mỗi con giúp nông trại một kiểu, càng hiếm càng mạnh; thẻ cũ giữ bậc cũ', () => {
  const giap = DM.PETS.filter((p) => p.kind === 'giap'); assert.equal(new Set(giap.map((p) => p.farm[0])).size, 12);
  for (const p of giap) { let hp = 0, f = 0; for (const r of DM.RARITY) { const h = P.bonus(p.id, 1, 1, r.id).hp, v = Object.values(A.petFarm({ id: p.id, r: r.id, star: 1 }))[0]; assert(h > hp && v > f, p.id); hp = h; f = v; } }
  assert.equal(A.tierOf({ id: 'rong-con' }), 'Legacy'); assert.equal(A.keyOf({ id: 'ty' }), 'ty:Common'); assert.equal(A.kindOf('ty:Khac'), null); assert.equal(A.kindOf('lan:Epic'), null); });
test('trứng: tỉ lệ cố định, trùng thì lên sao rồi mới đổi tinh thể', () => {
  const rng = seed(9), n = {}; for (let i = 0; i < 20000; i++) { const a = A.fresh(false); a.hub = 200; const g = A.hatch(a, 200, rng); const r = g.id.split(':')[1]; n[r] = (n[r] || 0) + 1; assert.equal(a.hub, 0); } for (const x of DM.RARITY) assert(Math.abs(n[x.id] / 200 - x.rate) < 1.3, x.name + ' ' + n[x.id] / 200);
  const a = world().a, same = () => 0.01; a.hub = 9000; a.cards = a.cards.filter((c) => c.id !== 'ty'); assert.equal(A.hatch(a, 200, same).dup, ''); for (let i = 2; i <= 5; i++) assert.equal(A.hatch(a, 200, same).star, i); const k = a.cr.tim; assert.equal(A.hatch(a, 200, same).dup, 'gem'); assert.equal(a.cr.tim, k + 5); });
test('giá trứng tăng theo lịch, hết số trứng trong ngày thì dừng, giá đổi thì hỏi lại', () => {
  const w = world(), egg = require('../luat/trung.js')(w); w.book.egg = { from: t, day: '', sold: 0 }; w.a.hub = 1e6; assert.equal(egg.price(), 200); assert.equal(egg.info().next.price, 210); const h = w.a.hub; no(() => egg.open('a', 150), /200 H/); no(() => egg.open('a')); assert.equal(w.a.hub, h); egg.open('a', 200); assert.equal(w.a.hub, h - 200); assert.equal(egg.info().left, C.TRUNG.DAY - 1);
  t += 7 * NGAY; assert.equal(egg.price(), 210); no(() => egg.open('a', 200), /210 H/); w.book.egg.sold = C.TRUNG.DAY; w.book.egg.day = new Date(t + 7 * GIO).toISOString().slice(0, 10); no(() => egg.open('a', 210), /hết trứng/); t += NGAY; egg.open('a', 210); t += 1000 * NGAY; assert.equal(egg.price(), C.TRUNG.MAX); assert.equal(egg.info().next, null); });
test('pet dưới cấp 10, pet khóa, pet đang ra trận không bán được', () => {
  const w = world(), c = A.give(w.a, 'dan', { lv: 9 }); no(() => w.market.sell('a', { item: 'dan', u: c.u, price: 1200 }), /cấp 10/); c.lv = 10; w.a.pet = c.u; no(() => w.market.sell('a', { item: 'dan', u: c.u, price: 1200 }), /ra trận/);
  w.a.pet = w.a.cards.find((x) => x.id === 'meo-may').u; w.market.sell('a', { item: 'dan', u: c.u, price: 1200 }); assert(!A.card(w.a, c.u)); no(() => w.market.sell('a', { item: 'dan', u: c.u, price: 1200 })); no(() => A.equip(w.a, c.u));
});
test('pet đói không giúp nữa, cho ăn thì đánh tiếp', () => { const { a } = world(), c = A.card(a, a.pet), full = A.statsOf(a).hp; for (let i = 0; i < 20; i++) A.tire(a); assert(A.team(a).x.tired && A.card(a, a.pet)); assert(A.statsOf(a).hp < full); A.feedPet(a, c.u); assert(!A.team(a).x.tired); assert.equal(A.statsOf(a).hp, full); });
test('nâng cấp pet tốn xu và lương thực, thiếu thì không trừ gì', () => { const { a } = world(), c = A.card(a, a.pet); a.food = { 'ca-chua': 0, 'khoai-tay': 0, ngo: 0 }; const h = a.hub, x = a.xu; no(() => A.petLevel(a, c.u), /lương thực/); assert.equal(a.xu, x); a.food.ngo = 5; A.petLevel(a, c.u); assert.equal(a.hub, h); assert.equal(a.xu, x - 1); assert.equal(c.lv, 2); assert.equal(a.food.ngo, 4); });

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
test('nuôi gà có lãi vừa phải', () => { const c = C.VUON.CROPS, avg = (y) => (y[0] + 2 * y[1] + 3 * y[2]) / 100, feed = Object.values(c).reduce((s, x) => s + x.seed / avg(x.yield), 0), eggs = NGAY / C.VUON.LAY; const day = eggs * C.CHO.BASE.egg - feed; console.log(`       thức ăn ${feed.toFixed(2)} xu/ngày, ${eggs} trứng, lãi trước phí ${day.toFixed(2)} xu/ngày`); assert(day > 0 && day < 12); });

test('thanh HP gà tụt đều từ 100 về 0 trong 24 giờ', () => { const w = world(); w.farm.run('a', { do: 'hen' }); const hp = () => w.farm.view('a').hens.map((h) => h.full); assert.deepEqual(hp(), [100]); t += 6 * GIO; assert.deepEqual(hp(), [75]); t += 6 * GIO; assert.deepEqual(hp(), [50]); t += 11.9 * GIO; assert.deepEqual(hp(), [0]); t += 0.2 * GIO; assert.deepEqual(hp(), []); });
test('ao cá: thả, cho ăn, vớt, nới ao; không vớt hai lần', () => {
  const w = world(), run = (b) => w.farm.run('a', b), x = w.a.xu; A.card(w.a, w.a.pet).id = 'cu-den'; run({ do: 'stock', k: 'chep', n: 3 }); assert.equal(w.a.xu, x - 24); no(() => run({ do: 'stock', k: 'ro', n: 2 }), /còn 1 chỗ/); for (const [k, n] of [['ro', 0], ['ro', -1], ['ro', 1.5], ['__proto__', 1], ['ro', '1']]) no(() => run({ do: 'stock', k, n })); no(() => run({ do: 'fishing' }), /đủ lớn/);
  const f = A.foods(w.a), d = w.players.a.farm.pond.fish[0].done; run({ do: 'fishFeed' }); assert.equal(A.foods(w.a), f - 3); assert(w.players.a.farm.pond.fish[0].done < d); no(() => run({ do: 'fishFeed' }), /đã ăn/); t += 5.7 * GIO; run({ do: 'fishing' }); assert.equal(w.a.fish.chep, 3); no(() => run({ do: 'fishing' })); run({ do: 'openPond' }); assert.equal(w.players.a.farm.pond.size, 6);
  const c = A.card(w.a, w.a.pet); c.en = 10; A.feedPet(w.a, c.u, 'chep'); assert.equal(c.en, 80); assert.equal(w.a.fish.chep, 2); no(() => A.feedPet(w.a, c.u, 'tram'), /Hết/); w.market.sell('a', { item: 'chep', price: 8, n: 2 }); w.market.take('b', { id: w.book.orders[0].id, n: 2 }); assert.equal(w.b.fish.chep, 2);
});
test('nhà và pet giúp nông trại: nâng cấp trừ đúng xu, cây nhanh hơn, có trần', () => {
  const w = world(), run = (b) => w.farm.run('a', b); w.a.xu = 1e5; const crop = () => w.farm.view('a').crops.ngo.time, was = crop(), x = w.a.xu; run({ do: 'house' }); assert.equal(w.a.xu, x - C.VUON.HOUSE_COST[0]); assert(crop() < was); for (let i = 0; i < 8; i++) run({ do: 'house' }); assert.equal(w.players.a.farm.house, 10); no(() => run({ do: 'house' }), /tối đa/);
  const c = A.give(w.a, 'suu:Legacy', { star: 5 }); A.equip(w.a, c.u); assert(w.farm.view('a').bonus.time <= DM.FARM.time.max); assert(w.farm.view('a').bonus.time > 30); });
test('Thu hết: gom mọi ô đã chín, không gom ô chưa chín', () => { const w = world(); w.a.seed.ngo = 1; w.a.seed['ca-chua'] = 1; w.farm.run('a', { do: 'plant', i: 0, c: 'ca-chua' }); w.farm.run('a', { do: 'plant', i: 1, c: 'ngo' }); t += 0.5 * GIO; w.farm.run('a', { do: 'harvestAll' }); assert(!w.players.a.farm.plots[0] && w.players.a.farm.plots[1]); no(() => w.farm.run('a', { do: 'harvestAll' }), /Chưa có cây/); });
test('nuôi cá có lãi vừa phải', () => { for (const [k, f] of Object.entries(C.VUON.FISH)) { const day = (C.CHO.BASE[k] - f.seed) * NGAY / f.time; assert(day > 0 && day <= 24, k + ' ' + day); } });

console.log('Giá');
test('chỉ anh hùng và Trứng Bí Ẩn trừ H, mọi thứ khác trừ xu', () => {
  const { a } = world(), use = (f) => { const h = a.hub, x = a.xu; f(); return [h - a.hub, x - a.xu]; }; a.xu = 9000; a.food.ngo = 50; a.cr.trang = G.NEED[0]; A.addGear(a, 'kiem-may'); const c = A.give(a, 'ty'), g = A.addGear(a, 'kiem-may');
  assert.deepEqual(use(() => A.buy(a, 'moc')), [1000, 0]); assert.deepEqual(use(() => A.hatch(a, 200, () => 0.99)), [200, 0]); assert.deepEqual(use(() => A.buy(a, 'lan')), [0, 3600]); assert.deepEqual(use(() => A.starUp(a, c.u)), [0, 15]); assert.deepEqual(use(() => A.petLevel(a, c.u)), [0, 1]); assert.deepEqual(use(() => A.gearUp(a, g.u)), [0, 8]); assert.deepEqual(use(() => A.buyGear(a, 'giay-lam')), [0, 100]);
});
test('thiếu tiền thì báo thiếu bao nhiêu, loại nào, và không trừ gì', () => { const { a } = world(); a.xu = 40; a.hub = 30; for (const [f, cur, n] of [[() => A.buy(a, 'lan'), 'xu', 3560], [() => A.buy(a, 'moc'), 'hub', 970]]) assert.throws(f, (e) => e.friendly && e.lack.cur === cur && e.lack.n === n); assert.equal(a.xu, 40); assert.equal(a.hub, 30); });

console.log('Nạp Pi');
const paid = (no, pi, o = {}) => ({ identifier: 'pay-123456', direction: 'user_to_app', amount: pi, metadata: { no }, network: 'Pi Network', status: { developer_approved: false, transaction_verified: true, developer_completed: false, cancelled: false, user_cancelled: false }, transaction: { txid: TX, verified: true }, ...o });
function bank(w, q, { fail = '' } = {}) { const calls = []; return { calls, nap: require('../luat/nap.js')({ ...w, key: 'khoa-thu', sandbox: false, http: async (url, o) => { calls.push(o.method + ' ' + url.split('/payments/')[1]); if (fail && url.endsWith(fail)) return { ok: false, status: 400 }; if (url.endsWith('/complete')) q.status.developer_completed = true; return { ok: true, json: async () => q }; } }) }; }
const nope = (p, re) => assert.rejects(async () => p(), (e) => { assert(e.friendly, e.stack); assert.match(e.message, re); return true; });
test('nạp thật: duyệt, hoàn tất, cộng đúng một lần dù gọi lại', async () => {
  const w = world(), q = paid('NAP-000001', 2), { nap, calls } = bank(w, q), x = w.a.xu; nap.run('a', { do: 'nap', pi: 2, to: 'xu' }); assert.equal(w.a.xu, x, 'chưa trả thì chưa cộng'); await nope(() => nap.run('a', { do: 'napXong', no: 'NAP-000001', pay: 'pay-123456', tx: TX }), /không khớp/); await nope(() => nap.run('b', { do: 'napDuyet', no: 'NAP-000001', pay: 'pay-123456' }), /Không có đơn/);
  await nap.run('a', { do: 'napDuyet', no: 'NAP-000001', pay: 'pay-123456' }); assert.equal(w.a.xu, x); const done = () => nap.run('a', { do: 'napXong', no: 'NAP-000001', pay: 'pay-123456', tx: TX }); await Promise.allSettled([done(), done()].map(async (p) => p)); assert.equal(w.a.xu, x + 200); await done(); assert.equal(w.a.xu, x + 200); assert(calls.includes('POST pay-123456/approve') && calls.includes('POST pay-123456/complete'));
});
test('nạp thật: sai số Pi, sai đơn, sai mạng hoặc Pi từ chối thì không cộng', async () => {
  for (const [o, re] of [[{ amount: 0.1 }, /không khớp/], [{ metadata: { no: 'NAP-9' } }, /không khớp/], [{ direction: 'app_to_user' }, /không khớp/], [{ network: 'Pi Testnet' }, /sai mạng/]]) { const w = world(), { nap } = bank(w, paid('NAP-000001', 2, o)); nap.run('a', { do: 'nap', pi: 2, to: 'hub' }); await nope(() => nap.run('a', { do: 'napDuyet', no: 'NAP-000001', pay: 'pay-123456' }), re); }
  const w = world(), { nap } = bank(w, paid('NAP-000001', 2), { fail: '/complete' }), h = w.a.hub; nap.run('a', { do: 'nap', pi: 2, to: 'hub' }); await nap.run('a', { do: 'napDuyet', no: 'NAP-000001', pay: 'pay-123456' }); await nope(() => nap.run('a', { do: 'napXong', no: 'NAP-000001', pay: 'pay-123456', tx: TX }), /từ chối/); assert.equal(w.a.hub, h);
});
test('không có khóa Pi thì người thường không nạp được; số xấu bị chặn; tỉ giá nạp bằng tỉ giá rút', () => {
  const w = world(), nap = require('../luat/nap.js')({ ...w, key: '' }); no(() => nap.run('a', { do: 'nap', pi: 1, to: 'xu' }), /chưa bật/); w.players.a.test = true; const h = w.a.hub; for (const pi of [0, -1, NaN, 1e9, '1', 0.001, null]) no(() => nap.run('a', { do: 'nap', pi, to: 'hub' })); no(() => nap.run('a', { do: 'nap', pi: 1, to: 'cards' })); assert.match(nap.run('a', { do: 'nap', pi: 1.5, to: 'hub' }), /DEMO/); assert.equal(w.a.hub, h + 150); assert(w.book.dep.at(-1).demo); assert.equal(DM.HUB_PER_PI, C.RUT.HUB_PER_PI); assert.equal(C.NAP.XU_PER_HUB, 1);
});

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
  const w = world(), h = w.a.xu; w.a.cr.tim = 5; w.market.sell('a', { item: 'cr-tim', price: 20, n: 5 }); w.market.take('b', { id: w.book.orders[0].id, n: 5 }); assert.equal(w.a.xu, h + 90); assert.equal(w.b.cr.tim, 5);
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
  const w = world(), a = w.players.c.acct; a.hub = a.promo = 320; no(() => w.cash.ask('c', { h: 100, addr: ADDR }), /chỉ rút được 0/); const clean = cleanHub(w); w.book.orders.push({ id: 900, side: 'sell', pid: 'b', kind: 'cr', item: 'cr-do', cur: 'hub', price: 60, qty: 5, exp: t + NGAY }); // lệnh H đăng từ bản cũ
    w.market.take('c', { id: w.book.orders[0].id, n: 5 }); assert(cleanHub(w) <= clean, 'Hub tặng đã hóa thành Hub rút được');
  w.market.buy('b', { item: 'cr-trang', price: 5, n: 10 }); w.market.cancel('b', w.book.orders[0].id); assert(cleanHub(w) <= clean);
});
test('chặn khóa bí mật, địa chỉ sai, số âm; admin không tự duyệt', () => { const w = world(); no(() => w.cash.ask('a', { h: 100, addr: 'S' + 'A'.repeat(55) }), /bí mật/); for (const [h, addr] of [[100, 'abc'], [-100, ADDR], [99, ADDR], [1e9, ADDR], [100.5, ADDR]]) no(() => w.cash.ask('a', { h, addr })); w.cash.ask('ad', { h: 100, addr: ADDR }); no(() => w.cash.admin('ad', { do: 'claim', no: w.book.wd[0].no }), /chính mình/); });

console.log('Săn tinh thể');
test('đúng khung giờ Việt Nam, đúng số lượng, đỏ chỉ cuối tuần', () => {
  const w = world(), s = w.social, old = t; for (const [h, open] of [[3.99, 0], [4, 1], [4.99, 1], [5, 0], [12.5, 1], [13, 0], [22, 1], [23, 0]]) assert.equal(s.slot(Date.UTC(2026, 11, 26) + (h - 7) * GIO).open, !!open, 'giờ ' + h);
  assert.equal(s.target('trang', 100), 100); assert.equal(s.target('xanh', 100), 10); assert.equal(s.target('vang', 100), 5);
  t = Date.UTC(2026, 11, 26, 5, 1); s.map('a', { do: 'move', x: 100, y: 100 }); s.map('b', { do: 'move', x: 100, y: 100 }); s.hunt(); const e = w.book.hunt.ch[1]; assert.equal(e.made.trang, 5); assert.equal(e.made.do, 1); s.hunt(); assert.equal(e.items.length, 8);
  t = Date.UTC(2026, 11, 28, 5, 1); s.at.clear(); s.map('a', { do: 'move', x: 1, y: 1 }); s.hunt(); assert.equal(w.book.hunt.ch[1].made.do, undefined); t = old;
});
test('không nhặt từ xa, không nhặt trùng, không vượt giới hạn, không dịch chuyển', () => {
  const w = world(), s = w.social, old = t; t = Date.UTC(2026, 11, 28, 5, 1); s.map('a', { do: 'move', x: C0, y: C0 + 160 }); s.hunt(); const e = w.book.hunt.ch[1]; e.items = [...Array(12)].map((_, i) => ({ id: 'x' + i, k: 'trang', x: C0 + 700, y: C0 })); e.made.trang = 12; no(() => s.map('a', { do: 'pick', id: 'x0' }), /Lại gần/);
  t += 50; s.map('a', { do: 'move', x: C0 + 700, y: C0 }); assert(s.at.get('a').x < C0 + 200, 'nhảy cóc'); s.at.get('a').x = C0 + 700; s.at.get('a').y = C0; const n = w.a.cr.trang; for (let i = 0; i < 8; i++) s.map('a', { do: 'pick', id: 'x' + i }); no(() => s.map('a', { do: 'pick', id: 'x0' }), /nhặt mất/); no(() => s.map('a', { do: 'pick', id: 'x9' }), /đủ 8/); assert.equal(w.a.cr.trang, n + 8); t = old;
});

test('chia kênh: đông thì sang kênh sau, chỉ thấy người cùng kênh, tinh thể tách riêng', () => {
  const w = world(), s = w.social, old = t; t = Date.UTC(2026, 11, 28, 5, 1); const ids = [...Array(70)].map((_, i) => 'k' + i); for (const id of ids) { w.players[id] = structuredClone(w.players.c); s.map(id, { do: 'move', x: C0, y: C0 + 160 }); }
  const n = {}; for (const id of ids) n[s.at.get(id).ch] = (n[s.at.get(id).ch] || 0) + 1; assert.deepEqual(n, { 1: 30, 2: 30, 3: 10 }); const v = s.scene('k0'); assert.equal(v.ch, 1); assert.equal(v.others.length, 29); assert.equal(v.online, 70); assert.equal(v.chans.length, 4);
  s.map('k0', { do: 'kenh', ch: 3 }); assert.equal(s.scene('k0').others.length, 10); no(() => s.map('k0', { do: 'kenh', ch: 3 }), /đang ở kênh/); for (const ch of [0, 99, 1.5, 'x']) no(() => s.map('k0', { do: 'kenh', ch }), /Không có kênh/); for (let i = 1; i <= 10; i++) s.map('k' + i, { do: 'kenh', ch: 2 }); no(() => s.map('k11', { do: 'kenh', ch: 2 }), /đầy/);
  s.hunt(); const h = w.book.hunt; assert.equal(h.ch[1].items.some((x) => h.ch[2].items.includes(x)), false); assert(s.scene('k0').hunt.items === h.ch[3].items); h.got.k0 = { trang: 8 }; const it = h.ch[3].items.find((x) => x.k === 'trang'); Object.assign(s.at.get('k0'), { x: it.x, y: it.y }); no(() => s.map('k0', { do: 'pick', id: it.id }), /đủ/);
  t += 60e3; s.map('k0', { do: 'move', x: C0, y: C0 }); assert.equal(s.at.get('k0').ch, 3, 'quay lại đúng kênh cũ'); w.book.hunt.size = 3200; s.hunt(); assert.equal(w.book.hunt.got.k0.trang, 8); t = old;
});

console.log('Giao lưu');
test('làng 3D: tinh thể và chỗ đứng luôn nằm ở nơi đi tới được', () => {
  for (let k = 0; k < 800; k++) { const p = L.spot(Math.random), q = L.fix(p.x, p.y); assert(Math.hypot(p.x - q.x, p.y - q.y) < 1, 'tinh thể kẹt trong vật cản'); }
  for (const [x, y] of [[-9e9, 0], [9e9, 9e9], [C0, C0]]) { const q = L.fix(x, y); assert(q.x >= 0 && q.x <= L.SIZE && q.y >= 0 && q.y <= L.SIZE); }
});
test('nói giữa làng: người khác thấy vài giây, có giới hạn, tắt tin nhắn thì không thấy', () => {
  const w = world(), s = w.social, old = t; no(() => s.map('a', { do: 'say', text: 'chào' }), /vào bản đồ/); for (const x of ['a', 'b']) s.map(x, { do: 'move', x: C0, y: C0 + 160 });
  s.map('a', { do: 'say', text: ' chào\ncả nhà ' }); const seen = () => s.scene('b').others.find((o) => o.id === 'a'); assert.equal(seen().say, 'chào cả nhà'); assert(seen().pet && seen().hero);
  w.players.b.soc.mute = true; assert(!seen().say); no(() => s.map('b', { do: 'say', text: 'x' }), /tắt tin nhắn/); w.players.b.soc.mute = false;
  t += 9000; assert(!seen().say, 'lời nói phải tự tan'); no(() => s.map('a', { do: 'say', text: '  ' }), /Chưa có lời/); no(() => s.map('a', { do: 'say', text: 'x'.repeat(81) }), /tối đa/); no(() => { for (let k = 0; k < 60; k++) s.map('a', { do: 'say', text: 'x' }); }, /nhanh quá/); t = old;
});
test('hạ acc thử: chỉ hạ một lần, giữ thắng thua, thẻ đang dùng hợp lệ', () => {
  const up = require('../luat/nang-cap.js'), w = world(), p = w.players.a; Object.assign(p, { rating: 2400, win: 7, loss: 3 }); p.acct.hub = 50000; for (const id of ['rong-con', 'lan', 'hoa', 'lam']) A.give(p.acct, id); for (const c of p.acct.cards) { c.lv = 40; c.star = 5; }
  up.lower(p, 1200); const a = p.acct; assert.equal(a.hub, 1500); assert.equal(p.rating, 1200); assert.equal(p.win, 7); assert.equal(p.loss, 3); assert(a.cards.every((c) => c.lv <= 10) && a.cards.length <= 5); assert(a.cards.some((c) => c.u === a.hero) && a.cards.some((c) => c.u === a.pet)); assert(A.statsOf(a).hp > 0); a.hub = 1700; up.lower(p, 1200); assert.equal(a.hub, 1700);
});
test('tên pet là tên con vật tiếng Việt, đủ ảnh thẻ', () => { const fs = require('fs'), path = require('path'); assert.deepEqual(DM.PETS.slice(0, 4).map((x) => x.name), ['Chuột', 'Trâu', 'Cọp', 'Mèo']); assert(!DM.PETS.some((x) => /^(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/.test(x.name))); for (const x of [...DM.HEROES, ...DM.PETS]) assert(fs.existsSync(path.join(__dirname, '..', x.src)), x.src); });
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
  const w = world(), ids = ['a', 'b', 'c'], items = ['egg', 'ngo', 'cr-trang', 'cr-tim', 'chep'], R = (n) => Math.floor(Math.random() * n); for (const id of ids) { const a = w.players[id].acct; a.egg = 50; a.food.ngo = 50; a.cr.trang = 50; a.cr.tim = 50; a.fish.chep = 50; a.promo = 300; }
  const goods = () => items.map((i) => sum(w, (a) => (i === 'egg' ? a.egg : i === 'ngo' ? a.food.ngo : i === 'chep' ? a.fish.chep : a.cr[i.slice(3)])) + w.book.orders.filter((o) => o.side === 'sell' && o.item === i).reduce((s, o) => s + o.qty, 0)).join();
  const money = () => A.money(allHub(w) + sum(w, (a) => a.xu) + w.book.orders.filter((o) => o.side === 'buy' && o.cur === 'xu').reduce((s, o) => s + o.hold, 0)); let m = money(), cl = cleanHub(w); const g = goods(); let done = 0;
  for (let i = 0; i < 5000; i++) { const id = ids[R(3)], item = items[R(5)], o = w.book.orders[R(w.book.orders.length || 1)], b = w.market.bounds(item); try { [() => w.market.sell(id, { item, price: b.min + R(b.max - b.min), n: 1 + R(5) }), () => w.market.buy(id, { item, price: b.min + R(b.max - b.min), n: 1 + R(5) }), () => o && w.market.take(id, { id: o.id, n: 1 + R(5) }), () => o && w.market.cancel(id, o.id), () => A.toXu(w.players[id].acct, 1 + R(3))][R(5)](); done++; } catch (e) { if (!e.friendly) throw e; } const x = money(); assert(x <= m + 0.001, 'sinh tiền ở bước ' + i); m = x; assert.equal(goods(), g); const c = cleanHub(w); assert(c <= cl + 0.001, 'Hub tặng hóa Hub sạch ở bước ' + i); cl = c; for (const q of ids) assert(w.players[q].acct.hub >= 0 && w.players[q].acct.xu >= 0 && w.players[q].acct.promo <= w.players[q].acct.hub + 0.001); }
  assert(done > 500);
});

console.log('Nhiệm vụ, sự kiện, dân làng');
{
  const N = require('../js/nhiem-vu.js'), setup = () => { const w = world(); w.jr = require('../luat/hanh-trinh.js')(w); w.q = require('../luat/nhiem-vu.js')({ ...w, give: w.jr.give }); w.go = (n, b, f) => { const was = w.q.look('a'); f(); w.q.on('a', n, b, was); }; return w; };
  test('nhiệm vụ ngày: đếm đúng, nhận một lần, sang ngày làm lại, quà không có H', () => {
    const w = setup(), a = w.a; for (const x of [...N.QUESTS, ...N.BOXES]) assert(!x.gift.hub); for (const e of N.EVENTS) { assert.equal(e.gifts.length, N.MARKS.length); assert(e.gifts.every((g) => !g.hub)); } assert(N.QUESTS.length >= 15);
    a.seed.ngo = 9; for (let i = 0; i < 4; i++) w.go('farm', { do: 'plant' }, () => w.farm.run('a', { do: 'plant', i, c: 'ngo' })); t += 2 * GIO; w.go('farm', { do: 'harvestAll' }, () => w.farm.run('a', { do: 'harvestAll' })); assert.equal(a.nv.n.plant, 4); assert.equal(a.nv.n.harvest, 4);
    no(() => w.q.run('a', { do: 'nv', id: 'harvest' }), /Chưa đủ/); a.nv.n.harvest = 8; const h = a.hub, x = a.xu; w.q.run('a', { do: 'nv', id: 'harvest' }); assert.equal(a.xu, x + 6); assert.equal(a.hub, h); no(() => w.q.run('a', { do: 'nv', id: 'harvest' }), /đã nhận/); no(() => w.q.run('a', { do: 'nv', id: '__proto__' })); no(() => w.q.run('a', { do: 'nv', id: 'b4' }), /Chưa đủ/);
    t += NGAY; assert.equal(N.list(a, t).find((q) => q.id === 'harvest').n, 0); });
  test('tháp: số tầng tính nhiệm vụ không vượt thời gian đã chơi', () => { const w = setup(); w.tower.start('a', 1); t += 10e3; const b = { do: 'end', run: w.players.a.tw.run.id, cleared: 99, perfects: 1e9, ults: 1e9 }; w.go('tower', b, () => w.tower.end('a', b)); assert.equal(w.a.nv.n.floor, 3); assert(w.a.nv.n.perfect <= 48 && w.a.nv.n.ult <= 12); assert(!w.a.nv.n.boss); });
  test('sự kiện: 4 lễ hội xoay theo tuần, có trần điểm ngày, sang tuần tính lại', () => {
    assert.equal(new Set([0, 1, 2, 3].map((i) => N.event(t + i * 7 * NGAY).id)).size, 4); const end = N.endOf(t); assert(end > t && end - t <= 7 * NGAY); assert.equal(N.week(end), N.week(t) + 1); assert.equal(N.week(end - 1), N.week(t)); assert.equal(new Date(end + 7 * GIO).getUTCDay(), 1);
    const w = setup(), a = w.a; for (let i = 0; i < 200; i++) w.q.on('a', 'dau', { win: true }); assert.equal(a.sk.pt, N.cap(t)); w.q.run('a', { do: 'sk', i: 0 }); no(() => w.q.run('a', { do: 'sk', i: 0 }), /đã nhận/); no(() => w.q.run('a', { do: 'sk', i: 4 }), /Chưa đủ/); no(() => w.q.run('a', { do: 'sk', i: '0' })); t = end + 1; assert.equal(N.sk(a, t).pt, 0); });
  test('dân làng: có hồ sơ, nông trại, luôn đi lại được, không lọt vào người chơi, chợ, xếp hạng', () => {
    const w = world(), keys = Object.keys(w.players).join(), dan = require('../luat/dan-lang.js')(w), s = require('../luat/giao-luu.js')({ ...w, dan }); s.map('a', { do: 'move' }); let m = s.scene('a'); assert(m.others.length >= C.DAN.IT_NHAT, String(m.others.length)); assert(m.online > m.others.length); assert.equal(new Set(m.others.map((o) => o.name)).size, m.others.length);
    const first = Object.fromEntries(m.others.map((o) => [o.id, o])); let moved = 0; for (let i = 0; i < 40; i++) { t += 1000; s.map('a', { do: 'move' }); m = s.scene('a'); for (const o of m.others) { const p = L.fix(o.x, o.y); assert(Math.hypot(p.x - o.x, p.y - o.y) < 12, 'đứng trong vật cản'); } } for (const o of m.others) if (first[o.id] && Math.hypot(o.x - first[o.id].x, o.y - first[o.id].y) > 40) moved++; assert(moved > m.others.length / 2, 'đi lại ' + moved);
    for (const o of m.others) { const c = s.card(o.id, 'a'), v = s.visit(o.id, 'a'); assert(c.name && c.level >= 1 && v.farm.plots.length >= 4 && v.farm.plots.every((x) => !x || x.done > x.at)); assert(!JSON.stringify([o, c, v]).match(/"(dan|bot|hub|q)":/)); }
    const id = m.others[0].id; s.social('a', { do: 'ask', id }); s.social('a', { do: 'say', id, text: 'chào' }); assert.equal(s.friends('a').talks[0].id, id); s.social('a', { do: 'block', id }); assert(!s.scene('a').others.some((o) => o.id === id)); assert.equal(Object.keys(w.players).join(), keys); assert.equal(s.online(), 1);
    const again = require('../luat/dan-lang.js')(w); assert(again.get(id), 'khởi động lại vẫn là người cũ'); no(() => s.card('khong-co', 'a')); });
}
Promise.all(later).then(() => { console.log(`\n${ok} đạt, ${bad} hỏng`); process.exit(bad ? 1 : 0); });
