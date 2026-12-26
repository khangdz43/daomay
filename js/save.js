// Tiến trình người chơi, lưu trên máy này (localStorage). Không chứa Hub hay Pi:
// số dư thật phải nằm ở máy chủ, vì dữ liệu trong trình duyệt ai cũng sửa được.
(() => {
  const TEST = DM.TEST_ACCS[DM.ACC], KEY = 'dao-may-save-1' + (TEST || DM.MOI ? ':' + (DM.ACC || DM.MOI) : '');
  const HARVEST_HOURS = 8, HARVEST_MAX = 240;

  const QUESTS = [
    { id: 'perfect', text: 'Đỡ hoặc né Hoàn hảo', need: 15, exp: 80 },
    { id: 'floor', text: 'Vượt tầng tháp', need: 8, exp: 80 },
    { id: 'ult', text: 'Tung tuyệt chiêu', need: 6, exp: 80 }
  ];

  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const fresh = () => ({
    best: 0, wins: 0, asc: 0, ascMax: 0, bestCombo: 0, tut: 0, mute: false,
    acct: DM.account.fresh(!!TEST), // bản sao để vẽ ngay; có máy chủ thì lấy theo máy chủ
    harvestAt: Date.now() - HARVEST_HOURS * 3600e3,
    pvp: { rating: TEST ? TEST.rating : 1000, win: 0, loss: 0, heroes: {}, pets: {} }, // chỉ dùng khi không có máy chủ
    seen: [], // các màn người mới đã ghé
    fusions: [], quests: { day: today(), n: {}, claimed: {} }
  });

  function load() {
    const base = fresh();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!raw || typeof raw !== 'object') return base;
      for (const k of Object.keys(base)) if (typeof raw[k] === typeof base[k] && raw[k] !== null) base[k] = raw[k];
      const q = base.quests;
      if (!q.n || !q.claimed || typeof q.n !== 'object' || typeof q.claimed !== 'object') base.quests = fresh().quests;
      const v = base.pvp;
      if (![v.rating, v.win, v.loss].every(Number.isFinite) || !v.heroes || !v.pets || typeof v.heroes !== 'object' || typeof v.pets !== 'object') base.pvp = fresh().pvp;
      base.harvestAt = Math.min(base.harvestAt, Date.now()); // đồng hồ máy từng bị chỉnh tới
      try { DM.account.up(base.acct); } catch { base.acct = null; }
      if (!DM.account.valid(base.acct)) base.acct = fresh().acct;
      if (!Array.isArray(base.fusions)) base.fusions = [];
      if (!Array.isArray(base.seen)) base.seen = [];
    } catch { /* bản lưu hỏng hoặc trình duyệt chặn lưu: chơi từ đầu */ }
    return base;
  }

  const data = load();
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* chế độ riêng tư */ } };
  // EXP vào anh hùng đang ra trận. Trả về số cấp vừa lên.
  const addExp = (n) => DM.net.gainExp(n);

  const harvestReady = () => Math.floor(HARVEST_MAX * Math.min(1, Math.max(0, Date.now() - data.harvestAt) / (HARVEST_HOURS * 3600e3)));
  function harvest() {
    const n = harvestReady();
    if (n < 1) return null;
    data.harvestAt = Date.now();
    return { n, up: addExp(n) };
  }

  function quests() {
    if (data.quests.day !== today()) data.quests = { day: today(), n: {}, claimed: {} };
    return QUESTS.map((q) => ({ ...q, n: Math.min(q.need, data.quests.n[q.id] || 0), claimed: !!data.quests.claimed[q.id] }));
  }
  function questAdd(id, n = 1) { quests(); data.quests.n[id] = (data.quests.n[id] || 0) + n; }
  function questClaim(id) {
    const q = quests().find((x) => x.id === id);
    if (!q || q.claimed || q.n < q.need) return null;
    data.quests.claimed[id] = true;
    return { n: q.exp, up: addExp(q.exp) };
  }

  DM.save = { data, store, addExp, harvestReady, harvest, quests, questAdd, questClaim };
})();