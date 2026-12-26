// Máy chủ Đảo Mây: phục vụ game, ghép trận P2P, giữ điểm rank và bảng xếp hạng. Không cần cài gói.
//   node may-chu.js            chỉ máy này vào được, có 2 acc test
//   TU_DUNG=5                  số phút không ai thao tác thì tự tắt, 0 là chạy mãi (mặc định 5 trên máy này, 0 khi mở mạng ngoài)
//   QUAN_TRI=ma1,ma2          mã người chơi (xem ở màn Ví) được vào trang #/quan-tri. Trên máy này mặc định là test1
//   PI_API_KEY=...            khóa API lấy ở Pi Developer Portal, có thì mới nạp Pi thật được. PI_SANDBOX=1 khi thử trên Pi Testnet
//   Trong HubPi thì chạy bằng hub/chay.js: đăng nhập bằng vé của HubPi, dữ liệu nằm trong Postgres
//   HOST=0.0.0.0 node may-chu.js   mở cho mạng ngoài, acc test tự tắt (bật lại bằng ACC_TEST=1)
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
global.window = global;
require('./js/data.js');
const { DM } = global, P = require('./js/pvp.js'), A = require('./js/account.js'), G = require('./js/trang-bi.js'), { THU_NGHIEM } = require('./luat/cau-hinh.js'), upgrade = require('./luat/nang-cap.js');

const PORT = Number(process.env.PORT) || 8787, HOST = process.env.HOST || '127.0.0.1';
const TEST = process.env.ACC_TEST ? process.env.ACC_TEST === '1' : HOST === '127.0.0.1';
const FILE = path.join(process.env.DU_LIEU || path.join(__dirname, 'du-lieu'), 'nguoi-choi.json'), LEDGER = path.join(path.dirname(FILE), 'so-cai.jsonl');
const ADMINS = (process.env.QUAN_TRI || (TEST ? 'test1' : '')).split(',').map((x) => x.trim()).filter(Boolean), hubAdmins = new Set(), isAdmin = (id) => ADMINS.includes(id) || hubAdmins.has(id);
const IDLE = (process.env.TU_DUNG ? Number(process.env.TU_DUNG) || 0 : HOST === '127.0.0.1' ? 5 : 0) * 60e3, GRACE = 65e3; // GRACE: chờ các tab đang ẩn kịp gửi EXP
const BOT_AFTER = [10, 20], TICK = 50; // giây chờ người thật, mỗi lượt tìm lấy ngẫu nhiên trong khoảng này
const HUB = global.DAO_MAY_HUB || null; // có khi chạy trong HubPi (hub/chay.js)

/* ---------- Người chơi ---------- */
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
let players = {}, book = { next: 0, orders: [] };
if (HUB) ({ players, book } = HUB.data);
else if (fs.existsSync(FILE)) { // file hỏng thì dừng, không ghi đè
  const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  if (d.players) ({ players, book } = d); else players = d; // bản cũ chỉ có người chơi
}

/* ---------- Đồng hồ ---------- */
// Giờ máy chủ chỉ đi tới. Đồng hồ máy bị chỉnh lùi thì vẫn tính tiếp từ mốc đã lưu.
// LECH_GIO (số giờ) chỉ để thử sự kiện theo giờ, bắt buộc dùng thư mục dữ liệu riêng.
const SHIFT = TEST && process.env.DU_LIEU ? (Number(process.env.LECH_GIO) || 0) * 3600e3 : 0;
const T0 = performance.now();
let base = Math.max(Date.now() + SHIFT, book.beat || 0);
const now = () => Math.round(base + performance.now() - T0);
const lastBeat = book.beat || now();

/* ---------- Lưu ---------- */
const owner = new WeakMap(), ledger = []; // sổ cái: mỗi dòng một lần Hub hoặc xu thay đổi
A.onMove = (a, row) => { ledger.push(JSON.stringify({ ...row, id: owner.get(a) || '?' })); };
let saving = null;
function write() {
  clearTimeout(saving);
  saving = null;
  book.beat = now();
  if (HUB) return HUB.kho.save(players, book, ledger.splice(0));
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify({ players, book }));
  fs.renameSync(FILE + '.tmp', FILE);
  if (ledger.length) fs.appendFileSync(LEDGER, ledger.splice(0).join('\n') + '\n');
}
function store() { if (!saving) saving = setTimeout(write, HUB ? 2000 : 500); }

const blank = (name, rating = P.START) => ({ name, rating, win: 0, loss: 0, heroes: {}, pets: {}, acct: A.fresh(false) });
const testTokens = {};
for (const [id, p] of Object.entries(players)) if (!p.acct) p.acct = A.fresh(false); else owner.set(p.acct, id);
if (TEST) for (const [id, acc] of Object.entries(DM.TEST_ACCS)) {
  players[id] = players[id] || { ...blank(acc.name, acc.rating), test: true };
  if (!players[id].acct || !players[id].tested) Object.assign(players[id], { acct: A.fresh(true), tested: 1 });
  testTokens[id] = crypto.randomBytes(24).toString('hex');
}
for (const [id, p] of Object.entries(players)) { if (!A.valid(p.acct)) throw new Error('Tài khoản ' + id + ' bị hỏng. Máy chủ dừng để không ghi đè dữ liệu.'); owner.set(p.acct, id); }
upgrade({ players, book }, FILE, now());
// Acc thử được cộng thêm đồ một lần để thử các màn mới, không đụng tới thứ đang có.
if (TEST) for (const id of Object.keys(DM.TEST_ACCS)) {
  const p = players[id], a = p.acct;
  if (p.kit) continue;
  p.kit = 1;
  A.move(a, 'xu', 200, 'Quà acc thử');
  for (const c of Object.keys(a.cr)) a.cr[c] += 10;
  for (const c of Object.keys(a.food)) { a.food[c] += 10; a.seed[c] += 3; }
  a.egg += 3;
  for (const [g, st] of [['kiem-chien', 1], ['khien-ngoc', 0], ['ao-trung', 1]]) A.addGear(a, g, st, 1);
}

// Hạ sức hai acc thử của bản cũ, đúng một lần, có chép riêng dữ liệu trước khi hạ.
if (TEST && Object.keys(DM.TEST_ACCS).some((id) => !players[id].low)) {
  const keep = path.join(path.dirname(FILE), 'nguoi-choi.truoc-ha-cap.json');
  if (fs.existsSync(FILE) && !fs.existsSync(keep)) fs.copyFileSync(FILE, keep);
  for (const id of Object.keys(DM.TEST_ACCS)) upgrade.lower(players[id], DM.TEST_ACCS[id].rating);
}

const world = { players, book, now, test: TEST, isAdmin };
const farm = require('./luat/vuon.js')(world), tower = require('./luat/thap.js')(world), social = require('./luat/giao-luu.js')({ ...world, farm, dan: require('./luat/dan-lang.js')({ ...world, farm }) });
const season = require('./luat/mua.js').create(world), cash = require('./luat/rut.js')(world), topup = require('./luat/nap.js')({ ...world, save: write }), market = require('./cho.js')(world), egg = require('./luat/trung.js')(world), journey = require('./luat/hanh-trinh.js')(world), quest = require('./luat/nhiem-vu.js')({ ...world, give: journey.give });
farm.pause(now() - lastBeat);
store();

// Tài khoản HubPi -> người chơi. Mã người chơi là số ngẫu nhiên, không lộ ID HubPi cho người khác.
const byUid = new Map(Object.entries(players).filter(([, p]) => p.uid).map(([id, p]) => [p.uid, id]));
function hubLogin(raw) {
  const t = HUB.ticket(raw);
  if (!t) return null;
  let id = byUid.get(t.uid);
  if (!id) {
    id = crypto.randomBytes(8).toString('hex');
    players[id] = { ...blank(''), uid: t.uid };
    byUid.set(t.uid, id); owner.set(players[id].acct, id); upgrade.player(players[id], now());
  }
  players[id].name = HUB.name(t.name, t.uid);
  store();
  return { id: hubSeat(id, t), token: HUB.open(t) };
}
function hubSeat(id, t) { if (t.admin) hubAdmins.add(id); else hubAdmins.delete(id); return id; }

function login({ token, acc, ticket }) {
  if (HUB) return hubLogin(ticket);
  if (TEST && Object.hasOwn(testTokens, acc)) return { id: acc, token: testTokens[acc] };
  const old = token && who(token);
  if (old) return { id: old, token };
  const fresh = crypto.randomBytes(24).toString('hex'), id = crypto.randomBytes(8).toString('hex');
  players[id] = { ...blank('Mây ' + (1000 + crypto.randomInt(9000))), key: hash(fresh) };
  owner.set(players[id].acct, id); upgrade.player(players[id], now());
  store();
  return { id, token: fresh };
}
function who(token) {
  if (typeof token !== 'string' || !token) return null;
  if (HUB) { const t = HUB.session(token), id = t && byUid.get(t.uid); return id ? hubSeat(id, t) : null; }
  const test = Object.keys(testTokens).find((id) => testTokens[id] === token);
  if (test) return test;
  const h = hash(token);
  return Object.keys(players).find((id) => players[id].key === h) || null;
}
const me = (id) => { const { name, rating, win, loss } = players[id]; return { id, name, rating, win, loss, admin: isAdmin(id) }; };

/* ---------- Ghép trận ---------- */
const queue = [], matches = new Set(), busy = new Map(); // busy: id -> chỗ ngồi
const send = (seat, msg) => { if (seat.res && !seat.res.writableEnded) seat.res.write(JSON.stringify(msg) + '\n'); };

function join(id, res) {
  const seat = { id, res, at: Date.now(), wait: BOT_AFTER[0] + Math.random() * (BOT_AFTER[1] - BOT_AFTER[0]) };
  busy.set(id, seat);
  queue.push(seat);
  send(seat, { k: 'wait' });
  res.on('close', () => {
    seat.res = null;
    const at = queue.indexOf(seat);
    if (at >= 0) { queue.splice(at, 1); busy.delete(id); }
    if (seat.match) seat.match.f[seat.side].gone = true; // rớt mạng: máy đánh nốt, kết quả vẫn tính
  });
}

function begin(a, b) {
  const pick = (s) => { const p = players[s.id]; return { name: p.name, rating: p.rating, ...A.team(p.acct) }; };
  // Đội hình được chụp lại lúc vào trận, đổi đồ giữa trận không có tác dụng.
  for (const s of [a, b]) if (s) A.tire(players[s.id].acct);
  const pa = pick(a), pb = b ? pick(b) : P.makeBot(pa, pa.rating, Math.random, pa.name);
  const m = P.create(pa, pb);
  m.seats = b ? [a, b] : [a];
  m.seats.forEach((s, i) => { s.match = m; s.side = i; send(s, { k: 'match', side: i, f: m.f.map(P.card) }); });
  m.n = 0;
  matches.add(m);
}

function matchmake() {
  const t = Date.now(), waited = (s) => (t - s.at) / 1000;
  for (const s of [...queue]) {
    if (!queue.includes(s)) continue;
    // Chỉ ghép khi điểm gần nhau; chờ càng lâu khoảng tìm càng rộng (100 tới 400 điểm).
    const gap = (o) => Math.abs(players[o.id].rating - players[s.id].rating);
    const rival = queue.filter((o) => o !== s && gap(o) <= 100 + 30 * Math.min(BOT_AFTER[0], Math.max(waited(s), waited(o)))).sort((x, y) => gap(x) - gap(y))[0];
    if (!rival && waited(s) < s.wait) continue;
    for (const x of [s, rival]) if (x) queue.splice(queue.indexOf(x), 1);
    begin(s, rival);
  }
}

function finish(m) {
  matches.delete(m);
  const before = m.f.map((f) => f.rating);
  m.seats.forEach((s, i) => {
    const p = players[s.id], win = m.winner === i, d = P.delta(before[i], before[1 - i], win);
    p.rating += d;
    p[win ? 'win' : 'loss']++;
    for (const [book, id] of [[p.heroes, m.f[i].hero], [p.pets, m.f[i].pet]]) {
      const r = book[id] || (book[id] = { win: 0, n: 0 });
      r.n++; if (win) r.win++;
    }
    busy.delete(s.id);
    season.record(p, { win, bot: !!m.f[1 - i].bot, hero: m.f[i].hero, pet: m.f[i].pet, delta: d, foe: m.f[1 - i].name, foeId: m.seats[1 - i] && m.seats[1 - i].id });
    const exp = P.EXP[win ? 'win' : 'loss'], up = A.addExp(p.acct, exp);
    journey.on(s.id, 'dau'); quest.on(s.id, 'dau', { win });
    send(s, { k: 'end', win, delta: d, exp, up, me: me(s.id), acct: p.acct });
    if (s.res) s.res.end();
  });
  store();
}

let last = Date.now();
setInterval(() => {
  const t = Date.now(), dt = Math.min(0.25, Math.max(0, (t - last) / 1000));
  last = t;
  if (!season.roll(matches.size > 0)) matchmake();
  for (const m of [...matches]) {
    for (let left = dt; left > 0; left -= 0.05) P.step(m, Math.min(0.05, left));
    if (++m.n % 2 && m.mode !== 'end' && !m.ev.length) continue;
    m.seats.forEach((s, i) => send(s, { k: 's', ...P.snap(m, i), ev: m.ev }));
    m.ev = [];
    if (m.mode === 'end') finish(m);
  }
}, TICK);

/* ---------- Việc định kỳ ---------- */
setInterval(() => {
  // Máy tính vừa ngủ dậy: đẩy đồng hồ tới đúng giờ và không tính khoảng ngủ vào cơn đói của gà.
  const gap = Date.now() + SHIFT - now();
  if (gap > 5000 && gap < 7 * 864e5) { base += gap; farm.pause(gap); }
  if (market.sweep()) store();
  social.hunt();
}, 1000);
setInterval(store, 30e3); // ghi mốc "còn sống" để biết máy chủ đã nghỉ bao lâu
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await write();
  process.exit(0);
}
// Trong HubPi: chay.mjs nhắn 'stop' (Windows không có SIGTERM); chay.mjs tắt đột ngột thì kênh nối đứt.
if (HUB && process.send) { process.on('message', (m) => { if (m === 'stop') stop(); }); process.on('disconnect', stop); }
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, stop);

/* ---------- Tự dừng ---------- */
// Chỉ tính lúc người chơi thật sự thao tác (ping, đăng nhập, mở trang), không tính các lần tự tải lại.
let touched = Date.now();
if (IDLE) setInterval(() => {
  if (Date.now() - touched < IDLE + GRACE || matches.size) return;
  write();
  console.log('Không ai thao tác, máy chủ tự dừng.');
  process.exit(0);
}, 5000);

/* ---------- Bảng xếp hạng ---------- */
function board(id) {
  const list = Object.entries(players).filter(([, p]) => p.win + p.loss > 0 && (TEST || !p.test));
  const top = list.map(([pid, p]) => ({ me: pid === id, name: p.name, rating: p.rating, win: p.win, n: p.win + p.loss, hero: A.team(p.acct).hero, pet: A.team(p.acct).pet, look: A.team(p.acct).look })).sort((a, b) => b.rating - a.rating);
  const by = (book) => list.flatMap(([pid, p]) => Object.entries(p[book]).map(([item, r]) => ({ me: pid === id, item, name: p.name, win: r.win, n: r.n }))).sort((a, b) => b.win - a.win || b.win / b.n - a.win / a.n).slice(0, 50);
  return { players: top.slice(0, 50), rank: top.findIndex((x) => x.me) + 1, heroes: by('heroes'), pets: by('pets'), week: season.weekTop(id), past: season.past(id), prizes: season.prizes, goals: season.goals(id), nextWeek: season.nextWeek(), nextMonth: season.nextMonth(), now: now(), hist: players[id].hist };
}

/* ---------- HTTP ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const json = (res, code, data) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };

function readBody(req) {
  return new Promise((ok, fail) => {
    let s = '';
    req.on('data', (d) => { s += d; if (s.length > 2000) { fail(new Error('quá dài')); req.destroy(); } });
    req.on('end', () => { try { const v = JSON.parse(s || '{}'); ok(v && typeof v === 'object' ? v : {}); } catch (e) { fail(e); } });
    req.on('error', fail);
  });
}

// EXP từ Tháp Mây do trình duyệt báo lên, nên giới hạn để không bơm được: tối đa 4.000 mỗi 10 phút.
function account(id, a, body) {
  const u = body.u;
  if (body.do === 'choose') { A.choose(a, String(body.id)); return 'Chào mừng tới Đảo Mây'; }
  if (a.needHero) A.fail('Hãy chọn anh hùng trước');
  if (body.do === 'view') return '';
  if (body.do === 'buy') A.buy(a, String(body.id));
  else if (body.do === 'star') A.starUp(a, u);
  else if (body.do === 'equip') A.equip(a, u);
  else if (body.do === 'petup') A.petLevel(a, u);
  else if (body.do === 'petfeed') A.feedPet(a, u, body.what);
  else if (body.do === 'wear') A.wear(a, u);
  else if (body.do === 'unwear') A.unwear(a, String(body.slot));
  else if (body.do === 'gearup') A.gearUp(a, u);
  else if (body.do === 'hatch') return egg.open(id, body.price);
  else if (body.do === 'gear') return `Đã mua ${A.buyGear(a, String(body.id)) && G.info(body.id).name}`;
  else if (body.do === 'toxu') A.toXu(a, body.n);
  else if (body.do === 'exp') {
    const p = players[id], t = Date.now();
    if (!p.expAt || t - p.expAt > 600e3) { p.expAt = t; p.expSum = 0; }
    const n = Math.max(0, Math.min(4000 - p.expSum, Math.floor(Number(body.n)) || 0));
    p.expSum += n;
    A.addExp(a, n);
  } else A.fail('Không hiểu yêu cầu');
  return '';
}
// Mỗi nhóm việc: run đổi dữ liệu và trả về lời nhắn, view trả về phần dữ liệu kèm theo.
const GROUPS = {
  acct: { run: (id, b) => account(id, players[id].acct, b), view: () => ({ egg: egg.info() }) },
  jr: { run: (id, b) => journey.run(id, b) },
  nv: { run: (id, b) => quest.run(id, b) },
  market: { run: (id, b) => market.run(id, b), view: (id) => ({ orders: market.list(id), fee: market.feeInfo(id), lim: market.limits() }) },
  farm: { run: (id, b) => farm.run(id, b), view: (id) => ({ farm: farm.view(id) }) },
  tower: { run: (id, b) => (b.do === 'start' ? tower.start(id, b.from) : b.do === 'mark' ? tower.mark(id, b) : b.do === 'end' ? tower.end(id, b) : A.fail('Không hiểu yêu cầu')) },
  map: { quiet: true, run: (id, b) => social.map(id, b), view: (id, b) => ({ map: social.scene(id, b.since) }) },
  social: { run: (id, b) => social.social(id, b), view: (id, b) => ({ social: social.friends(id), chat: b.do === 'chat' || b.do === 'say' ? social.chat(id, b.id) : undefined }) },
  look: { run: () => '', view: (id, b) => (b.do === 'visit' ? { visit: social.visit(b.id, id) } : { card: social.card(b.id, id) }) },
  wallet: { run: (id, b) => (b.do === 'list' ? '' : THU_NGHIEM ? A.fail('Đảo Mây đang thử nghiệm, chưa mở nạp và rút') : ['nap', 'napDuyet', 'napXong'].includes(b.do) ? topup.run(id, b) : b.do === 'ask' ? cash.ask(id, b) : b.do === 'cancel' ? cash.cancel(id, b.no) : A.fail('Không hiểu yêu cầu')), view: (id) => ({ wd: cash.mine(id), rule: cash.rule, demo: !!players[id].test, dep: topup.mine(id), top: topup.info(id) }) },
  admin: { run: (id, b) => cash.admin(id, b), view: (id) => (isAdmin(id) ? { wd: cash.all(), dep: topup.all(), reports: book.reports.slice(0, 50).map((x) => ({ ...x, from: (players[x.from] || {}).name, name: social.nameOf(x.to) })) } : {}) }
};
const READ = new Set(['list', 'view', 'chat', 'card', 'visit', 'move']);

async function api(req, res, name) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Chỉ nhận POST' });
  let body;
  try { body = await readBody(req); } catch { return json(res, 400, { error: 'Dữ liệu sai' }); }
  if (name === 'login') { touched = Date.now(); const r = login(body); if (!r) return json(res, 401, { error: 'Vé vào game đã hết hạn, hãy mở lại' }); return json(res, 200, { token: r.token, me: me(r.id), acct: players[r.id].acct, egg: egg.info() }); }
  const id = who((req.headers.authorization || '').replace(/^Bearer /, ''));
  if (!id) return json(res, 401, { error: 'Chưa đăng nhập' });
  if (name === 'ping') { touched = Date.now(); return json(res, 200, {}); }
  if (Object.hasOwn(GROUPS, name)) {
    const p = players[id], a = p.acct, g = GROUPS[name], rid = typeof body.rid === 'string' ? body.rid.slice(0, 40) : '', read = READ.has(body.do);
    let note = '', error, short, extra = {};
    if (a.needHero && !(name === 'acct' && body.do === 'choose')) return json(res, 200, { acct: a, error: 'Hãy chọn anh hùng trước' });
    // Cùng một mã yêu cầu chỉ được xử lý một lần, dù mạng gửi lại hay bấm lặp.
    if (!read && rid && p.rids.includes(rid)) return json(res, 200, { acct: a, note: 'Yêu cầu này đã được xử lý rồi', dup: true, ...(g.view ? g.view(id, { ...body, do: 'list' }) : {}) });
    try {
      if (!read && rid) p.rids = [rid, ...p.rids].slice(0, 60); // ghi mã trước, vì nạp Pi phải chờ trả lời từ Pi
      journey.gate(id, name, body.do);
      const was = read ? null : quest.look(id);
      note = await g.run(id, body);
      if (!read) { journey.on(id, name, body); quest.on(id, name, body, was); }
      if (!read) { if (name === 'wallet' || name === 'admin') write(); else store(); }
    } catch (e) { if (!read && rid) p.rids = p.rids.filter((x) => x !== rid); if (!e.friendly) throw e; error = e.message; short = e.lack; }
    try { if (g.view) extra = g.view(id, body); } catch (e) { if (!e.friendly) throw e; error = error || e.message; }
    if (g.quiet && read) return json(res, 200, { error, ...extra });
    return json(res, 200, { acct: a, note, error, lack: short, ...extra });
  }
  if (name === 'board') return json(res, 200, board(id));
  if (name === 'act') { const s = busy.get(id); return json(res, 200, { ok: !!(s && s.match && P.act(s.match, s.side, body.what)) }); }
  if (name === 'fight') {
    if (players[id].acct.needHero) return json(res, 409, { error: 'Hãy chọn anh hùng trước' });
    try { journey.gate(id, 'fight', 'fight'); } catch (e) { return json(res, 409, { error: e.message }); }
    if (busy.has(id)) return json(res, 409, { error: 'Acc này đang trong trận khác' });
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store, no-transform', // kiểu này không bị proxy và Cloudflare gom lại hay nén
      'X-Accel-Buffering': 'no' });
    return join(id, res);
  }
  return json(res, 404, { error: 'Không có' });
}

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  if (HUB && url === '/healthz') return json(res, 200, { ok: true });
  // HubPi hỏi chuyển Hub <-> H: bản thử nghiệm luôn từ chối, HubPi tự hoàn lại Hub cho người chơi.
  if (HUB && url === '/internal/hub/transfer') return HUB.isHub(req.headers['x-hub-secret']) ? json(res, 200, { ok: false, error: 'Đảo Mây đang thử nghiệm, chưa mở nạp và rút Hub' }) : json(res, 403, { error: 'Không có quyền' });
  if (url.startsWith('/api/')) return void api(req, res, url.slice(5)).catch((e) => { console.error(e); if (!res.headersSent) json(res, 500, { error: 'Lỗi máy chủ' }); });
  if (HUB) { res.writeHead(404); return res.end(); } // giao diện do web HubPi phục vụ
  const rel = url === '/' ? '/index.html' : url;
  // Chỉ phục vụ file của game, không bao giờ phục vụ du-lieu/ hay mã máy chủ.
  if (!/^\/(index\.html|(css|js|assets)\/[\w/-]+\.(css|js|webp|svg|mp3))$/.test(rel)) { res.writeHead(404); return res.end(); }
  if (rel === '/index.html') touched = Date.now();
  fs.readFile(path.join(__dirname, rel), (e, d) => {
    const r = !e && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''), from = r && +r[1], to = r && Math.min(r[2] ? +r[2] : d.length - 1, d.length - 1); // nhạc cần đọc từng khúc mới tua được
    if (r && from <= to) { res.writeHead(206, { 'Content-Type': TYPES[path.extname(rel)], 'Content-Range': `bytes ${from}-${to}/${d.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': to - from + 1, 'Cache-Control': 'no-cache' }); return res.end(d.subarray(from, to + 1)); }
    res.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(rel)], 'Cache-Control': 'no-cache' }); res.end(e ? '' : d); });
}).listen(PORT, HOST, () => {
  console.log(`Đảo Mây: http://localhost:${PORT}`);
  if (TEST) for (const id of Object.keys(DM.TEST_ACCS)) console.log(`  acc test: http://localhost:${PORT}/?acc=${id}#/dau-truong`);
});
