// Các mảnh giao diện dùng lại ở nhiều màn hình. Mỗi hàm trả về một chuỗi HTML.
DM.ui = (() => {
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const num = (n, digits = 2) => n.toLocaleString('vi-VN', { maximumFractionDigits: digits });

  const tierClass = (tier) => 'tier-' + tier.toLowerCase();

  const row = (label, value, cls = '') => `<div class="row ${cls}"><span>${label}</span><span>${value}</span></div>`;

  const balance = () => `<div class="balance"><img src="assets/hub.webp" alt="Hub"><span>${num(DM.net.acct().hub)}</span><b class="xu" title="xu">${num(DM.net.acct().xu || 0)} xu</b></div>`;

  const header = (title, right = '') => `<header class="header"><h1>${title}</h1>${right}</header>`;

  // Chỉ số cộng thêm của một anh hùng hoặc pet, hiện ngay trên thẻ.
  const buffs = (id, star = 1, next = false, plv = 1) => { const P = DM.pvp, h = DM.account.kindOf(id) === 'hero', b = P.bonus(id, star, plv); if (h) { b.hp = P.BASE.hp; b.def = P.BASE.def; } return `<span class="buffs${next ? ' is-next' : ''}"><i title="Máu">❤️+${num(b.hp)}</i><i title="Thủ">🛡️+${b.def}</i><i title="Tốc đánh, đòn mỗi giây">⚡+${num(b.aspd)}</i><i title="Chí mạng">🎯+${b.crit}%</i></span>`; };
  const rank = (c) => `${c.lv ? `<small class="lv">Cấp ${c.lv}</small>` : ''}${c.star === undefined ? '' : stars(c.star)}`;
  const stars = (n) => `<small class="stars" aria-label="${n} sao">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></small>`;
  const statRow = (s) => [['❤️', 'Máu', num(s.hp)], ['🛡️', 'Thủ', s.def], ['⚡', 'Tốc đánh', num(s.aspd) + '/giây'], ['🎯', 'Chí mạng', s.crit + '%']].map(([i, k, v]) => `<div><span>${i}</span><b>${v}</b>${k}</div>`).join('');
  const scroll = (html, cls = '') => `<div class="scroll ${cls}">${html}</div>`;

  const TABS = [
    ['dao', 'Đảo', 'nav-dao'],
    ['cua-hang', 'Cửa hàng', 'nav-cua-hang'],
    ['cho-p2p', 'Chợ P2P', 'nav-cho'],
    ['suu-tap', 'Sưu tập', 'nav-suu-tap'],
    ['vi', 'Ví', 'nav-vi']
  ];
  const nav = (current) => `<nav class="nav">${TABS.map(([path, label, icon]) =>
    `<a href="#/${path}"${path === current ? ' aria-current="page"' : ''}><img src="assets/${icon}.webp" alt="">${label}</a>`).join('')}</nav>`;

  // Thẻ anh hùng hoặc pet. `locked` vẽ bóng đen cho thẻ chưa có.
  const card = ({ item, kind, name = item.name, note, locked = false, cls = '', footer = '' }) => `
    <div class="panel card card--${kind} ${tierClass(item.tier)} ${cls}${locked ? ' is-locked' : ''}">
      <div class="card__art stage"><img src="${item.src}" alt="${locked ? 'Chưa sở hữu' : item.name}">${locked ? '<b class="card__ask">?</b>' : `<span class="tier-badge">${item.el || item.tier}</span>`}</div>
      <div class="card__body"><div class="card__name">${name}</div><div class="card__note">${note}</div>${footer}</div>
    </div>`;

  const gem = (id, size = 20) => `<i class="gem" style="--gem: ${DM.gear.CRYSTALS.find((c) => c.id === id).color}; --size: ${size}px"></i>`;
  // Tên, hình và màu bậc của mọi loại vật phẩm.
  function thing(item) {
    const G = DM.gear, x = DM.account.kindOf(item) && DM.account.info(item);
    if (x) return { name: x.name, tier: x.tier, art: `<img src="${x.src}" alt="">` };
    if (G.info(item)) return { name: G.info(item).name, tier: G.info(item).tier, art: `<b class="emo">${G.info(item).icon}</b>` };
    if (item === 'egg') return { name: 'Trứng', tier: 'Common', art: '<b class="emo">🥚</b>' };
    if (DM.CROPS[item]) return { name: DM.CROPS[item].name, tier: 'Common', art: `<b class="emo">${DM.CROPS[item].icon}</b>` };
    const c = G.CRYSTALS.find((q) => 'cr-' + q.id === item);
    return { name: 'Tinh thể ' + c.name, tier: 'Common', art: gem(c.id, 40) };
  }
  const statText = (s) => Object.entries(s).filter(([, v]) => v).map(([k, v]) => `${{ hp: '❤️', atk: '⚔️', def: '🛡️', aspd: '⚡', crit: '🎯' }[k] || k}+${num(v, 3)}${k === 'crit' ? '%' : ''}`).join(' ');
  // Bảng xác nhận trượt lên từ dưới.
  const sheet = (title, body, ok, { busy = false, off = false, act = 'ok', no = 'close' } = {}) => `<div class="sheet" data-key="sheet"><div class="panel sheet__box rise"><h2>${title}</h2>${body}<div class="sheet__btns"><button class="btn-blue" data-act="${no}">Quay lại</button>${ok ? `<button class="btn-gold" data-act="${act}"${busy || off ? ' disabled' : ''}>${busy ? 'Đang xử lý…' : ok}</button>` : ''}</div></div></div>`;
  const tabs = (act, list, active, cls = '') => `<div class="tabs ${cls}">${list.map(([v, label]) => `<button data-act="${act}" data-arg="${v}" aria-pressed="${v === active}">${label}</button>`).join('')}</div>`;
  const note = (s) => (s.note ? `<div class="panel arena-note${s.bad ? '' : ' is-good'}" role="status" data-key="note-${s.n}">${esc(s.note)}</div>` : '');
  const left = (ms) => { const m = Math.max(0, Math.ceil(ms / 60e3)), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} ngày ${h % 24} giờ` : h ? `${h} giờ ${m % 60} phút` : `${m} phút`; };
  const when = (t) => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  const back = (href = 'dao', label = 'Về đảo') => `<a class="btn-teal btn-teal--small" href="#/${href}">${label}</a>`;
  // Gọi máy chủ một lần mỗi lượt bấm, rồi ghi lời nhắn vào state.
  async function run(ctx, name, body, pick) {
    if (ctx.state.busy) return null;
    ctx.set({ busy: true });
    const r = await DM.net.send(name, body);
    DM.sound.play(r.error ? 'whiff' : 'boon');
    ctx.set((s) => ({ busy: false, n: (s.n || 0) + 1, note: r.error || (typeof r.note === 'string' ? r.note : ''), bad: !!r.error, ...(pick ? pick(r) : {}) }));
    return r.error ? null : r;
  }

  return { gem, thing, statText, sheet, tabs, note, left, when, back, run, stars, esc, num, tierClass, row, balance, header, nav, card, buffs, rank, statRow, scroll };
})();
