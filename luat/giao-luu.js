// Bản đồ, bạn bè, nhắn tin, ghé thăm và săn tinh thể. Vị trí người chơi chỉ nằm trong bộ nhớ máy chủ.
const crypto = require('crypto');
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), P = require('../js/pvp.js');
const { CHAT, SAN, GIO, NGAY } = require('./cau-hinh.js');
const { fail } = A;
const W = 390, H = 640, SPEED = 190, ONLINE = 45e3;
// Chỗ đứng lúc mới ra bản đồ: vòng quanh quảng trường, mỗi người một góc cố định để không chồng lên nhau.
const home = (id) => { const a = crypto.createHash('sha1').update(id).digest()[0] / 256 * Math.PI * 2; return { x: Math.round(W / 2 + Math.cos(a) * 85), y: Math.round(H / 2 + 25 + Math.sin(a) * 60) }; };

module.exports = ({ players, book, now, farm, test, rng = Math.random }) => {
  const at = new Map(), rate = new Map(); // at: id -> { x, y, t }
  const get = (id) => (typeof id === 'string' && Object.hasOwn(players, id) ? players[id] : fail('Không có người chơi này'));
  const online = () => { const t = now(); for (const [id, q] of at) if (t - q.t > ONLINE) at.delete(id); return at.size; };
  function limit(id, key, max, ms) {
    const k = id + key, t = now(), list = (rate.get(k) || []).filter((x) => t - x < ms);
    if (list.length >= max) fail('Bạn thao tác nhanh quá, chờ một chút nhé');
    list.push(t); rate.set(k, list);
  }
  const blocked = (a, b) => players[a].soc.bl.includes(b) || players[b].soc.bl.includes(a);

  /* ---------- Hồ sơ công khai ---------- */
  // Chỉ có tên đồ, độ hiếm và sao. Không có chỉ số, độ tốt `q`, số dư hay kho đồ.
  function card(id, viewer) {
    const p = get(id), t = A.team(p.acct), pc = A.card(p.acct, p.acct.pet), me = players[viewer].soc;
    return {
      id, name: p.name, hero: t.hero, level: t.level, pet: t.pet, star: t.star, petLv: pc ? pc.lv : 1, tier: P.tier(p.rating).name,
      gear: A.worn(p.acct).map((g) => { const x = G.info(g.g); return { slot: x.slot, name: x.name, tier: x.tier, star: g.s }; }),
      friend: me.fr.includes(id), asked: p.soc.req.includes(viewer), asking: me.req.includes(id), blocked: me.bl.includes(id), online: at.has(id)
    };
  }
  const visit = (id, viewer) => { get(id); if (blocked(id, viewer)) fail('Không ghé thăm được người này'); return { who: card(id, viewer), farm: farm.peek(id) }; };

  /* ---------- Bạn bè ---------- */
  const drop = (list, id) => { const i = list.indexOf(id); if (i >= 0) list.splice(i, 1); };
  const acts = {
    ask(id, to) {
      const me = players[id].soc, him = get(to).soc;
      if (id === to) fail('Đây là bạn mà');
      if (blocked(id, to)) fail('Không kết bạn được với người này');
      if (me.fr.includes(to)) fail('Hai bạn đã là bạn bè');
      if (me.req.includes(to)) return acts.accept(id, to);
      if (him.req.includes(id)) fail('Đã gửi lời mời rồi');
      limit(id, 'req', CHAT.REQ_HOUR, GIO);
      if (him.req.length >= 50) fail('Người này có quá nhiều lời mời');
      him.req.push(id);
      return 'Đã gửi lời mời kết bạn';
    },
    accept(id, to) {
      const me = players[id].soc, him = get(to).soc;
      if (!me.req.includes(to)) fail('Không có lời mời này');
      if (me.fr.length >= 100 || him.fr.length >= 100) fail('Danh sách bạn đã đầy');
      drop(me.req, to); drop(him.req, id); me.fr.push(to); him.fr.push(id);
      return 'Đã kết bạn';
    },
    deny(id, to) { drop(players[id].soc.req, to); return 'Đã bỏ lời mời'; },
    unfriend(id, to) { drop(players[id].soc.fr, to); drop(get(to).soc.fr, id); return 'Đã hủy kết bạn'; },
    block(id, to) { if (id === to) fail('Không thể tự chặn'); acts.unfriend(id, to); const me = players[id].soc; drop(me.req, to); drop(players[to].soc.req, id); if (!me.bl.includes(to)) me.bl.push(to); return 'Đã chặn'; },
    unblock(id, to) { drop(players[id].soc.bl, to); return 'Đã bỏ chặn'; },
    mute(id) { const me = players[id].soc; me.mute = !me.mute; return me.mute ? 'Đã tắt tin nhắn từ mọi người' : 'Đã bật lại tin nhắn'; },
    report(id, to, body) {
      get(to);
      const why = String(body.why || '').trim().slice(0, 200) || fail('Hãy ghi lý do');
      limit(id, 'rep', CHAT.REPORT_DAY, NGAY);
      book.reports = [{ at: now(), from: id, to, why }, ...book.reports].slice(0, 500);
      return 'Đã gửi báo cáo cho quản trị viên';
    },
    say(id, to, body) {
      const him = get(to), text = String(body.text || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
      if (id === to) fail('Không nhắn cho chính mình');
      if (!text) fail('Tin nhắn trống');
      if (text.length > CHAT.LEN) fail(`Tin nhắn tối đa ${CHAT.LEN} ký tự`);
      if (blocked(id, to)) fail('Không nhắn được cho người này');
      if (him.soc.mute) fail('Người này đang tắt tin nhắn');
      if (players[id].soc.mute) fail('Bạn đang tắt tin nhắn, hãy bật lại trước');
      limit(id, 'say', CHAT.PER_MIN, 60e3);
      const k = key(id, to), list = book.msgs[k] || (book.msgs[k] = []);
      // Người lạ chỉ gửi được vài tin cho tới khi bên kia trả lời.
      if (!him.soc.fr.includes(id) && !list.some((m) => m.by === to) && list.filter((m) => m.by === id).length >= CHAT.STRANGER) fail('Hãy chờ người này trả lời hoặc kết bạn trước');
      list.push({ by: id, at: now(), text });
      if (list.length > CHAT.KEEP) list.shift();
      return '';
    }
  };
  const key = (a, b) => [a, b].sort().join('|');
  function social(id, body) {
    if (body.do === 'list' || body.do === 'chat') return '';
    if (!['ask', 'accept', 'deny', 'unfriend', 'block', 'unblock', 'mute', 'report', 'say'].includes(body.do)) fail('Không hiểu yêu cầu');
    return acts[body.do](id, body.id, body);
  }
  function chat(id, to) {
    get(to);
    const list = book.msgs[key(id, to)] || [], me = players[id];
    if (list.length) (me.read || (me.read = {}))[to] = list[list.length - 1].at;
    return list.map((m) => ({ mine: m.by === id, at: m.at, text: m.text }));
  }
  function friends(id) {
    const me = players[id], brief = (x) => players[x] && { id: x, name: players[x].name, hero: A.team(players[x].acct).hero, level: A.team(players[x].acct).level, online: at.has(x) };
    const talks = Object.entries(book.msgs).filter(([k]) => k.split('|').includes(id)).map(([k, l]) => { const to = k.split('|').find((x) => x !== id), last = l[l.length - 1]; return last && { ...brief(to), last: last.text, at: last.at, unread: last.by !== id && last.at > ((me.read || {})[to] || 0) }; }).filter((x) => x && x.id && !me.soc.bl.includes(x.id)).sort((a, b) => b.at - a.at);
    return { friends: me.soc.fr.map(brief).filter(Boolean), asks: me.soc.req.map(brief).filter(Boolean), blocks: me.soc.bl.map(brief).filter(Boolean), talks, mute: me.soc.mute };
  }

  /* ---------- Săn tinh thể ---------- */
  const vn = (t) => new Date(t + 7 * GIO);
  // Khung giờ đang mở hoặc sắp mở. Khóa là thời điểm bắt đầu, nên mỗi khung chỉ mở đúng một lần.
  function slot(t = now()) {
    const d = vn(t), day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 7 * GIO;
    for (const add of [0, NGAY]) for (const h of SAN.HOURS) { const from = day + add + h * GIO; if (t < from + GIO) return { from, to: from + GIO, open: t >= from, weekend: [0, 6].includes(vn(from).getUTCDay()) }; }
    return null;
  }
  const target = (k, n) => { const c = SAN.KINDS[k]; return Math.max(c.min, Math.min(c.max, Math.round(n * c.n))); }; // làm tròn gần nhất
  function hunt() {
    const s = slot(), n = online();
    if (!s.open) { book.hunt = null; return s; }
    if (!book.hunt || book.hunt.from !== s.from) book.hunt = { from: s.from, peak: 0, made: {}, items: [], got: {} };
    const e = book.hunt;
    if (n > e.peak) {
      e.peak = n; // đông thêm thì thả thêm cho đủ, vắng đi thì không thả lại
      for (const [k, c] of Object.entries(SAN.KINDS)) {
        if (c.weekend && !s.weekend) continue;
        for (let i = e.made[k] || 0, max = target(k, n); i < max; i++) e.items.push({ id: crypto.randomBytes(5).toString('hex'), k, x: Math.round(24 + rng() * (W - 48)), y: Math.round(70 + rng() * (H - 110)) });
        e.made[k] = Math.max(e.made[k] || 0, target(k, n));
      }
    }
    return s;
  }
  const capOf = (k) => { const e = book.hunt; return Math.min(SAN.KINDS[k].cap, Math.max(1, Math.ceil((SAN.FAIR * (e.made[k] || 0)) / Math.max(1, e.peak)))); };
  function pick(id, cid) {
    const s = hunt(), e = book.hunt, me = at.get(id);
    if (!s.open || !e) fail('Chưa tới giờ săn tinh thể');
    if (!me) fail('Hãy vào bản đồ trước');
    const i = e.items.findIndex((x) => x.id === cid), it = e.items[i];
    if (!it) fail('Người khác vừa nhặt mất rồi');
    if (Math.hypot(it.x - me.x, it.y - me.y) > SAN.REACH) fail('Lại gần hơn mới nhặt được');
    const got = e.got[id] || (e.got[id] = {});
    if ((got[it.k] || 0) >= capOf(it.k)) fail(`Bạn đã nhặt đủ ${capOf(it.k)} viên loại này trong giờ này`);
    e.items.splice(i, 1); got[it.k] = (got[it.k] || 0) + 1; players[id].acct.cr[it.k]++;
    return `Nhặt được 1 tinh thể ${G.CRYSTALS.find((c) => c.id === it.k).name}`;
  }

  /* ---------- Bản đồ ---------- */
  function moveTo(id, x, y) {
    const t = now(), q = at.get(id) || { ...home(id), t: t - 1000 };
    x = Math.max(16, Math.min(W - 16, Number(x) || q.x)); y = Math.max(60, Math.min(H - 16, Number(y) || q.y));
    // Máy chủ giới hạn tốc độ, nên không nhảy tới chỗ tinh thể được.
    const d = Math.hypot(x - q.x, y - q.y), max = (SPEED * Math.min(2000, t - q.t)) / 1000, k = d > max ? max / d : 1;
    at.set(id, { x: q.x + (x - q.x) * k, y: q.y + (y - q.y) * k, t });
  }
  function map(id, body) {
    if (!['move', 'pick'].includes(body.do)) fail('Không hiểu yêu cầu');
    let note = '';
    if (body.do === 'move') moveTo(id, body.x, body.y); else note = pick(id, body.id);
    return note;
  }
  function scene(id) {
    const s = hunt(), me = at.get(id) || home(id), e = book.hunt;
    const near = [...at].filter(([x]) => x !== id && !blocked(id, x)).slice(0, 60).map(([x, q]) => ({ id: x, name: players[x].name, hero: A.team(players[x].acct).hero, x: Math.round(q.x), y: Math.round(q.y) }));
    return { me: { x: Math.round(me.x), y: Math.round(me.y) }, online: online(), others: near, hunt: { ...s, now: now(), items: e ? e.items : [], got: e ? e.got[id] || {} : {}, cap: e ? Object.fromEntries(Object.keys(e.made).map((k) => [k, capOf(k)])) : {}, hours: SAN.HOURS } };
  }
  return { card, visit, social, chat, friends, map, scene, hunt, slot, target, online, at };
};
