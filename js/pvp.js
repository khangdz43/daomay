// Luật đấu P2P: thuần tính toán, máy chủ (may-chu.js) và trình duyệt dùng chung file này.
// create(a, b) -> step(m, dt) nhiều lần cho tới khi m.mode === 'end'. Việc xảy ra nằm trong m.ev.
(() => {
  const MAX_LEVEL = 100, PET_MAX = 50;
  const EDGE = 1.06; // sát thương khi khắc hệ
  const FAIR = 0.65; // cân sức P2P: bên yếu được bù 65% chênh lệch lực chiến, để kỹ năng bấm vẫn quyết định được
  const BASE = { hp: 2000, atk: 100, def: 30, aspd: 0.8, crit: 5 }; // mức trung bình, chỉ để quy đổi. Chỉ số từng anh hùng nằm ở HERO
  // Vòng khắc: Kim > Mộc > Thổ > Thủy > Hỏa > Kim (mã thẻ cũ: van, moc, nguyet, lam, hoa)
  const BEATS = { van: 'moc', moc: 'nguyet', nguyet: 'lam', lam: 'hoa', hoa: 'van' };

  // Chỉ số gốc ở cấp 1, mỗi hệ một kiểu. aspd: đòn mỗi giây, crit: %.
  const HERO = {
    van: { hp: 1950, atk: 109, def: 28, aspd: 0.88, crit: 15 },
    moc: { hp: 2100, atk: 95, def: 31, aspd: 0.88, crit: 10 },
    lam: { hp: 2000, atk: 101, def: 30, aspd: 0.88, crit: 10 },
    hoa: { hp: 1850, atk: 113, def: 25, aspd: 0.87, crit: 11 },
    nguyet: { hp: 2250, atk: 90, def: 38, aspd: 0.86, crit: 10 }
  };
  // Mỗi cấp anh hùng: máu, sức đánh, thủ tăng GROW %; tốc đánh và chí mạng tăng GROW_SLOW %, đều tính trên chỉ số gốc của chính anh hùng đó.
  const GROW = 1, GROW_SLOW = 0.2;
  // Pet cộng theo %, ở đây là bậc Phổ biến, 1 sao, cấp 1. Nhân thêm theo độ hiếm, sao và cấp.
  const PET = {
    ty: { hp: 6, atk: 4, def: 9, aspd: 5.6, crit: 2.5 },
    suu: { hp: 10, atk: 4, def: 15, aspd: 1.5, crit: 1.2 },
    'meo-may': { hp: 7, atk: 4, def: 10.5, aspd: 4.4, crit: 2.5 },
    mui: { hp: 8, atk: 4, def: 12, aspd: 3.1, crit: 2.2 },
    dau: { hp: 6.5, atk: 5, def: 9, aspd: 4.4, crit: 3.2 },
    hoi: { hp: 10.5, atk: 3, def: 12, aspd: 1.5, crit: 1.2 },
    ngo: { hp: 7, atk: 5, def: 10.5, aspd: 6.9, crit: 2.8 },
    than: { hp: 6.8, atk: 5, def: 10.5, aspd: 5.8, crit: 3.7 },
    tuat: { hp: 8.3, atk: 5, def: 15, aspd: 3.5, crit: 2.8 },
    'cu-den': { hp: 7.5, atk: 5, def: 12, aspd: 4.6, crit: 3.7 },
    dan: { hp: 7.5, atk: 7, def: 12, aspd: 4.4, crit: 5.7 },
    'ti-ran': { hp: 6.5, atk: 6, def: 12, aspd: 6.1, crit: 4.1 },
    'cao-lua': { hp: 7.5, atk: 7, def: 12, aspd: 5.1, crit: 5 },
    'phuong-hoang': { hp: 8.5, atk: 8, def: 12, aspd: 5.6, crit: 4.5 },
    'dai-bang': { hp: 7.5, atk: 8, def: 10.5, aspd: 6.5, crit: 5.2 },
    lan: { hp: 9.5, atk: 6, def: 16.5, aspd: 4.6, crit: 3.8 },
    'rua-ngoc': { hp: 11, atk: 5, def: 19.5, aspd: 3.8, crit: 3 },
    'rong-con': { hp: 8.5, atk: 7, def: 13.5, aspd: 5.8, crit: 5.2 },
    // Pet mới, mua ở Cửa hàng.
    tho: { hp: 7, atk: 4, def: 9, aspd: 6, crit: 3 },
    'gau-truc': { hp: 11, atk: 4, def: 16, aspd: 1.5, crit: 1.5 },
    'huou-sao': { hp: 8, atk: 5, def: 10, aspd: 6.5, crit: 3 },
    'soi-tuyet': { hp: 7.5, atk: 8, def: 11, aspd: 5.5, crit: 5.5 },
    'su-tu': { hp: 9, atk: 9, def: 14, aspd: 4.5, crit: 4.5 },
    'ky-lan': { hp: 9.5, atk: 8, def: 15, aspd: 6, crit: 5 }
  };
  const D = () => (typeof window !== 'undefined' ? window : global).DM;
  const tierK = (id, r) => D().rarity(r || D().byId(D().PETS, id).tier).k;
  // Mỗi sao tăng 25% phần cộng thêm của pet, mỗi cấp pet tăng 0,8%. r: độ hiếm của thẻ. Tốc đánh và chí mạng tăng chậm hơn theo độ hiếm.
  const bonus = (id, star = 1, plv = 1, r = '') => { const b = PET[id], k = (1 + 0.25 * (star - 1)) * (1 + 0.008 * (plv - 1)), q = tierK(id, r), w = Math.sqrt(q), n = (v) => +v.toFixed(1); return { hp: n(b.hp * k * q), atk: n(b.atk * k * q), def: n(b.def * k * q), aspd: n(b.aspd * k * w), crit: n(b.crit * k * w) }; };
  // Chỉ số của riêng anh hùng ở một cấp, chưa tính pet và trang bị.
  function base(id, level = 1) {
    const b = HERO[id], lv = Math.min(MAX_LEVEL, Math.max(1, level)) - 1, g = 1 + GROW / 100 * lv, w = 1 + GROW_SLOW / 100 * lv;
    return { hp: b.hp * g, atk: b.atk * g, def: b.def * g, aspd: b.aspd * w, crit: b.crit * w };
  }
  const ULT = {
    moc: { name: 'Rễ Hồi Xuân', x: 3.3, text: 'Đánh mạnh và hồi 7% máu' },
    lam: { name: 'Sóng Thần', x: 4.1, text: 'Đánh mạnh, địch đánh chậm 4 giây' },
    hoa: { name: 'Hỏa Trảm', x: 3.6, text: 'Đánh mạnh và thiêu đốt 4 giây' },
    nguyet: { name: 'Thạch Sơn', x: 3.7, text: 'Đánh mạnh, giảm nửa sát thương 2,5 giây' },
    van: { name: 'Kim Quang Trảm', x: 3, text: 'Nhát chém luôn chí mạng' }
  };

  // Bốn kỹ năng của mỗi hệ, cộng Tuyệt chiêu là năm. Tháp Mây và Đấu P2P dùng chung bảng này.
  // cd: giây hồi. x: số lần sức đánh. shield, heal: phần trăm máu tối đa. rage: phần trăm thanh Tuyệt chiêu.
  // Còn lại là số giây: hold choáng, slow chậm, weak địch đánh yếu, vul địch dễ tổn thương, haste đánh nhanh, might đánh mạnh. dot: [giây, số lần sức đánh mỗi giây].
  const FX = { slow: 0.65, weak: 0.7, vul: 1.2, haste: 1.4, might: 1.25 };
  const SKILLS = {
    van: [{ name: 'Kiếm Khí', icon: '🗡️', cd: 6, x: 1.5 }, { name: 'Phá Giáp', icon: '🔱', cd: 12, x: 0.8, vul: 3 }, { name: 'Kim Chung', icon: '🔔', cd: 14, shield: 9 }, { name: 'Thần Tốc', icon: '💨', cd: 16, haste: 5 }],
    moc: [{ name: 'Phi Diệp', icon: '🍃', cd: 6, x: 1.2, heal: 1 }, { name: 'Dây Leo Trói', icon: '🌿', cd: 12, x: 0.5, hold: 1.1 }, { name: 'Nhựa Sống', icon: '💚', cd: 14, heal: 7 }, { name: 'Gai Độc', icon: '🌵', cd: 16, dot: [5, 0.35] }],
    lam: [{ name: 'Thủy Tiễn', icon: '💧', cd: 6, x: 1.7 }, { name: 'Băng Phong', icon: '❄️', cd: 12, x: 0.8, slow: 5 }, { name: 'Giáp Nước', icon: '🫧', cd: 14, shield: 10 }, { name: 'Triều Dâng', icon: '🌊', cd: 16, rage: 30 }],
    hoa: [{ name: 'Hỏa Cầu', icon: '🔥', cd: 6, x: 1.2, dot: [2, 0.2] }, { name: 'Khói Mù', icon: '☁️', cd: 12, x: 0.6, weak: 4 }, { name: 'Áo Lửa', icon: '🏮', cd: 14, shield: 6, dot: [2, 0.2] }, { name: 'Cuồng Nhiệt', icon: '😤', cd: 16, might: 5 }],
    nguyet: [{ name: 'Ném Đá', icon: '🪨', cd: 6, x: 1.4 }, { name: 'Chấn Địa', icon: '💥', cd: 12, x: 0.6, hold: 0.8 }, { name: 'Giáp Đá', icon: '⛰️', cd: 14, shield: 7 }, { name: 'Thế Núi', icon: '🗿', cd: 16, might: 4 }]
  };
  const vn = (n) => String(n).replace('.', ',');
  // Lời mô tả sinh từ chính các con số ở trên, nên không bao giờ lệch với luật.
  const skillText = (k) => {
    const p = [k.x && `Gây ${vn(k.x)} lần sức đánh`, k.hold && `làm địch choáng ${vn(k.hold)} giây`, k.slow && `làm địch đánh chậm ${k.slow} giây`, k.weak && `địch đánh yếu đi 30% trong ${k.weak} giây`, k.vul && `địch chịu thêm 20% sát thương ${k.vul} giây`, k.shield && `tạo khiên bằng ${k.shield}% máu`, k.heal && `hồi ${k.heal}% máu`, k.dot && `thêm ${vn(k.dot[1])} lần sức đánh mỗi giây trong ${k.dot[0]} giây`, k.haste && `đánh nhanh hơn 40% trong ${k.haste} giây`, k.might && `mạnh hơn 25% trong ${k.might} giây`, k.rage && `nạp ${k.rage}% Tuyệt chiêu`].filter(Boolean).join(', ');
    return p[0].toUpperCase() + p.slice(1);
  };
  const GCD = 0.6, OPEN = [1, 5, 8, 3], SHIELD_LIFE = 6; // nghỉ giữa hai kỹ năng, thời gian chờ lúc vào trận, khiên tan sau 6 giây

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
  // Pet và trang bị chỉ cộng theo %: máu, sức đánh, thủ, tốc đánh nhân lên từ chỉ số của anh hùng; chí mạng cộng thẳng số %.
  function stats(hero, pet, level = 1, star = 1, mul = 1, x = {}) {
    const b = base(hero, level), none = { hp: 0, atk: 0, def: 0, aspd: 0, crit: 0 }, p = x.tired ? none : bonus(pet, star, x.plv, x.pr), g = { ...none, hpP: 0, atkP: 0, ...x.g }, up = (k, more = 0) => b[k] * (1 + (p[k] + g[k] + more) / 100);
    return { hp: Math.round(up('hp', g.hpP) * mul), atk: +(up('atk', g.atkP) * mul).toFixed(1), def: Math.round(up('def')), aspd: +up('aspd').toFixed(2), crit: Math.round(b.crit + p.crit + g.crit) };
  }
  const power = (s) => Math.round(3 * Math.sqrt(s.hp * (1 + s.def / 100) * s.atk * s.aspd * (1 + (s.crit / 100) * (CRIT_X - 1))));

  function fighter(p) {
    const s = stats(p.hero, p.pet, p.level, p.star, p.mul, p.x);
    return { ...p, s, hp: s.hp, ch: 0, next: 1, guard: 0, guardCd: 0, cast: 0, full: 0, slow: 0, burn: 0, burnT: 0, burnAtk: 0, safe: 0, sk: [...OPEN], gcd: 0, hold: 0, weak: 0, vul: 0, haste: 0, might: 0, sh: 0, shT: 0, auto: false, ai: { seen: false, wait: 0, next: 1 } };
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
    const by = m.f[1 - i], own = src === 'burn' ? 1 : (by.might > 0 ? FX.might : 1) * (by.weak > 0 ? FX.weak : 1);
    let n = raw * own * rage * (edge ? EDGE : 1) * (f.vul > 0 ? FX.vul : 1) * (100 / (100 + f.s.def));
    const blocked = f.guard > 0 && src !== 'burn';
    if (blocked) n *= GUARD_CUT;
    if (f.safe > 0) n *= 0.5;
    n = Math.max(1, Math.round(n));
    const soak = Math.min(f.sh, n);
    f.sh -= soak; f.hp -= n - soak;
    if (src !== 'burn') charge(f, src === 'skill' ? 3 : 5);
    if (blocked && src === 'ult') charge(f, 25);
    m.ev.push({ k: 'hit', to: i, n, src, crit, blocked: blocked || soak >= n, edge });
  }

  function strike(m, i) {
    const f = m.f[i], o = 1 - i, foe = m.f[o], crit = m.rng() * 100 < f.s.crit;
    hurt(m, o, f.s.atk * (0.7 + m.rng() * 0.6) * (crit ? CRIT_X : 1), 'hit', crit);
    charge(f, 7 + m.rng() * 4);
    if (foe.hp < 0) foe.hp = Math.min(foe.hp, 0);
  }

  // Cháy hoặc độc: giữ mức mạnh hơn, thời gian dài hơn.
  function scorch(foe, s, dps) { if (foe.burn <= 0) { foe.burnAtk = 0; foe.burnT = 1; } foe.burnAtk = Math.max(foe.burnAtk, dps); foe.burn = Math.max(foe.burn, s); }
  const mend = (m, i, pct) => { const f = m.f[i], n = Math.round(f.s.hp * pct / 100); f.hp = Math.min(f.s.hp, f.hp + n); m.ev.push({ k: 'heal', to: i, n }); };
  // n: 0 tới 3. Bị choáng hoặc đang gồng Tuyệt chiêu thì không dùng được.
  function skill(m, i, n) {
    const f = m.f[i], foe = m.f[1 - i], k = SKILLS[f.hero][n];
    if (!k || f.sk[n] > 0 || f.gcd > 0 || f.cast > 0 || f.hold > 0) return false;
    f.sk[n] = k.cd; f.gcd = GCD;
    m.ev.push({ k: 'skill', by: i, n });
    if (k.x) { const crit = m.rng() * 100 < f.s.crit; hurt(m, 1 - i, f.s.atk * k.x * (crit ? CRIT_X : 1), 'skill', crit); }
    if (k.shield) { f.sh = Math.max(f.sh, Math.round(f.s.hp * k.shield / 100)); f.shT = SHIELD_LIFE; }
    if (k.heal) mend(m, i, k.heal);
    if (k.dot) scorch(foe, k.dot[0], f.s.atk * k.dot[1]);
    for (const x of ['hold', 'slow', 'weak', 'vul']) if (k[x]) foe[x] = Math.max(foe[x], k[x]);
    for (const x of ['haste', 'might']) if (k[x]) f[x] = Math.max(f[x], k[x]);
    charge(f, 4 + (k.rage || 0));
    return true;
  }

  function release(m, i) {
    const f = m.f[i], o = 1 - i, foe = m.f[o], crit = f.hero === 'van';
    m.ev.push({ k: 'ult', by: i });
    hurt(m, o, f.s.atk * ULT[f.hero].x * (crit ? CRIT_X : 1), 'ult', crit);
    if (f.hero === 'moc') mend(m, i, 7);
    if (f.hero === 'lam') foe.slow = 4;
    if (f.hero === 'hoa') scorch(foe, 4, f.s.atk * 0.5);
    if (f.hero === 'nguyet') f.safe = 2.5;
  }

  // Người chơi bấm nút. Trả về false nếu chưa dùng được.
  function act(m, i, what) {
    const f = m.f[i];
    if (!f || typeof what !== 'string') return false;
    if (what === 'auto:1' || what === 'auto:0') { f.auto = what === 'auto:1'; return true; }
    if (m.mode !== 'fight') return false;
    if (/^s[0-3]$/.test(what)) return skill(m, i, Number(what[1]));
    if (what === 'ult' && f.ch >= 100 && f.cast <= 0 && f.hold <= 0) {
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

  // Máy đánh thay: dùng cho đối thủ máy, người bị rớt mạng và người bật Tự đánh. Nó hay bỏ lỡ Đỡ và bấm trễ, nên người chơi tự bấm giỏi vẫn hơn.
  function think(m, i, dt) {
    const f = m.f[i], foe = m.f[1 - i], ai = f.ai;
    if (f.ch >= 100) { ai.wait += dt; if (ai.wait > 0.5) { ai.wait = 0; act(m, i, 'ult'); } }
    if (foe.cast <= 0) ai.seen = false;
    else if (!ai.seen && foe.cast < 0.5) { ai.seen = true; if (m.rng() < 0.45) act(m, i, 'guard'); }
    if ((ai.next -= dt) > 0) return;
    ai.next = 0.4 + m.rng() * 0.9;
    const kit = SKILLS[f.hero], can = [0, 1, 2, 3].filter((n) => f.sk[n] <= 0 && !((kit[n].shield || (kit[n].heal && !kit[n].x)) && f.hp > f.s.hp * 0.88));
    if (can.length) skill(m, i, can[Math.floor(m.rng() * can.length)]);
  }

  function step(m, dt) {
    if (m.mode === 'end') return;
    m.t += dt;
    if (m.mode === 'intro') { if (m.t < 0) return; m.mode = 'fight'; m.ev.push({ k: 'go' }); }
    const first = m.rng() < 0.5 ? 0 : 1;
    for (const i of [first, 1 - first]) {
      const f = m.f[i];
      if (f.bot || f.gone || f.auto) think(m, i, dt);
      const stunned = f.hold > 0;
      for (const k of ['guard', 'guardCd', 'slow', 'safe', 'gcd', 'hold', 'weak', 'vul', 'haste', 'might', 'shT']) f[k] = Math.max(0, f[k] - dt);
      f.sk = f.sk.map((x) => Math.max(0, x - dt));
      if (!f.shT) f.sh = 0;
      if (f.burn > 0) { f.burn -= dt; f.burnT -= dt; if (f.burnT <= 0) { f.burnT += 1; hurt(m, i, f.burnAtk, 'burn'); } }
      if (stunned) continue; // choáng: ngừng đánh, chiêu đang gồng cũng đứng lại
      if (f.cast > 0) { f.cast -= dt; if (f.cast <= 0) release(m, i); continue; }
      if (f.ch >= 100 && (f.full += dt) > 5) act(m, i, 'ult'); // quên bấm thì tự tung
      f.next -= dt * f.s.aspd * (f.slow > 0 ? FX.slow : 1) * (f.haste > 0 ? FX.haste : 1);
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

  // side: chỗ ngồi của người nhận. Thời gian hồi kỹ năng và việc bật Tự đánh của đối thủ thì không gửi.
  const snap = (m, side) => ({ t: +m.t.toFixed(2), f: m.f.map((f, i) => ({ hp: f.hp, ch: Math.round(f.ch), g: f.guard > 0 ? 1 : 0, cd: +f.guardCd.toFixed(1), c: f.cast > 0 ? 1 : 0, sl: f.slow > 0 ? 1 : 0, bu: f.burn > 0 ? 1 : 0, sf: f.safe > 0 ? 1 : 0, sh: Math.round(f.sh), st: f.hold > 0 ? 1 : 0, wk: f.weak > 0 ? 1 : 0, vu: f.vul > 0 ? 1 : 0, hs: f.haste > 0 ? 1 : 0, mi: f.might > 0 ? 1 : 0, ...(i === side ? { sk: f.sk.map((x) => +x.toFixed(1)), au: f.auto ? 1 : 0 } : {}) })) });
  // Phần thông tin đối thủ được phép thấy.
  const card = (f) => ({ name: f.name, hero: f.hero, pet: f.pet, level: f.level, star: f.star, pr: (f.x && f.x.pr) || '', look: f.look || {}, rating: f.rating, hp: f.s.hp, power: power(f.s), bot: !!f.bot });

  const api = { MAX_LEVEL, PET_MAX, EDGE, BEATS, BASE, HERO, PET, GROW, GROW_SLOW, CRIT_X, base, bonus, tierK, ULT, SKILLS, FX, GCD, OPEN, skillText, TIERS, EXP, START, GUARD_CD, RAGE_AT, tier, nextTier, delta, stats, power, create, step, act, makeBot, snap, card };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.pvp = api;
})();
