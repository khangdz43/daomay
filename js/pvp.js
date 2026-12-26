// Luật đấu P2P: thuần tính toán, máy chủ (may-chu.js) và trình duyệt dùng chung file này.
// create(a, b) -> step(m, dt) nhiều lần cho tới khi m.mode === 'end'. Việc xảy ra nằm trong m.ev.
(() => {
  const MAX_LEVEL = 100, PET_MAX = 50;
  const EDGE = 1.06; // sát thương khi khắc hệ
  const FAIR = 0.65; // cân sức P2P: bên yếu được bù 65% chênh lệch lực chiến, để kỹ năng bấm vẫn quyết định được
  const BASE = { hp: 2000, atk: 100, def: 30, aspd: 0.8, crit: 5 }; // mọi anh hùng cùng máu, thủ và sức đánh gốc
  // Vòng khắc: Kim > Mộc > Thổ > Thủy > Hỏa > Kim (mã thẻ cũ: van, moc, nguyet, lam, hoa)
  const BEATS = { van: 'moc', moc: 'nguyet', nguyet: 'lam', lam: 'hoa', hoa: 'van' };

  // Phần cộng thêm vào chỉ số gốc. aspd: đòn mỗi giây, crit: %.
  const HERO = {
    van: { hp: 0, def: 0, aspd: 0.07, crit: 9 },
    moc: { hp: 0, def: 0, aspd: 0.08, crit: 5 },
    lam: { hp: 0, def: 0, aspd: 0.08, crit: 5 },
    hoa: { hp: 0, def: 0, aspd: 0.07, crit: 6 },
    nguyet: { hp: 0, def: 0, aspd: 0.06, crit: 5 }
  };
  // Phần cộng của pet ở bậc Phổ biến, 1 sao, cấp 1. Nhân thêm theo độ hiếm, sao và cấp.
  const PET = {
    ty: { hp: 120, atk: 4, def: 6, aspd: 0.045, crit: 2.5 },
    suu: { hp: 200, atk: 4, def: 10, aspd: 0.012, crit: 1.2 },
    'meo-may': { hp: 140, atk: 4, def: 7, aspd: 0.035, crit: 2.5 },
    mui: { hp: 160, atk: 4, def: 8, aspd: 0.025, crit: 2.2 },
    dau: { hp: 130, atk: 5, def: 6, aspd: 0.035, crit: 3.2 },
    hoi: { hp: 210, atk: 3, def: 8, aspd: 0.012, crit: 1.2 },
    ngo: { hp: 140, atk: 5, def: 7, aspd: 0.055, crit: 2.8 },
    than: { hp: 135, atk: 5, def: 7, aspd: 0.046, crit: 3.7 },
    tuat: { hp: 165, atk: 5, def: 10, aspd: 0.028, crit: 2.8 },
    'cu-den': { hp: 150, atk: 5, def: 8, aspd: 0.037, crit: 3.7 },
    dan: { hp: 150, atk: 7, def: 8, aspd: 0.035, crit: 5.7 },
    'ti-ran': { hp: 130, atk: 6, def: 8, aspd: 0.049, crit: 4.1 },
    'cao-lua': { hp: 150, atk: 7, def: 8, aspd: 0.041, crit: 5 },
    'phuong-hoang': { hp: 170, atk: 8, def: 8, aspd: 0.045, crit: 4.5 },
    'dai-bang': { hp: 150, atk: 8, def: 7, aspd: 0.052, crit: 5.2 },
    lan: { hp: 190, atk: 6, def: 11, aspd: 0.037, crit: 3.8 },
    'rua-ngoc': { hp: 220, atk: 5, def: 13, aspd: 0.03, crit: 3 },
    'rong-con': { hp: 170, atk: 7, def: 9, aspd: 0.046, crit: 5.2 }
  };
  const D = () => (typeof window !== 'undefined' ? window : global).DM;
  const tierK = (id, r) => D().rarity(r || D().byId(D().PETS, id).tier).k;
  // Mỗi sao tăng 25% phần cộng thêm của pet, mỗi cấp pet tăng 0,8%. r: độ hiếm của thẻ. Tốc đánh và chí mạng tăng chậm hơn theo độ hiếm.
  const bonus = (id, star = 1, plv = 1, r = '') => { const h = HERO[id], b = h || PET[id], k = h ? 1 : (1 + 0.25 * (star - 1)) * (1 + 0.008 * (plv - 1)), q = h ? 1 : tierK(id, r), w = Math.sqrt(q); return { hp: Math.round(b.hp * k * q), atk: +((b.atk || 0) * k * q).toFixed(1), def: Math.round(b.def * k * q), aspd: +(b.aspd * k * w).toFixed(3), crit: Math.round(b.crit * k * w) }; };
  const ULT = {
    moc: { name: 'Rễ Hồi Xuân', x: 3.3, text: 'Đánh mạnh và hồi 7% máu' },
    lam: { name: 'Sóng Thần', x: 4.1, text: 'Đánh mạnh, địch đánh chậm 4 giây' },
    hoa: { name: 'Hỏa Trảm', x: 3.6, text: 'Đánh mạnh và thiêu đốt 4 giây' },
    nguyet: { name: 'Thạch Sơn', x: 3.7, text: 'Đánh mạnh, giảm nửa sát thương 2,5 giây' },
    van: { name: 'Kim Quang Trảm', x: 3, text: 'Nhát chém luôn chí mạng' }
  };

  const CRIT_X = 1.8, GUARD = 0.9, GUARD_CD = 5, GUARD_CUT = 0.25, CAST = 0.8, INTRO = 2.4, RAGE_AT = 35, TIME_UP = 70;

  const TIERS = [
    { name: 'Đồng', icon: '🥉', at: 0 }, { name: 'Bạc', icon: '🥈', at: 1100 }, { name: 'Vàng', icon: '🥇', at: 1300 },
    { name: 'Bạch Kim', icon: '💠', at: 1500 }, { name: 'Kim Cương', icon: '💎', at: 1750 }, { name: 'Cao Thủ', icon: '👑', at: 2100 }
  ];
  const EXP = { win: 60, loss: 20 };
  const START = 1000, FLOOR = 800;
  const tier = (r) => TIERS.filter((x) => r >= x.at).pop();
  const nextTier = (r) => TIERS.find((x) => r < x.at) || null;

  // Điểm kiểu Elo: thắng người mạnh hơn được nhiều hơn.
  function delta(mine, theirs, win) {
    const expect = 1 / (1 + Math.pow(10, (theirs - mine) / 400));
    return win ? Math.max(8, Math.round(40 * (1 - expect))) : Math.max(FLOOR - mine, -Math.max(6, Math.round(32 * expect)));
  }

  // Chỉ số ra trận, dùng cho cả Đấu P2P và Tháp Mây.
  // x: { plv: cấp pet, pr: độ hiếm pet, tired: pet đói nên không giúp, g: tổng trang bị }
  function stats(hero, pet, level = 1, star = 1, mul = 1, x = {}) {
    const lv = Math.min(MAX_LEVEL, Math.max(1, level)) - 1, h = bonus(hero), p = x.tired ? { hp: 0, atk: 0, def: 0, aspd: 0, crit: 0 } : bonus(pet, star, x.plv, x.pr), grow = 1 + 0.008 * lv;
    const g = { hp: 0, atk: 0, def: 0, aspd: 0, crit: 0, hpP: 0, atkP: 0, ...x.g };
    return {
      hp: Math.round((BASE.hp * grow + p.hp + g.hp) * (1 + g.hpP / 100) * mul), atk: +((BASE.atk * grow + p.atk + g.atk) * (1 + g.atkP / 100) * mul).toFixed(1), def: Math.round(BASE.def + 0.2 * lv + p.def + g.def),
      aspd: +(BASE.aspd + h.aspd + p.aspd + g.aspd).toFixed(2), crit: Math.round(BASE.crit + h.crit + p.crit + g.crit)
    };
  }
  const power = (s) => Math.round(3 * Math.sqrt(s.hp * (1 + s.def / 100) * s.atk * s.aspd * (1 + (s.crit / 100) * (CRIT_X - 1))));

  function fighter(p) {
    const s = stats(p.hero, p.pet, p.level, p.star, p.mul, p.x);
    return { ...p, s, hp: s.hp, ch: 0, next: 1, guard: 0, guardCd: 0, cast: 0, full: 0, slow: 0, burn: 0, burnT: 0, burnAtk: 0, safe: 0, ai: { seen: false, wait: 0 } };
  }
  const create = (a, b, rng = Math.random) => {
    const pw = [a, b].map((p) => power(stats(p.hero, p.pet, p.level, p.star, p.mul, p.x))), help = (i) => Math.max(1, Math.pow(pw[1 - i] / pw[i], FAIR));
    return build({ ...a, mul: (a.mul || 1) * help(0) }, { ...b, mul: (b.mul || 1) * help(1) }, rng);
  };
  const build = (a, b, rng) => ({ f: [fighter(a), fighter(b)], rng, t: -INTRO, mode: 'intro', winner: -1, ev: [] });

  const charge = (f, n) => { if (f.cast <= 0) f.ch = Math.min(100, f.ch + n); };

  function hurt(m, i, raw, src, crit = false) {
    const f = m.f[i], rage = m.t > RAGE_AT ? 1 + (m.t - RAGE_AT) * 0.06 : 1;
    const edge = BEATS[m.f[1 - i].hero] === f.hero;
    let n = raw * rage * (edge ? EDGE : 1) * (100 / (100 + f.s.def));
    const blocked = f.guard > 0 && src !== 'burn';
    if (blocked) n *= GUARD_CUT;
    if (f.safe > 0) n *= 0.5;
    n = Math.max(1, Math.round(n));
    f.hp -= n;
    if (src !== 'burn') charge(f, 5);
    if (blocked && src === 'ult') charge(f, 25);
    m.ev.push({ k: 'hit', to: i, n, src, crit, blocked, edge });
  }

  function strike(m, i) {
    const f = m.f[i], o = 1 - i, foe = m.f[o], crit = m.rng() * 100 < f.s.crit;
    hurt(m, o, f.s.atk * (0.7 + m.rng() * 0.6) * (crit ? CRIT_X : 1), 'hit', crit);
    charge(f, 7 + m.rng() * 4);
    if (foe.hp < 0) foe.hp = Math.min(foe.hp, 0);
  }

  function release(m, i) {
    const f = m.f[i], o = 1 - i, foe = m.f[o], crit = f.hero === 'van';
    m.ev.push({ k: 'ult', by: i });
    hurt(m, o, f.s.atk * ULT[f.hero].x * (crit ? CRIT_X : 1), 'ult', crit);
    if (f.hero === 'moc') { const n = Math.round(f.s.hp * 0.07); f.hp = Math.min(f.s.hp, f.hp + n); m.ev.push({ k: 'heal', to: i, n }); }
    if (f.hero === 'lam') foe.slow = 4;
    if (f.hero === 'hoa') { foe.burn = 4; foe.burnT = 1; foe.burnAtk = f.s.atk * 0.5; }
    if (f.hero === 'nguyet') f.safe = 2.5;
  }

  // Người chơi bấm nút. Trả về false nếu chưa dùng được.
  function act(m, i, what) {
    const f = m.f[i];
    if (m.mode !== 'fight' || !f) return false;
    if (what === 'ult' && f.ch >= 100 && f.cast <= 0) {
      f.ch = 0; f.full = 0; f.cast = CAST;
      m.ev.push({ k: 'cast', by: i, name: ULT[f.hero].name });
      return true;
    }
    if (what === 'guard' && f.guardCd <= 0 && f.cast <= 0) {
      f.guard = GUARD; f.guardCd = GUARD_CD;
      m.ev.push({ k: 'guard', by: i });
      return true;
    }
    return false;
  }

  // Máy đánh thay: dùng cho đối thủ máy và người bị rớt mạng.
  function think(m, i, dt) {
    const f = m.f[i], foe = m.f[1 - i], ai = f.ai;
    if (f.ch >= 100) { ai.wait += dt; if (ai.wait > 0.5) { ai.wait = 0; act(m, i, 'ult'); } }
    if (foe.cast <= 0) ai.seen = false;
    else if (!ai.seen && foe.cast < 0.5) { ai.seen = true; if (m.rng() < 0.45) act(m, i, 'guard'); }
  }

  function step(m, dt) {
    if (m.mode === 'end') return;
    m.t += dt;
    if (m.mode === 'intro') { if (m.t < 0) return; m.mode = 'fight'; m.ev.push({ k: 'go' }); }
    const first = m.rng() < 0.5 ? 0 : 1;
    for (const i of [first, 1 - first]) {
      const f = m.f[i];
      if (f.bot || f.gone) think(m, i, dt);
      for (const k of ['guard', 'guardCd', 'slow', 'safe']) f[k] = Math.max(0, f[k] - dt);
      if (f.burn > 0) { f.burn -= dt; f.burnT -= dt; if (f.burnT <= 0) { f.burnT += 1; hurt(m, i, f.burnAtk, 'burn'); } }
      if (f.cast > 0) { f.cast -= dt; if (f.cast <= 0) release(m, i); continue; }
      if (f.ch >= 100 && (f.full += dt) > 5) act(m, i, 'ult'); // quên bấm thì tự tung
      f.next -= dt * f.s.aspd * (f.slow > 0 ? 0.6 : 1);
      if (f.next <= 0) { f.next += 0.75 + m.rng() * 0.5; m.ev.push({ k: 'swing', by: i }); strike(m, i); }
    }
    const [a, b] = m.f, ra = a.hp / a.s.hp, rb = b.hp / b.s.hp;
    if (a.hp > 0 && b.hp > 0 && m.t < TIME_UP) return;
    m.mode = 'end';
    m.winner = ra === rb ? first : ra > rb ? 0 : 1;
    a.hp = Math.max(0, a.hp); b.hp = Math.max(0, b.hp);
  }

  const NAMES = ['Minh Tuấn 92', 'Bé Heo Mập', 'LinhChi', 'Sói Cô Đơn', 'Gió Đầu Mùa', 'NamPro', 'Trà Sữa Full Topping', 'Hải Đăng', 'Mèo Lười', 'KhoaKhoa', 'Bảo Bảo', 'Cún Con', 'Thảo Nguyên', 'QuangHuy07', 'Cà Phê Muối', 'Nắng Hạ', 'Tí Nị', 'ĐạtVip', 'Ớt Hiểm', 'Mưa Tháng Sáu', 'Bún Đậu', 'Hoàng Tử Ếch', 'Phong Vân', 'NgọcAnh', 'Chú Bộ Đội', 'Kẹo Dừa', 'LongCáVàng', 'Sao Băng', 'Yến Nhi', 'Gà Rán', 'Trùm Xóm', 'Tùng Tùng', 'Mây Trắng', 'Anh Ba Khía', 'Vịt Quay', 'Hạ Vy', 'Đậu Đỏ', 'Cú Mèo', 'BinBin', 'Tôm Càng'];
  const BOT_EDGE = 1.03; // máy mạnh hơn người chơi 3% lực chiến

  // Đối thủ máy khi không ghép được người. `bot: true` luôn được giữ trong dữ liệu.
  function makeBot(me, rating, rng = Math.random, avoid = '') {
    const near = (table, id) => { const ids = Object.keys(table), at = ids.indexOf(id) + Math.floor(rng() * 3) - 1; return ids[Math.max(0, Math.min(ids.length - 1, at))]; };
    const names = NAMES.filter((n) => n !== avoid), hero = near(HERO, me.hero), pet = near(PET, me.pet), level = Math.min(MAX_LEVEL, me.level + Math.floor(rng() * 2)), star = me.star, plv = (me.x && me.x.plv) || 1, pr = D().byId(D().PETS, pet).kind === 'giap' && D().byId(D().PETS, me.pet).kind === 'giap' ? (me.x && me.x.pr) || '' : '';
    const mul = (power(stats(me.hero, me.pet, me.level, me.star, 1, me.x)) * BOT_EDGE) / power(stats(hero, pet, level, star, 1, { plv, pr }));
    return { name: 'Máy ' + names[Math.floor(rng() * names.length)], hero, pet, level, star, mul, look: me.look || {}, x: { plv, pr }, bot: true, rating: rating + 5 + Math.floor(rng() * 30) };
  }

  const snap = (m) => ({ t: +m.t.toFixed(2), f: m.f.map((f) => ({ hp: f.hp, ch: Math.round(f.ch), g: f.guard > 0 ? 1 : 0, cd: +f.guardCd.toFixed(1), c: f.cast > 0 ? 1 : 0, sl: f.slow > 0 ? 1 : 0, bu: f.burn > 0 ? 1 : 0, sf: f.safe > 0 ? 1 : 0 })) });
  // Phần thông tin đối thủ được phép thấy.
  const card = (f) => ({ name: f.name, hero: f.hero, pet: f.pet, level: f.level, star: f.star, pr: (f.x && f.x.pr) || '', look: f.look || {}, rating: f.rating, hp: f.s.hp, power: power(f.s), bot: !!f.bot });

  const api = { MAX_LEVEL, PET_MAX, EDGE, BEATS, BASE, HERO, PET, CRIT_X, bonus, tierK, ULT, TIERS, EXP, START, GUARD_CD, RAGE_AT, tier, nextTier, delta, stats, power, create, step, act, makeBot, snap, card };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.pvp = api;
})();
