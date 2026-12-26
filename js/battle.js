// Luật chơi Tháp Mây: thuần tính toán, không đụng DOM, nên chạy thử được bằng Node.
// Mỗi khung hình gọi step(b, dt); mọi việc xảy ra được đẩy vào b.ev để cảnh vẽ và âm thanh xử lý.
(() => {
  // Máu, thủ, tốc đánh, chí mạng lấy từ pvp.js, nên Tháp Mây và Đấu P2P mạnh yếu như nhau.
  const P = typeof module !== 'undefined' ? require('./pvp.js') : window.DM.pvp, T = typeof module !== 'undefined' ? require('./thap-tang.js') : window.DM.tang;
  const HP = 20.4, HIT = 9.33; // đổi thang máu và sát thương của địch theo máu gốc 2.000, sức đánh 100
  // Quái từng tầng nằm ở thap-tang.js. Trùm ở mỗi tầng thứ 5, càng lên càng khỏe.
  // Sức quái theo tầng n (đếm từ 0): muốn tháp dễ hay khó hơn thì sửa hai dòng này.
  const foeHp = (n) => 115 + 13 * n + 0.42 * n * n, foeHit = (n) => 6.8 + 0.2 * n + 0.0022 * n * n;
  const PERFECT = 0.19, GUARD = 0.48, DODGE = 0.42, WHIFF_LOCK = 0.35;

  // Các anh hùng khác nhau về lối chơi, không phải về sức mạnh theo giá bán.
  const KITS = {
    moc: { ult: 'Rễ Hồi Xuân', ultX: 5.8, ultText: 'Gây 5,8 lần sức đánh, hồi 200 máu', trait: 'Đỡ hoặc né Hoàn hảo hồi 20 máu', color: '#8BE07A' },
    lam: { ult: 'Sóng Thần', ultX: 6.8, ultText: 'Gây 6,8 lần sức đánh, địch ra đòn chậm 6 giây', trait: 'Khoảng Hoàn hảo rộng hơn', color: '#6CC8FF' },
    hoa: { ult: 'Hỏa Trảm', ultX: 7.6, ultText: 'Gây 7,6 lần sức đánh và thiêu đốt', trait: 'Hoàn hảo làm địch bốc cháy', color: '#FF8A3D' },
    nguyet: { ult: 'Thạch Sơn', ultX: 6.8, ultText: 'Gây 6,8 lần sức đánh, miễn thương 3 giây', trait: 'Đỡ thành công nạp chiêu gấp đôi', color: '#E0AE62' },
    van: { ult: 'Kim Quang Trảm', ultX: 7.2, ultText: '8 nhát chém tổng 7,2 lần sức đánh, có thể chí mạng', trait: 'Phản đòn mạnh hơn 30%', color: '#FFE9A8' }
  };
  const PETKITS = {
    ...Object.fromEntries([['heal', 57, 'Mỗi lần đánh hồi 20 máu', ['meo-may', 'mui', 'hoi', 'lan', 'huou-sao']], ['wide', 65, 'Khoảng đỡ và né rộng hơn', ['cu-den', 'ty', 'than', 'dai-bang', 'tho']], ['burn', 80, 'Đòn đánh mạnh, thiêu nhẹ', ['cao-lua', 'dau', 'ti-ran', 'phuong-hoang']], ['wall', 57, 'Cứ 3 lần đánh tạo 80 khiên', ['rua-ngoc', 'suu', 'tuat', 'gau-truc']], ['hard', 90, 'Đòn đánh mạnh nhất', ['rong-con', 'dan', 'ngo', 'soi-tuyet', 'su-tu', 'ky-lan']]]
      .flatMap(([fx, dmg, text, ids]) => ids.map((id) => [id, { fx, dmg, text }])))
  };

  const BOONS = [
    { id: 'fire', name: 'Lửa Cháy', icon: '🔥', color: '#FF7A45', text: (l) => `Địch cháy ${28 * l} máu mỗi giây` },
    { id: 'wind', name: 'Gió Nhanh', icon: '🌀', color: '#7FE6C8', text: (l) => `Đánh nhanh hơn ${18 * l}%` },
    { id: 'shield', name: 'Khiên Mây', icon: '🛡️', color: '#8FC4FF', text: (l) => `Đầu mỗi tầng nhận ${290 * l} khiên` },
    { id: 'crit', name: 'Mắt Ưng', icon: '🎯', color: '#FFD25E', text: (l) => `Thêm ${12 * l}% chí mạng` },
    { id: 'pet', name: 'Pet Nổi Giận', icon: '🐾', color: '#FFA0D0', text: (l) => `Pet đánh mạnh hơn ${70 * l}%` },
    { id: 'drain', name: 'Hút Sinh Khí', icon: '💜', color: '#C58CFF', text: (l) => `Mỗi đòn đánh hồi ${10 * l} máu` },
    { id: 'thorn', name: 'Gương Phản', icon: '💠', color: '#B7F0FF', text: (l) => `Phản đòn mạnh hơn ${70 * l}%` },
    { id: 'eye', name: 'Mắt Thần', icon: '👁️', color: '#A6FFB0', text: (l) => `Khoảng Hoàn hảo dài thêm ${30 * l} ms` },
    { id: 'rage', name: 'Nộ Khí', icon: '⚡', color: '#FFE26B', text: (l) => `Nạp tuyệt chiêu nhanh hơn ${25 * l}%` },
    { id: 'hammer', name: 'Búa Tạ', icon: '🔨', color: '#E0B089', text: (l) => `Phá thế nhanh hơn ${30 * l}%` },
    { id: 'beat', name: 'Nhịp Điệu', icon: '🎵', color: '#FF9BE8', text: (l) => `Mỗi combo cộng thêm ${2 * l}% sát thương` },
    { id: 'ultp', name: 'Đại Chiêu', icon: '🌟', color: '#FFC24A', text: (l) => `Tuyệt chiêu mạnh hơn ${35 * l}%` },
    { id: 'glass', name: 'Liều Lĩnh', icon: '💀', color: '#FF6B7D', text: (l) => `Mọi sát thương +${30 * l}%, máu tối đa −${300 * l}` },
    { id: 'heal', name: 'Suối Mây', icon: '💧', color: '#9BF0A8', text: () => 'Hồi ngay 700 máu' }
  ];
  const MAX_BOON = 3;
  const FUSIONS = [
    { id: 'bao-lua', a: 'fire', b: 'wind', name: 'Bão Lửa', text: 'Sát thương cháy gấp đôi' },
    { id: 'phan-sat', a: 'crit', b: 'thorn', name: 'Phản Sát', text: 'Phản đòn luôn chí mạng' },
    { id: 'huyet-khien', a: 'shield', b: 'drain', name: 'Huyết Khiên', text: 'Máu hồi dư thành khiên' },
    { id: 'pha-the', a: 'hammer', b: 'eye', name: 'Phá Thế', text: 'Địch choáng thêm 1,5 giây' },
    { id: 'linh-hoa', a: 'pet', b: 'ultp', name: 'Linh Thú Hợp Thể', text: 'Pet đánh 6 lần khi tung tuyệt chiêu' },
    { id: 'vo-song', a: 'beat', b: 'rage', name: 'Vô Song', text: 'Trúng đòn chỉ mất nửa combo' }
  ];

  // g: đỡ được, d: phải né. Số là thời gian ra đòn (giây).
  const S = (text) => text.split(' ').map((x) => ({ kind: x[0], wind: Number(x.slice(1)) }));
  const PATTERNS = {
    nam: [S('g1'), S('d1'), S('g.95 g.6'), S('g.9 d.75')],
    da: [S('g1.2'), S('d1.1 g.75'), S('g.9 g.7 d.75'), S('d1')],
    ca: [S('g.85 g.55 g.55'), S('d.9 d.65'), S('g.8 d.65 g.6'), S('d.85 g.55 g.55 d.65')],
    doi: [S('g.85 g.6'), S('d.9'), S('d.85 d.6'), S('g.8 g.55 d.65')],
    cua: [S('g1 g.6'), S('d1.05'), S('g.95 g.55 g.55'), S('d.95 g.7')],
    ma: [S('d1'), S('g1.1'), S('d.9 g.7'), S('d.85 d.6 d.6')],
    cay: [S('d1.15'), S('g1.05 g.7'), S('d1 g.7'), S('g.95 d.7 g.65')],
    xuong: [S('g.95'), S('g.9 d.7'), S('d.95'), S('g.85 g.55 d.65')],
    nhen: [S('g.9 g.55'), S('d.95'), S('g.85 g.55 g.55 g.55'), S('d.9 g.6')],
    nhot: [S('d1.1'), S('g1.05'), S('d.95 d.7'), S('g1 d.7')],
    ho: [S('g1.05'), S('g.95 g.65'), S('d1 g.7'), S('g.9 d.65 g.6')],
    dieu: [S('d.85'), S('g.85 g.55'), S('d.8 g.6'), S('d.8 d.55 g.6')],
    rong: [S('d.95 g.65'), S('g.9 g.6'), S('d.9 d.65 g.6'), S('g.85 g.55 d.65 d.6')]
  };
  const has = (b, id) => b.boons[id] || 0;
  const fused = (b, id) => { const f = FUSIONS.find((x) => x.id === id); return !!(has(b, f.a) && has(b, f.b)); };
  const emit = (b, k, data) => b.ev.push({ k, ...data });

  function create({ hero = 'hoa', pet = 'cao-lua', level = 1, star = 1, from = 0, skills = 4, look = {}, x = {}, rng = Math.random } = {}) {
    const kit = KITS[hero], s = P.stats(hero, pet, level, star, 1, x), maxHp = s.hp;
    const b = {
      hero, pet, star, look, pk: P.tierK(pet, x.pr), tired: !!x.tired, kit, s, from, rng, baseHp: maxHp, maxHp, hp: maxHp, shield: 0,
      atk: s.atk,
      floor: from, elite: false, mode: 'fight', boons: {}, ev: [], t: 0,
      combo: 0, bestCombo: 0, charge: 0, perfects: 0, bonus: 0,
      autoT: 0.6, petT: 1.6, petN: 0, lock: 0, safe: 0, slow: 0, foe: null,
      open: skills, sk: P.OPEN.map((x) => x / 2), gcd: 0, weak: 0, vul: 0, haste: 0, might: 0, dot: { t: 0, dps: 0 }, venom: { t: 0, dps: 0 }, ai: { atk: null, at: -1, next: 0.5, tap: 0 }
    };
    // Vào thẳng tầng cao thì mang theo phước lành ngẫu nhiên, cứ 2 tầng bỏ qua được 1 cấp, tối đa 14 cấp.
    for (let n = Math.min(14, Math.floor(from / 2)); n > 0; n--) { const open = BOONS.filter((q) => q.id !== 'heal' && q.id !== 'glass' && has(b, q.id) < MAX_BOON), q = open[Math.floor(rng() * open.length)]; b.boons[q.id] = has(b, q.id) + 1; }
    enterFloor(b);
    return b;
  }

  function enterFloor(b, elite = false) {
    const f = T.foeAt(b.floor), n = b.floor;
    const hp = Math.round(HIT * 0.86 * foeHp(n) * (f.boss ? 1.5 : 1) * (elite ? 1.4 : 1) * tough(n));
    b.elite = elite;
    b.mode = 'fight';
    b.shield = 290 * has(b, 'shield');
    b.lock = b.safe = b.slow = b.weak = b.vul = b.haste = b.might = b.dot.t = b.venom.t = 0;
    b.foe = {
      ...f, hp, maxHp: hp, dmg: HP * 1.18 * foeHit(n) * (elite ? 1.25 : 1) * (f.trait === 'nhanh' ? 0.85 : f.trait === 'nang' ? 1.3 : 1),
      sh: f.trait === 'khien' ? Math.round(hp * 0.15) : 0, shMax: Math.round(hp * 0.15),
      breakMax: f.boss ? 150 : 100, brk: 0, stun: 0, burn: 0, burnT: 0, phase: 1,
      seq: [], atk: null, rest: 1.5, last: -1
    };
    emit(b, 'enter', { elite });
  }

  // Có 4 kỹ năng thì người chơi mạnh hơn hẳn, nên máu địch tăng theo cho trận đấu dài như trước.
  const tough = (n) => 1 + Math.min(0.3, 0.03 * n);
  const speed = (b) => Math.max(0.72, 1.04 - 0.014 * b.floor) * (b.foe.phase === 2 ? 0.88 : 1) * (b.slow > 0 ? 1.45 : 1) * (b.foe.trait === 'nhanh' ? 0.88 : 1);
  const perfectWindow = (b) => PERFECT + 0.03 * has(b, 'eye') + (b.hero === 'lam' ? 0.04 : 0);
  const windowOf = (b, kind) => Math.max(perfectWindow(b), (kind === 'g' ? GUARD : DODGE) + (PETKITS[b.pet].fx === 'wide' && !b.tired ? 0.08 : 0));
  const comboBonus = (b) => 1 + Math.min(b.combo, 25) * (0.03 + 0.02 * has(b, 'beat'));

  function heal(b, n) {
    const over = b.hp + n - b.maxHp;
    b.hp = Math.min(b.maxHp, b.hp + n);
    if (over > 0 && fused(b, 'huyet-khien')) b.shield = Math.min(800, b.shield + over);
    if (n >= 60) emit(b, 'heal', { n: Math.round(n) });
  }

  function hitFoe(b, base, src, forceCrit = false) {
    if (b.mode !== 'fight') return;
    const chance = b.s.crit / 100 + 0.12 * has(b, 'crit');
    const crit = src !== 'burn' && (forceCrit || b.rng() < chance);
    const raw = base * (1 + 0.3 * has(b, 'glass')) * (src === 'burn' ? 1 : comboBonus(b)) * (crit ? P.CRIT_X : 1) * (P.BEATS[b.hero] === b.foe.el ? P.EDGE : 1);
    const thick = b.foe.trait === 'giap' && (src === 'auto' || src === 'pet') ? 0.75 : 1;
    const n = Math.max(1, Math.round(raw * thick * (b.vul > 0 ? P.FX.vul : 1) * (b.might > 0 && src !== 'burn' ? P.FX.might : 1))), soak = Math.min(b.foe.sh, n);
    b.foe.sh -= soak;
    b.foe.hp = Math.max(0, b.foe.hp - (n - soak));
    emit(b, 'hit', { n, crit, src });
    if (b.foe.hp <= 0) return win(b);
    if (b.foe.phase === 1 && b.foe.hp < b.foe.maxHp * (b.foe.boss ? 0.5 : b.foe.trait === 'dien' ? 0.35 : 0)) {
      Object.assign(b.foe, { phase: 2, atk: null, seq: [], rest: 1.6 });
      emit(b, 'phase');
    }
  }

  function win(b) {
    const gain = b.foe.boss ? 50 : b.elite ? 30 : 10; // EXP thưởng thêm
    b.bonus += gain;
    emit(b, 'win', { exp: gain, boss: !!b.foe.boss });
    b.mode = 'pick';
  }

  const addCharge = (b, n) => {
    const was = b.charge;
    b.charge = Math.min(100, b.charge + n * (1 + 0.25 * has(b, 'rage')));
    if (was < 100 && b.charge >= 100) emit(b, 'ready');
  };

  function addBreak(b, n) {
    const f = b.foe;
    if (f.stun > 0 || b.mode !== 'fight') return;
    f.brk += n * (1 + 0.3 * has(b, 'hammer'));
    if (f.brk < f.breakMax) return;
    f.brk = 0;
    f.stun = 2.8 + (fused(b, 'pha-the') ? 1.5 : 0);
    f.atk = null; f.seq = []; f.rest = 0.9;
    emit(b, 'break');
  }

  function land(b) {
    const f = b.foe, a = f.atk;
    f.atk = null;
    if (!f.seq.length) f.rest = (1 + b.rng() * 0.7) * (f.phase === 2 ? 0.75 : 1) * (f.trait === 'nang' ? 1.25 : 1);
    if (a.grade) {
      const perfect = a.grade === 'perfect';
      let chip = !perfect && a.kind === 'g' ? f.dmg * (f.trait === 'gai' ? 0.42 : 0.25) : 0;
      if (b.safe > 0) chip = 0;
      emit(b, 'parry', { kind: a.kind, perfect });
      if (perfect) {
        b.combo++; b.perfects++;
        b.bestCombo = Math.max(b.bestCombo, b.combo);
        if (b.hero === 'moc') heal(b, 20);
        if (b.hero === 'hoa') f.burn = Math.max(f.burn, 3);
      }
      addCharge(b, (perfect ? 13 : 6) * (b.hero === 'nguyet' && a.kind === 'g' ? 2 : 1));
      if (perfect) hitFoe(b, b.atk * 1.1 * (1 + 0.7 * has(b, 'thorn')) * (b.hero === 'van' ? 1.3 : 1), 'counter', fused(b, 'phan-sat'));
      addBreak(b, perfect ? 24 : 9);
      if (chip && b.mode === 'fight') hurt(b, chip, true);
      return;
    }
    if (b.safe > 0) return emit(b, 'parry', { kind: a.kind, perfect: false });
    b.combo = fused(b, 'vo-song') ? Math.floor(b.combo / 2) : 0;
    hurt(b, f.dmg, false);
    if (f.trait === 'hut') f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.04));
    if (f.trait === 'doc') b.venom = { t: 4, dps: b.maxHp * 0.012 };
  }

  function hurt(b, raw, chip) {
    const dmg = Math.max(1, Math.round(raw * (b.weak > 0 ? P.FX.weak : 1) * (100 / (100 + b.s.def)))), absorbed = Math.min(b.shield, dmg), taken = Math.round(dmg - absorbed);
    b.shield -= absorbed;
    b.hp = Math.max(0, b.hp - taken);
    emit(b, 'hurt', { n: taken, chip });
    if (b.hp > 0) return;
    b.mode = 'dead';
    emit(b, 'dead');
  }

  // Bấm Đỡ ('g') hoặc Né ('d'). Trả về kết quả để giao diện phản hồi ngay.
  function press(b, kind) {
    const a = b.foe.atk;
    if (b.mode !== 'fight' || b.lock > 0 || b.foe.stun > 0 || (a && a.grade)) return null;
    const left = a ? a.wind - a.t : Infinity;
    if (!a || left > windowOf(b, a.kind)) {
      b.lock = WHIFF_LOCK;
      emit(b, 'whiff', { kind, why: 'early' });
      return 'early';
    }
    if (a.kind !== kind) {
      b.lock = WHIFF_LOCK;
      emit(b, 'whiff', { kind, why: 'wrong' });
      return 'wrong';
    }
    a.grade = left <= perfectWindow(b) ? 'perfect' : 'good';
    emit(b, 'press', { kind, grade: a.grade });
    return a.grade;
  }

  function tapFoe(b) {
    if (b.mode !== 'fight' || b.foe.stun <= 0 || b.t - (b.lastTap || -1) < 0.07) return false;
    b.lastTap = b.t;
    hitFoe(b, b.atk * 0.38, 'tap');
    return true;
  }

  function ult(b) {
    if (b.mode !== 'fight' || b.charge < 100) return false;
    b.charge = 0;
    // Địch bị ngắt đòn, để người chơi không trúng đòn oan trong lúc xem chiêu.
    Object.assign(b.foe, { atk: null, seq: [], rest: Math.max(b.foe.rest, 0.9) });
    emit(b, 'ult', { hero: b.hero });
    const dmg = b.kit.ultX * b.atk * (1 + 0.35 * has(b, 'ultp'));
    if (b.hero === 'moc') heal(b, 200);
    if (b.hero === 'lam') b.slow = 6;
    if (b.hero === 'hoa') b.foe.burn = Math.max(b.foe.burn, 6);
    if (b.hero === 'nguyet') b.safe = 3;
    if (b.hero === 'van') for (let i = 0; i < 8; i++) hitFoe(b, dmg / 8, 'ult'); else hitFoe(b, dmg, 'ult');
    if (fused(b, 'linh-hoa')) for (let i = 0; i < 6; i++) petHit(b);
    addBreak(b, 30);
    return true;
  }

  // Bốn kỹ năng đầu, bảng số ở pvp.js. n: 0 tới 3. b.open: số kỹ năng đã mở.
  function skill(b, n) {
    const k = P.SKILLS[b.hero][n];
    if (!k || b.mode !== 'fight' || n >= b.open || b.sk[n] > 0 || b.gcd > 0) return false;
    b.sk[n] = k.cd; b.gcd = P.GCD;
    emit(b, 'skill', { n });
    if (k.shield) b.shield = Math.max(b.shield, Math.round(b.maxHp * k.shield / 100));
    if (k.heal) heal(b, Math.round(b.maxHp * k.heal / 100));
    if (k.dot) b.dot = { t: k.dot[0], dps: b.atk * k.dot[1] };
    for (const x of ['slow', 'weak', 'vul', 'haste', 'might']) if (k[x]) b[x] = Math.max(b[x], k[x]);
    if (k.hold && b.foe.stun <= 0) Object.assign(b.foe, { atk: null, seq: [], rest: Math.max(b.foe.rest, k.hold * (b.foe.boss ? 0.6 : 1)) }); // ngắt đòn đang ra, trùm chịu ngắn hơn
    addCharge(b, 4 + (k.rage || 0));
    if (k.x) { hitFoe(b, b.atk * k.x, 'skill'); addBreak(b, 6); }
    return true;
  }

  // Tự đánh: đỡ, né phần lớn đòn nhưng ít Hoàn hảo và có lúc lỡ, nên tự tay chơi giỏi vẫn lên cao hơn.
  const AUTO = { hit: 0.7, perfect: 0.15 };
  function pilot(b, dt) {
    const q = b.ai, a = b.foe.atk;
    if (b.mode !== 'fight') return;
    if (a && a !== q.atk) { q.atk = a; const r = b.rng(); q.at = r < AUTO.hit * AUTO.perfect ? 0.09 : r < AUTO.hit ? 0.3 : -1; }
    if (a && !a.grade && q.at > 0 && a.wind - a.t <= q.at) { press(b, a.kind); q.at = -1; }
    if (b.foe.stun > 0 && (q.tap -= dt) <= 0) { q.tap = 0.2; tapFoe(b); }
    if ((q.next -= dt) > 0) return;
    q.next = 0.4 + b.rng() * 0.6;
    if (b.charge >= 100) return void ult(b);
    const kit = P.SKILLS[b.hero], can = [0, 1, 2, 3].filter((n) => n < b.open && b.sk[n] <= 0 && !((kit[n].shield || (kit[n].heal && !kit[n].x)) && b.hp > b.maxHp * 0.85));
    if (can.length) skill(b, can[Math.floor(b.rng() * can.length)]);
  }
  // Tự chọn phước lành: ghép được thì ghép, yếu máu thì hồi, còn lại lấy thứ đang có cấp cao.
  function autoBoon(b, ids) { const score = (id) => (id === 'heal' ? (b.hp < b.maxHp * 0.5 ? 9 : -1) : (fusionWith(b, id) ? 6 : 0) + has(b, id) + ({ fire: 1, crit: 1, shield: 1, drain: 1, glass: -3 }[id] || 0)); return [...ids].sort((x, y) => score(y) - score(x))[0]; }
  const autoPath = (b, list) => (list.includes('spring') && b.hp < b.maxHp * 0.6 ? 'spring' : list.includes('elite') && b.hp > b.maxHp * 0.85 ? 'elite' : list[0]);

  function petHit(b) {
    if (b.tired) return; // pet đói thì đứng nhìn, cho ăn lại là đánh tiếp
    const fx = PETKITS[b.pet].fx;
    hitFoe(b, PETKITS[b.pet].dmg * (b.atk / P.BASE.atk) * (1 + 0.1 * (b.star - 1)) * b.pk * (1 + 0.7 * has(b, 'pet')), 'pet');
    b.petN++;
    if (fx === 'heal') heal(b, 20);
    if (fx === 'burn') b.foe.burn = Math.max(b.foe.burn, 1);
    if (fx === 'wall' && b.petN % 3 === 0) b.shield = Math.min(1200, b.shield + 80);
  }

  function step(b, dt) {
    if (b.mode !== 'fight') return;
    const f = b.foe;
    b.t += dt;
    b.lock = Math.max(0, b.lock - dt);
    b.safe = Math.max(0, b.safe - dt);
    for (const k of ['slow', 'gcd', 'weak', 'vul', 'haste', 'might']) b[k] = Math.max(0, b[k] - dt);
    b.sk = b.sk.map((x) => Math.max(0, x - dt));
    b.dot.t = Math.max(0, b.dot.t - dt);
    if (b.venom.t > 0) { b.venom.t = Math.max(0, b.venom.t - dt); b.hp = Math.max(1, b.hp - b.venom.dps * dt); } // độc bào máu nhưng không kết liễu

    b.autoT -= dt * (1 + 0.18 * has(b, 'wind')) * (b.haste > 0 ? P.FX.haste : 1) * (f.stun > 0 ? 1.5 : 1);
    if (b.autoT <= 0) {
      b.autoT += 1 / b.s.aspd;
      hitFoe(b, b.atk, 'auto');
      addCharge(b, 2.5);
      if (has(b, 'drain')) heal(b, 6 * has(b, 'drain'));
    }
    b.petT -= dt;
    if (b.petT <= 0 && b.mode === 'fight') { b.petT += 2.2; petHit(b); }

    f.burn = Math.max(0, f.burn - dt);
    const dps = (28 * has(b, 'fire') + (f.burn > 0 ? 37 : 0)) * (fused(b, 'bao-lua') ? 2 : 1) + (b.dot.t > 0 ? b.dot.dps : 0);
    f.burnT += dt;
    if (f.burnT >= 0.5) { f.burnT -= 0.5; if (dps) hitFoe(b, dps / 2, 'burn'); }
    if (b.mode !== 'fight') return;

    if (f.stun > 0) {
      f.stun = Math.max(0, f.stun - dt);
      if (!f.stun) emit(b, 'recover');
      return;
    }
    if (f.atk) {
      f.atk.t += dt;
      if (f.atk.t >= f.atk.wind) land(b);
      return;
    }
    if (f.rest > 0) { f.rest -= dt; if (f.rest > 0) return; }
    if (!f.seq.length) {
      const all = PATTERNS[f.art], open = Math.min(all.length, 2 + Math.floor(b.floor / 2) + (f.phase === 2 ? 1 : 0));
      let i = Math.floor(b.rng() * open);
      if (i === f.last) i = (i + 1) % open;
      f.last = i;
      f.seq = [...all[i]];
    }
    const next = f.seq.shift();
    f.atk = { kind: next.kind, wind: next.wind * speed(b), t: 0, grade: null };
    emit(b, 'windup', { kind: next.kind });
  }

  function shuffle(list, rng) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }

  // Đã đủ mọi phước lành thì còn suối hồi máu.
  const offers = (b) => { const open = BOONS.filter((x) => (x.id === 'heal' ? b.hp < b.maxHp - 300 : has(b, x.id) < MAX_BOON)); return shuffle(open.length ? open : BOONS.filter((x) => x.id === 'heal'), b.rng).slice(0, 3); };
  const fusionWith = (b, id) => FUSIONS.find((f) => !has(b, id) && ((f.a === id && has(b, f.b)) || (f.b === id && has(b, f.a))));

  // Trả về phước lành ghép vừa mở (nếu có). Tinh anh cho +2 cấp.
  function takeBoon(b, id) {
    if (b.mode !== 'pick') return null;
    const fusion = fusionWith(b, id) || null;
    if (id === 'heal') heal(b, 700);
    else {
      b.boons[id] = Math.min(MAX_BOON, has(b, id) + (b.elite ? 2 : 1));
      b.maxHp = Math.max(500, b.baseHp - 300 * has(b, 'glass'));
      b.hp = Math.min(b.hp, b.maxHp);
    }
    b.mode = 'path';
    return fusion;
  }

  function paths(b) {
    const next = b.floor + 1;
    if (T.foeAt(next).boss) return ['boss'];
    return ['fight', shuffle(next >= 2 ? ['elite', 'elite', 'spring', 'chest'] : ['elite', 'chest'], b.rng)[0]];
  }

  function takePath(b, kind) {
    if (b.mode !== 'path') return;
    b.floor++;
    if (kind === 'spring' || kind === 'chest') {
      if (kind === 'spring') heal(b, Math.round(b.maxHp * 0.35)); else b.bonus += 40;
      b.mode = 'path';
      return;
    }
    enterFloor(b, kind === 'elite');
  }

  const api = { foeAt: T.foeAt, zoneAt: T.zoneAt, pic: T.pic, TRAITS: T.TRAITS, LAST: T.LAST, KITS, PETKITS, BOONS, MAX_BOON, FUSIONS, create, step, press, tapFoe, ult, skill, pilot, autoBoon, autoPath, offers, fusionWith, takeBoon, paths, takePath, perfectWindow, windowOf, comboBonus };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.battle = api;
})();