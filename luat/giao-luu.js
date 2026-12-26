// Bản đồ, bạn bè, nhắn tin, ghé thăm và săn tinh thể. Vị trí người chơi chỉ nằm trong bộ nhớ máy chủ.
const crypto = require('crypto');
const A = require('../js/account.js'), G = require('../js/trang-bi.js'), P = require('../js/pvp.js'), L = require('../js/dia-hinh.js');
const { CHAT, SAN, KENH, GIO, NGAY } = require('./cau-hinh.js');
const { fail } = A;
const ONLINE = 45e3, TALK = 8e3; // TALK: lời nói trên đầu hiện trong bao lâu
// Chỗ đứng lúc mới ra bản đồ: vòng quanh quảng trường, mỗi người một góc cố định để không chồng lên nhau.
const home = (id) => { const a = crypto.createHash('sha1').update(id).digest()[0] / 256 * Math.PI * 2; return L.fix(L.unit(Math.cos(a) * 7), L.unit(Math.sin(a) * 7)); };

module.exports = ({ players, book, now, farm, test, dan = null, rng = Math.random }) => {
  // Người chơi hoặc dân làng. Dân làng chỉ có ở đây, không nằm trong players.
  const who = (id) => (Object.hasOwn(players, id) ? players[id] : dan && dan.get(id)) || null, isDan = (id) => !Object.hasOwn(players, id) && !!who(id);
  const chOf = (id) => (at.has(id) ? at.get(id).ch : isDan(id) ? dan.where(id) : 0), extra = (ch, real) => (dan && ch ? dan.count(ch, real) : 0);
  const at = new Map(), rate = new Map(), last = new Map(), said = []; let saidNo = 0; // at: id -> { x, y, t, ch }, last: kênh đứng lần trước
  const get = (id) => (typeof id === 'string' && who(id)) || fail('Không có người chơi này');
  const online = () => { const t = now(); for (const [id, q] of at) if (t - q.t > ONLINE) at.delete(id); return at.size; };
  /* ---------- Kênh ---------- */
  const crowd = () => { const n = {}; for (const q of at.values()) n[q.ch] = (n[q.ch] || 0) + 1; return n; };
  // Người mới vào kênh cũ nếu còn chỗ, không thì kênh đầu tiên chưa đông. Mọi kênh đều đông thì vào kênh vắng nhất.
  function seat(id) {
    const n = crowd(), old = last.get(id), all = [...Array(KENH.MAX)].map((_, i) => i + 1);
    if (old && (n[old] || 0) < KENH.FULL) return old;
    return all.find((c) => (n[c] || 0) < KENH.SOFT) || all.sort((a, b) => (n[a] || 0) - (n[b] || 0) || a - b)[0];
  }
  // Danh sách để chọn: các kênh đang có người, kèm một kênh trống kế tiếp.
  function channels() { const n = crowd(), used = Object.keys(n).map(Number), free = [...Array(KENH.MAX)].map((_, i) => i + 1).find((c) => !n[c]); return [...used, ...(free ? [free] : [])].sort((a, b) => a - b).map((c) => ({ ch: c, n: (n[c] || 0) + extra(c, n[c] || 0), full: (n[c] || 0) >= KENH.FULL })); }
  function change(id, ch) {
    const q = at.get(id);
    if (!q) fail('Hãy vào bản đồ trước');
    if (!Number.isInteger(ch) || ch < 1 || ch > KENH.MAX) fail('Không có kênh này');
    if (q.ch === ch) fail('Bạn đang ở kênh này');
    if ((crowd()[ch] || 0) >= KENH.FULL) fail('Kênh này đã đầy');
    limit(id, 'kenh', 6, 60e3);
    at.set(id, { ...q, ch, say: '' }); last.set(id, ch);
    return `Đã sang kênh ${ch}`;
  }
  function limit(id, key, max, ms) {
    const k = id + key, t = now(), list = (rate.get(k) || []).filter((x) => t - x < ms);
    if (list.length >= max) fail('Bạn thao tác nhanh quá, chờ một chút nhé');
    list.push(t); rate.set(k, list);
  }
  const blocked = (a, b) => who(a).soc.bl.includes(b) || who(b).soc.bl.includes(a);

  /* ---------- Hồ sơ công khai ---------- */
  // Chỉ có tên đồ, độ hiếm và sao. Không có chỉ số, độ tốt `q`, số dư hay kho đồ.
  function card(id, viewer) {
    const p = get(id), t = A.team(p.acct), pc = A.card(p.acct, p.acct.pet), me = players[viewer].soc;
    return {
      id, name: p.name, hero: t.hero, level: t.level, pet: t.pet, petTier: pc ? A.tierOf(pc) : 'Common', star: t.star, petLv: pc ? pc.lv : 1, look: t.look, house: p.farm.house, tier: P.tier(p.rating).name,
      gear: A.worn(p.acct).map((g) => { const x = G.info(g.g); return { slot: x.slot, name: x.name, tier: x.tier, star: g.s }; }),
      friend: me.fr.includes(id), asked: p.soc.req.includes(viewer), asking: me.req.includes(id), blocked: me.bl.includes(id), online: !!chOf(id), ch: chOf(id)
    };
  }
  const visit = (id, viewer) => { get(id); if (blocked(id, viewer)) fail('Không ghé thăm được người này'); return { who: card(id, viewer), farm: isDan(id) ? dan.farm(id) : farm.peek(id) }; };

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
    block(id, to) { if (id === to) fail('Không thể tự chặn'); acts.unfriend(id, to); const me = players[id].soc; drop(me.req, to); drop(get(to).soc.req, id); if (!me.bl.includes(to)) me.bl.push(to); return 'Đã chặn'; },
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
  const brief = (id) => { const a = who(id).acct, t = A.team(a); return { hero: t.hero, level: t.level, look: t.look, pet: t.pet, petLv: t.x.plv || 1, petTier: t.x.pr }; };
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
    const me = players[id], brief = (x) => who(x) && { id: x, name: who(x).name, hero: A.team(who(x).acct).hero, level: A.team(who(x).acct).level, look: A.team(who(x).acct).look, online: !!chOf(x) };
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
  // Mỗi kênh có tinh thể riêng theo số người của kênh. `got` (đã nhặt) tính chung mọi kênh, nên đổi kênh không nhặt thêm được.
  function hunt() {
    const s = slot();
    online();
    if (!s.open) { book.hunt = null; return s; }
    if (!book.hunt || book.hunt.from !== s.from) book.hunt = { from: s.from, size: L.SIZE, ch: {}, got: {} };
    const h = book.hunt;
    // Máy chủ vừa đổi bản đồ giữa giờ săn: thả lại trên bản đồ mới, vẫn nhớ ai đã nhặt gì.
    if (h.size !== L.SIZE) { h.size = L.SIZE; h.ch = {}; for (const k of ['peak', 'made', 'items']) delete h[k]; }
    for (const [c, n] of Object.entries(crowd())) scatter(h.ch[c] || (h.ch[c] = { peak: 0, made: {}, items: [] }), n, s);
    return s;
  }
  function scatter(e, n, s) {
    if (n > e.peak) {
      e.peak = n; // đông thêm thì thả thêm cho đủ, vắng đi thì không thả lại
      for (const [k, c] of Object.entries(SAN.KINDS)) {
        if (c.weekend && !s.weekend) continue;
        for (let i = e.made[k] || 0, max = target(k, n); i < max; i++) e.items.push({ id: crypto.randomBytes(5).toString('hex'), k, ...L.spot(rng) });
        e.made[k] = Math.max(e.made[k] || 0, target(k, n));
      }
    }
  }
  const pile = (id) => { const h = book.hunt, q = at.get(id); return (h && q && h.ch[q.ch]) || null; };
  const capOf = (k, e) => { return Math.min(SAN.KINDS[k].cap, Math.max(1, Math.ceil((SAN.FAIR * (e.made[k] || 0)) / Math.max(1, e.peak)))); };
  function pick(id, cid) {
    const s = hunt(), e = pile(id), me = at.get(id);
    if (!s.open) fail('Chưa tới giờ săn tinh thể');
    if (!me || !e) fail('Hãy vào bản đồ trước');
    const i = e.items.findIndex((x) => x.id === cid), it = e.items[i];
    if (!it) fail('Người khác vừa nhặt mất rồi');
    if (Math.hypot(it.x - me.x, it.y - me.y) > SAN.REACH) fail('Lại gần hơn mới nhặt được');
    const got = book.hunt.got[id] || (book.hunt.got[id] = {});
    if ((got[it.k] || 0) >= capOf(it.k, e)) fail(`Bạn đã nhặt đủ ${capOf(it.k, e)} viên loại này trong giờ này`);
    e.items.splice(i, 1); got[it.k] = (got[it.k] || 0) + 1; players[id].acct.cr[it.k]++;
    return `Nhặt được 1 tinh thể ${G.CRYSTALS.find((c) => c.id === it.k).name}`;
  }

  /* ---------- Bản đồ ---------- */
  function moveTo(id, x, y) {
    const t = now(); online(); // bỏ người đã rời trước khi xếp chỗ
    const q = at.get(id) || { ...home(id), t: t - 1000, ch: seat(id) };
    ({ x, y } = L.fix(Number(x) || q.x, Number(y) || q.y));
    // Máy chủ giới hạn tốc độ, nên không nhảy tới chỗ tinh thể được.
    const d = Math.hypot(x - q.x, y - q.y), max = (L.SPEED * Math.min(2000, t - q.t)) / 1000, k = d > max ? max / d : 1;
    last.set(id, q.ch); at.set(id, { ...q, x: q.x + (x - q.x) * k, y: q.y + (y - q.y) * k, t });
  }
  // Nói giữa làng: mọi người trên bản đồ thấy trong vài giây, không lưu lại.
  function shout(id, raw) {
    const text = String(raw || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim(), q = at.get(id);
    if (!q) fail('Hãy vào bản đồ trước');
    if (!text) fail('Chưa có lời nào');
    if (text.length > CHAT.MAP_LEN) fail(`Lời nói tối đa ${CHAT.MAP_LEN} ký tự`);
    if (players[id].soc.mute) fail('Bạn đang tắt tin nhắn, hãy bật lại trước');
    limit(id, 'map', CHAT.PER_MIN, 60e3);
    q.say = text; q.said = now();
    said.push({ n: ++saidNo, by: id, ch: q.ch, at: q.said, text }); if (said.length > CHAT.LOG * KENH.MAX) said.shift();
    return '';
  }
  // Lời nói gần đây trong kênh, chỉ giữ trong bộ nhớ. since: số thứ tự đã nhận, để không gửi lại.
  const heard = (id, ch, since) => (players[id].soc.mute ? [] : said.filter((m) => m.n > since && m.ch === ch && now() - m.at < CHAT.LOG_AGE && who(m.by) && !blocked(id, m.by)).slice(-CHAT.LOG).map((m) => ({ n: m.n, id: m.by, mine: m.by === id, name: who(m.by).name, at: m.at, text: m.text })));
  const talk = (q) => (q.say && now() - q.said < TALK ? { say: q.say, said: q.said } : {});
  function map(id, body) {
    if (!['move', 'pick', 'say', 'kenh'].includes(body.do)) fail('Không hiểu yêu cầu');
    let note = '';
    if (body.do === 'move') moveTo(id, body.x, body.y); else if (body.do === 'say') note = shout(id, body.text); else if (body.do === 'kenh') note = change(id, body.ch); else note = pick(id, body.id);
    return note;
  }
  function scene(id, since) {
    const s = hunt(), me = at.get(id) || { ...home(id), ch: 0 }, e = pile(id), h = book.hunt;
    const near = [...at].filter(([x, q]) => x !== id && q.ch === me.ch && !blocked(id, x)).slice(0, 60).map(([x, q]) => ({ id: x, name: players[x].name, ...brief(x), x: Math.round(q.x), y: Math.round(q.y), ...(players[id].soc.mute ? {} : talk(q)) }));
    const real = me.ch ? crowd()[me.ch] || 0 : 0;
    if (dan && me.ch) for (const q of dan.list(me.ch, real, (by, text) => { said.push({ n: ++saidNo, by, ch: me.ch, at: now(), text }); if (said.length > CHAT.LOG * KENH.MAX) said.shift(); })) if (near.length < 60 && !blocked(id, q.id)) near.push({ id: q.id, name: who(q.id).name, ...brief(q.id), x: q.x, y: q.y, ...(players[id].soc.mute ? {} : talk(q)) });
    const chans = channels();
    return { me: { x: Math.round(me.x), y: Math.round(me.y), ...talk(me) }, online: online() + (dan ? chans.reduce((n, c) => n + c.n, 0) - Object.values(crowd()).reduce((n, c) => n + c, 0) : 0), ch: me.ch, chans, others: near, talk: heard(id, me.ch, Number(since) || 0), hunt: { ...s, now: now(), items: e ? e.items : [], got: h ? h.got[id] || {} : {}, cap: e ? Object.fromEntries(Object.keys(e.made).map((k) => [k, capOf(k, e)])) : {}, hours: SAN.HOURS } };
  }
  return { nameOf: (id) => (who(id) || {}).name, card, visit, social, chat, friends, map, scene, hunt, slot, target, online, at };
};
