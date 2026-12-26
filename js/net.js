// Nối đấu P2P với máy chủ (may-chu.js). Không có máy chủ thì đấu với máy ngay trên trình duyệt.
DM.net = (() => {
  const P = DM.pvp, KEY = 'dao-may-token' + (DM.ACC || DM.MOI ? ':' + (DM.ACC || DM.MOI) : '');
  const LOCAL_WAIT = 3;
  let token = null, online = null, mine = null, egg = null, why = '';
  const LOST = 'Mất kết nối máy chủ, hãy thử lại';

  const post = (name, body, signal) => fetch('api/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}), signal });
  const localMe = () => { const { rating, win, loss } = DM.save.data.pvp; return { name: DM.ACC ? DM.TEST_ACCS[DM.ACC].name : 'Bạn', rating, win, loss }; };

  // Tài khoản: có máy chủ thì máy chủ quyết định, không có thì tính trên bản lưu ở máy này.
  const A = DM.account, acct = () => { const a = DM.save.data.acct; if (DM.HUB && a) a.xu = a.hub; return a; }, team = () => A.team(acct());
  function setAcct(a) { if (A.valid(a)) { DM.save.data.acct = a; DM.save.store(); } }
  async function call(name, body) {
    try {
      let r = await post(name, body);
      if (r.status === 401) { await login(); r = await post(name, body); } // máy chủ vừa khởi động lại: đăng nhập lại rồi gửi đúng lệnh đó
      const d = await r.json();
      if (d.acct) setAcct(d.acct); if (d.egg) egg = d.egg;
      if (d.error) d.error = DM.words(d.error); if (d.note) d.note = DM.words(d.note);
      return d;
    } catch { return { error: 'Mất kết nối máy chủ' }; }
  }
  // Gọi máy chủ kèm mã yêu cầu riêng, để gửi lại không bị xử lý hai lần.
  let seq = 0;
  const rid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 10);
  async function send(name, body) {
    if (!online) await login();
    return online ? call(name, { rid: rid(), ...body }) : { error: 'Cần nối máy chủ để dùng phần này' };
  }
  // body.do: buy (id), star (u), equip (u). Trả về { error } nếu không được.
  async function op(body) {
    if (online === null) await login();
    if (online) return call('acct', { rid: rid(), ...body });
    if (DM.HUB) return { error: LOST };
    try { ({ buy: () => A.buy(acct(), body.id), star: () => A.starUp(acct(), body.u), equip: () => A.equip(acct(), body.u), choose: () => A.choose(acct(), body.id) })[body.do](); DM.save.store(); return {}; } catch (e) { return { error: e.message }; }
  }
  async function market(body) {
    if (online === null) await login();
    return online ? call('market', { rid: rid(), ...body }) : { error: 'Chợ cần nối máy chủ', orders: [] };
  }
  function gainExp(n) {
    const up = A.addExp(acct(), n);
    DM.save.store();
    if (online) call('acct', { do: 'exp', n: Math.round(n), rid: rid() });
    return up;
  }

  let logging = null;
  const login = () => logging || (logging = signIn().finally(() => { logging = null; }));
  // Trong HubPi: xin vé ở trang mẹ (components/game/IslandFrame.tsx) rồi đổi lấy phiên chơi. Không chơi tạm trên máy khi mất mạng.
  async function hubSignIn() {
    try {
      const { ticket } = await window.parent.pihubIsland.request('POST', '/api/island/ticket');
      const r = await post('login', { ticket }), d = await r.json();
      if (!r.ok) throw new Error(d.error);
      token = d.token; mine = d.me; online = true; why = ''; egg = d.egg || egg; setAcct(d.acct);
    } catch (e) { if (!token) online = false; why = (e && e.message) || LOST; }
    return mine;
  }
  async function signIn() {
    if (DM.HUB) return hubSignIn();
    try {
      if (location.protocol === 'file:') throw 0;
      let old = null;
      try { old = localStorage.getItem(KEY); } catch { /* chế độ riêng tư */ }
      const r = await post('login', { token: old, acc: DM.ACC });
      if (!r.ok) throw 0;
      const d = await r.json();
      token = d.token; mine = d.me; online = true; egg = d.egg || egg; setAcct(d.acct);
      try { localStorage.setItem(KEY, token); } catch { /* chế độ riêng tư */ }
    } catch { online = false; mine = localMe(); }
    return mine;
  }

  // onMsg nhận: wait, match, s (trạng thái mỗi 0,1 giây), end, lost. Trả về { act, stop }.
  function fight(onMsg) { return online || DM.HUB ? remote(onMsg) : local(onMsg); }

  function remote(onMsg) {
    const ctl = new AbortController();
    let done = false;
    (async () => {
      try {
        let r = await post('fight', {}, ctl.signal);
        if (r.status === 401) { await login(); r = await post('fight', {}, ctl.signal); }
        if (!r.ok) { done = true; return onMsg({ k: 'lost', text: (await r.json()).error }); }
        const reader = r.body.getReader(), dec = new TextDecoder();
        for (let buf = ''; ;) {
          const { value, done: eof } = await reader.read();
          if (eof) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop();
          for (const l of lines) { const m = JSON.parse(l); if (m.k === 'end') { done = true; mine = m.me; setAcct(m.acct); } if (!ctl.signal.aborted) onMsg(m); }
        }
      } catch { /* xử lý bên dưới */ }
      if (!done && !ctl.signal.aborted) onMsg({ k: 'lost', text: 'Mất kết nối máy chủ' });
    })();
    return { act: (what) => { post('act', { what }).catch(() => {}); }, stop: () => ctl.abort() };
  }

  function local(onMsg) {
    const d = DM.save.data, book = d.pvp;
    let m = null, timer = 0;
    const send = (x) => setTimeout(() => onMsg(x));
    const end = () => {
      const win = m.winner === 0, delta = P.delta(book.rating, m.f[1].rating, win);
      book.rating += delta; book[win ? 'win' : 'loss']++;
      for (const [b, id] of [[book.heroes, m.f[0].hero], [book.pets, m.f[0].pet]]) { const r = b[id] || (b[id] = { win: 0, n: 0 }); r.n++; if (win) r.win++; }
      const exp = P.EXP[win ? 'win' : 'loss'], up = A.addExp(acct(), exp);
      DM.save.store();
      mine = localMe();
      send({ k: 'end', win, delta, exp, up, me: mine });
    };
    send({ k: 'wait' });
    const wait = setTimeout(() => {
      const p = { ...team(), name: localMe().name, rating: book.rating };
      m = P.create(p, P.makeBot(p, book.rating));
      send({ k: 'match', side: 0, f: m.f.map(P.card) });
      let last = performance.now();
      timer = setInterval(() => {
        const now = performance.now();
        for (let left = Math.min(0.25, (now - last) / 1000); left > 0; left -= 0.05) P.step(m, Math.min(0.05, left));
        last = now;
        send({ k: 's', ...P.snap(m, 0), ev: m.ev });
        m.ev = [];
        if (m.mode === 'end') { clearInterval(timer); timer = 0; end(); }
      }, 50);
    }, LOCAL_WAIT * 1000);
    return {
      act: (what) => { if (m) P.act(m, 0, what); },
      stop() {
        clearTimeout(wait);
        if (!timer) return;
        clearInterval(timer); timer = 0; // bỏ giữa trận: máy đánh nốt, kết quả vẫn tính
        m.f[0].gone = true;
        while (m.mode !== 'end') P.step(m, 0.05);
        onMsg = () => {};
        end();
      }
    };
  }

  async function board() {
    if (online === null) await login();
    if (online) { let r = await post('board'); if (r.status === 401) { await login(); r = await post('board'); } if (r.ok) return r.json(); throw new Error('Không tải được'); }
    const b = DM.save.data.pvp, me = localMe(), n = me.win + me.loss;
    const by = (book) => Object.entries(book).map(([item, r]) => ({ me: true, item, name: me.name, ...r })).sort((x, y) => y.win - x.win);
    return { players: n ? [{ me: true, name: me.name, rating: me.rating, win: me.win, n, hero: team().hero, pet: team().pet }] : [], rank: n ? 1 : 0, heroes: by(b.heroes), pets: by(b.pets) };
  }

  const ping = () => { if (online) post('ping').catch(() => {}); };

  // Giá và số Trứng Bí Ẩn còn lại hôm nay, do máy chủ cho biết.
  return { egg: () => egg || { price: A.EGG_PRICE, left: 0, day: 0, next: null }, login, send, ping, acct, team, op, market, gainExp, fight, board, me: () => mine, online: () => online, why: () => why };
})();
