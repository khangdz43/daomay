// Các mảnh giao diện dùng lại ở nhiều màn hình. Mỗi hàm trả về một chuỗi HTML.
DM.ui = (() => {
  const safe = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Trong HubPi, DM.page đổi chữ "xu" và "H" thành "Hub"; ghi dạng mã để tên và lời chat của người chơi không bị đổi theo.
  const esc = (v) => (DM.HUB ? safe(v).replace(/([xX])u/g, '$1&#117;').replace(/H/g, '&#72;') : safe(v));

  const num = (n, digits = 2) => n.toLocaleString('vi-VN', { maximumFractionDigits: digits });

  const tierClass = (tier) => 'tier-' + tier.toLowerCase();

  const row = (label, value, cls = '') => `<div class="row ${cls}"><span>${label}</span><span>${value}</span></div>`;

  /* Ô số dư hẹp: từ 10.000 trở lên thì viết gọn, luôn làm tròn xuống. Số đầy đủ ở Ví và khi rê chuột. */
  const brief = (n) => (n < 1e4 ? num(n) : n < 1e6 ? `${num(Math.floor(n / 100) / 10, 1)}K` : `${num(Math.floor(n / 1e5) / 10, 1)}Tr`);
  const balance = () => {
    const a = DM.net.acct(), all = DM.HUB ? `${num(a.hub)} Hub ảo` : `${num(a.hub)} H, ${num(a.xu || 0)} xu`;
    return `<a class="balance" href="#/vi${DM.HUB ? '' : '?nap'}" aria-label="Số dư ${all}, bấm để ${DM.HUB ? 'xem ví' : 'nạp'}" title="${all}"><img src="assets/hub.webp" alt="H">${DM.HUB ? `<span>${a.hub < 1e6 ? num(a.hub) : brief(a.hub)} Hub</span><small class="ao">ảo</small>` : `<span>${brief(a.hub)}</span><b class="xu">${brief(a.xu || 0)} xu</b><b class="plus">+</b>`}</a>`;
  };

  const header = (title, right = '') => `<header class="header"><h1>${title}</h1>${right}</header>`;

  // Chỉ số cộng thêm của một anh hùng hoặc pet, hiện ngay trên thẻ.
  const buffs = (id, star = 1, next = false, plv = 1, top = 5) => { const P = DM.pvp, h = DM.account.kindOf(id) === 'hero', [i, r] = id.split(':'), b = h ? P.base(i) : P.bonus(i, star, plv, r), p = h ? '' : '+', c = h ? '' : '%'; const all = [['Máu', '❤️', b.hp, 2, c], ['Thủ', '🛡️', b.def, 2, c], ['Sức đánh', '⚔️', b.atk, 1, c], ['Tốc đánh', '⚡', b.aspd, 2, c], ['Chí mạng', '🎯', b.crit, 2, '%']], keep = top < 5 ? [...all].sort((x, y) => y[2] - x[2]).slice(0, top) : all; return `<span class="buffs${next ? ' is-next' : ''}">${keep.map(([name, icon, v, d, u]) => `<i title="${name}">${icon}${top < 5 ? ` ${name} ` : ''}${p}${num(v, d)}${u}</i>`).join('')}</span>`; };
  const rank = (c) => `${c.lv ? `<small class="lv">Cấp ${c.lv}</small>` : ''}${c.star === undefined ? '' : stars(c.star)}`;
  const stars = (n) => `<small class="stars" aria-label="${n} sao">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></small>`;
  const statRow = (s) => [['❤️', 'Máu', num(s.hp)], ['🛡️', 'Thủ', s.def], ['⚡', 'Tốc đánh', num(s.aspd) + '/giây'], ['🎯', 'Chí mạng', s.crit + '%']].map(([i, k, v]) => `<div><span>${i}</span><b>${v}</b>${k}</div>`).join('');
  const scroll = (html, cls = '') => `<div class="scroll ${cls}">${html}</div>`;

  /* ---------- Thiếu tiền thì mời đổi hoặc nạp ---------- */
  const UNIT = { hub: 'H', xu: 'xu' };
  // Kiểm tra trước khi mở bảng mua. Trả về true nếu thiếu và đã hiện lời mời nạp.
  function short(ctx, cur, price) { const have = DM.net.acct()[cur]; if (have >= price) return false; DM.sound.play('whiff'); ctx.set({ lack: { cur, n: price - have }, note: '' }); return true; }
  // Chỗ mua hoặc kiếm từng thứ: [đường dẫn, nút, ghi chú]. Nơi chưa mở khóa thì không hiện.
  function places(item) {
    const G = DM.gear, g = G.info(item), cr = item.startsWith('cr-') && G.CRYSTALS.find((c) => 'cr-' + c.id === item), from = { vang: 3, tim: 5, do: 8 };
    const all = cr ? [['cho-p2p?kind=cr&item=' + item, '🏪 Mua ở Chợ P2P', 'Người chơi khác bán, trả bằng xu'], ['leo-thap', '⚔️ Leo Tháp Mây', from[cr.id] ? `Rơi từ tầng ${from[cr.id]} trở lên` : 'Rơi ở mọi tầng'], ['ban-do', '🌏 Săn ở Thế giới', cr.id === 'tim' ? '' : cr.id === 'do' ? 'Cuối tuần, lúc 4, 12 và 22 giờ' : 'Lúc 4, 12 và 22 giờ mỗi ngày'], ['su-kien', '🎉 Quà sự kiện', 'Đủ điểm là nhận tinh thể']].filter((x) => x[2])
      : g ? [...(g.price ? [['cua-hang?do=' + item, `🛍️ Mua ở Cửa hàng, ${num(g.price)} xu`, 'Có ngay']] : []), ...(G.setOf(g.set).w ? [['leo-thap', '⚔️ Nhặt trong Tháp Mây', 'Tầng càng cao càng dễ rơi đồ']] : []), ['cho-p2p?kind=gear', '🏪 Mua ở Chợ P2P', 'Chợ bán đồ từ 2 sao']]
      : item === 'egg' ? [['vuon', '🐔 Nuôi gà ở Nông trại', 'Cho gà ăn rồi nhặt trứng'], ['cho-p2p?kind=egg', '🏪 Mua ở Chợ P2P', 'Trả bằng xu']]
      : DM.FISH[item] ? [['vuon', '🐟 Thả cá ở Nông trại', 'Cá lớn là vớt được'], ['cho-p2p?kind=fish', '🏪 Mua ở Chợ P2P', 'Trả bằng xu']]
      : item.startsWith('seed-') ? [['vuon', '🌱 Mua hạt ở Nông trại', 'Đứng ở ô đất trống, bấm Trồng cây']]
      : item === 'food' || DM.CROPS[item] ? [['vuon', '🌱 Trồng ở Nông trại', 'Thu hoạch 1 tới 3 mỗi ô'], ['cho-p2p?kind=food', '🏪 Mua ở Chợ P2P', 'Trả bằng xu'], ['leo-thap', '⚔️ Leo Tháp Mây', 'Hay rơi nông sản']]
      : [['cua-hang', '🛍️ Xem Cửa hàng', '']];
    return all.filter(([to]) => DM.can(to.split('?')[0]));
  }
  const lackName = (item) => (item === 'food' ? 'lương thực' : item.startsWith('seed-') ? 'hạt ' + DM.CROPS[item.slice(5)].name.toLowerCase() : thing(item).name.replace(/^Tinh thể (.)/, (x, c) => 'tinh thể ' + c.toLowerCase()));
  const placeList = (list) => list.map(([to, name, text], i) => `<button class="place-row${i ? '' : ' is-main'}" data-act="lackGo" data-arg="${to}"><b>${name}</b><small>${text}</small><i>›</i></button>`).join('');
  // Báo thiếu một món ngay trên trình duyệt, không cần hỏi máy chủ.
  const want = (ctx, item, n = 1) => { DM.sound.play('whiff'); ctx.set({ lack: { item, n }, note: '' }); };
  function lackSheet({ lack: l, busy }) {
    if (l.item) return `<div class="sheet" data-key="lack"><div class="panel sheet__box rise"><h2>Bạn còn thiếu ${num(l.n)} ${lackName(l.item)}</h2><div class="muted" style="text-align: center">Lấy ở đây:</div>${placeList(places(l.item))}<button class="btn-blue" data-act="lackClose">Để sau</button></div></div>`;
    const a = DM.net.acct(), n = Math.ceil(l.n), can = !DM.HUB && l.cur === 'xu' && a.hub >= n, pi = Math.max(0.1, Math.ceil(n * 100 / DM.HUB_PER_PI) / 100);
    return `<div class="sheet" data-key="lack"><div class="panel sheet__box rise"><h2>Bạn còn thiếu ${num(l.n)} ${UNIT[l.cur]}</h2>
      ${row('Đang có', DM.HUB ? `${num(a.hub)} Hub` : `${num(a.hub)} H, ${num(a.xu)} xu`)}${DM.HUB ? '' : row('Nạp bằng Pi', `${num(pi)} Pi = ${num(pi * DM.HUB_PER_PI)} ${UNIT[l.cur]}`)}
      ${can ? `<button class="btn-blue" data-act="lackSwap"${busy ? ' disabled' : ''}>Đổi ${num(n)} H thành ${num(n)} xu</button>` : ''}
      <div class="sheet__btns"><button class="btn-blue" data-act="lackClose">Để sau</button>${DM.HUB ? '' : `<a class="btn-gold" href="#/vi?nap=${l.cur}&pi=${pi}">Nạp ${UNIT[l.cur]} bằng Pi</a>`}</div>${DM.HUB || l.cur === 'xu' ? `<div class="muted" style="text-align: center">Hoặc kiếm xu miễn phí:</div>${placeList([['nhiem-vu', '📋 Làm nhiệm vụ hôm nay', 'Có xu và tinh thể'], ['leo-thap', '⚔️ Leo Tháp Mây', 'Mỗi tầng 1 tới 5 xu'], ['cho-p2p', '🏪 Bán đồ thừa ở Chợ P2P', '']].filter(([p]) => DM.can(p))).replace('is-main', '')}` : ''}</div></div>`;
  }
  const acts = {
    soundNext: (ctx) => { DM.sound.next(); ctx.set({}); },
    soundFlip: (ctx, kind) => { DM.sound.flip(kind); ctx.set({}); },
    lackClose: (ctx) => ctx.set({ lack: null }),
    lackGo: (ctx, to) => { ctx.set({ lack: null }); if (location.hash.replace(/^#\//, '') === to) DM.reopen(); else DM.go(to); },
    lackSwap: (ctx) => run(ctx, 'acct', { do: 'toxu', n: Math.ceil(ctx.state.lack.n) }, (r) => (r.error ? {} : { note: 'Đã đổi sang xu, bấm lại để mua nhé' }))
  };

  // Cần điều khiển: chạm vào vòng tròn rồi kéo. pad() trả về nơi nhận { x, y } từ -1 tới 1.
  function stick(el, pad) {
    const knob = el.firstElementChild; let id = null;
    const move = (e) => { if (e.pointerId !== id || !pad()) return; const b = el.getBoundingClientRect(), R = b.width / 2, k = el.clientWidth * 0.3; let x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } pad().x = x; pad().y = y; knob.style.transform = `translate(${x * k}px, ${y * k}px)`; };
    const stop = (e) => { if (e.pointerId !== id) return; id = null; if (pad()) pad().x = pad().y = 0; knob.style.transform = ''; };
    el.onpointerdown = (e) => { id = e.pointerId; el.setPointerCapture(id); move(e); }; el.onpointermove = move; el.onpointerup = el.onpointercancel = stop;
  }

  const TABS = [
    ['dao', 'Đảo', 'nav-dao'],
    ['cua-hang', 'Cửa hàng', 'nav-cua-hang'],
    ['cho-p2p', 'Chợ P2P', 'nav-cho'],
    ['suu-tap', 'Sưu tập', 'nav-suu-tap'],
    ['vi', 'Ví', 'nav-vi']
  ];
  // Mục chưa mở vẫn hiện, có ổ khóa nhỏ; bấm vào thì biết cách mở.
  const nav = (current) => `<nav class="nav">${TABS.map(([path, label, icon]) => { const body = `<img src="assets/${icon}.webp" alt="">${label}`; return DM.can(path) ? `<a${DM.ui.jrNew(path) ? ' class="is-new"' : ''} href="#/${path}"${path === current ? ' aria-current="page"' : ''}>${body}</a>` : `<a role="button" class="is-locked" data-act="jrLock" data-arg="${path}">${body}</a>`; }).join('')}</nav>`;
  // Hai công tắc nhạc nền và tiếng động.
  const soundRows = () => `<div class="sound-rows">${[['nhac', '🎵', 'Nhạc nền', DM.sound.music()], ['tieng', '🔔', 'Tiếng động', DM.sound.fx()]].map(([k, icon, name, on]) => `<button role="switch" aria-checked="${on}" data-act="soundFlip" data-arg="${k}"><span>${icon} ${name}</span><i></i></button>`).join('')}<div class="sound-song"><span>Đang phát: <b>${DM.sound.song()}</b></span><button data-act="soundNext">Đổi bài</button></div></div>`;

  // Hàng 5 kỹ năng lúc đánh. sk: số giây còn phải chờ của 4 kỹ năng đầu; open: số kỹ năng đã mở; ch: phần trăm Tuyệt chiêu.
  function skillBar(hero, sk, ch, open = 4) {
    const P = DM.pvp, one = (k, n) => { if (n >= open) return ''; const cd = sk[n] || 0; return `<button class="sk${cd > 0 ? ' is-cooling' : ''}" data-press="skill" data-arg="${n}" style="--cd: ${(cd / k.cd) * 100}%" aria-label="${k.name}"><span>${k.icon}</span><small>${k.name}</small>${cd > 0 ? `<b>${Math.ceil(cd)}</b>` : ''}</button>`; };
    return `<div class="skills" data-key="skills-${open}" style="--n: ${Math.min(4, open)}">${P.SKILLS[hero].map(one).join('')}<button class="sk sk--ult${ch >= 100 ? ' is-ready' : ''}" data-press="ult" style="--charge: ${ch}%" aria-label="Tuyệt chiêu ${P.ULT[hero].name}"><span>${ch >= 100 ? '🌟' : ch + '%'}</span><small>${ch >= 100 ? 'Tung chiêu!' : 'Tuyệt chiêu'}</small></button></div>`;
  }
  const autoBtn = (on) => `<button class="act act--auto${on ? ' is-on' : ''}" data-press="auto" aria-pressed="${on}"><span>${on ? '⏹️' : '🤖'}</span>${on ? 'Tự tay' : 'Tự đánh'}</button>`;
  // Bảng 5 kỹ năng trước trận: bấm để xem từng cái làm gì.
  function kitBox(hero, on, ultText) {
    const P = DM.pvp, all = [...P.SKILLS[hero].map((k) => [k.icon, k.name, `${P.skillText(k)}. Hồi ${k.cd} giây`]), ['🌟', P.ULT[hero].name, `Tuyệt chiêu. ${ultText}`]];
    return `<button class="kits" data-act="kits" aria-expanded="${!!on}"><b>5 kỹ năng</b><span>${all.map((x) => `<i>${x[0]}</i>`).join('')}</span><em>${on ? 'Thu gọn' : 'Xem'}</em></button>${on ? `<div class="kits__list">${all.map((x) => `<div><i>${x[0]}</i><span><b>${x[1]}</b>${x[2]}</span></div>`).join('')}</div>` : ''}`;
  }

  // Thẻ anh hùng hoặc pet. `locked` vẽ bóng đen cho thẻ chưa có.
  const card = ({ item, kind, name = item.name, note, locked = false, cls = '', footer = '', tip = '', href = '' }) => `
    <${href ? `a href="${href}"` : 'div'} class="panel card card--${kind} ${tierClass(item.tier)} ${cls}${locked ? ' is-locked' : ''}"${tip ? ` data-tip="${tip}"` : ''}>
      <div class="card__art stage"><img src="${item.src}" alt="${locked ? 'Chưa sở hữu' : item.name}">${locked ? '<b class="card__ask">?</b>' : `<span class="tier-badge">${item.el || DM.tierName(item.tier)}</span>`}</div>
      <div class="card__body"><div class="card__name">${name}</div><div class="card__note">${note}</div>${footer}</div>
    </${href ? 'a' : 'div'}>`;

  const gem = (id, size = 20) => `<i class="gem" style="--gem: ${DM.gear.CRYSTALS.find((c) => c.id === id).color}; --size: ${size}px"></i>`;
  // Hình món đồ chụp từ mẫu 3D; máy không mở được 3D thì dùng biểu tượng.
  const gearArt = (g) => { const src = DM.m3.piece(g); return src ? `<img class="piece" src="${src}" alt="">` : `<b class="emo">${DM.gear.info(g).icon}</b>`; };

  /* ---------- Bảng thông số khi đặt tay hoặc rê chuột vào món đồ ---------- */
  // data-tip: c:<mã thẻ>, g:<mã đồ> (của mình) hoặc i:<mã hàng>|<sao>|<cấp> (hàng bày bán).
  const LINE = { hp: ['❤️ Máu', ''], atk: ['⚔️ Sức đánh', ''], def: ['🛡️ Thủ', ''], aspd: ['⚡ Tốc đánh', '/giây'], crit: ['🎯 Chí mạng', '%'] };
  const own = (s) => Object.entries(LINE).map(([k, [t, u]]) => row(t, `${num(s[k], k === 'aspd' ? 2 : 0)}${u}`)).join(''); // chỉ số của chính anh hùng
  const plus = (s, next) => Object.entries(LINE).filter(([k]) => s[k]).map(([k, [t]]) => row(t, `+${num(s[k], 1)}%${next && next[k] > s[k] ? ` <span class="gold">→ +${num(next[k], 1)}%</span>` : ''}`)).join('');
  const farmLines = (f) => DM.farmText(f).map((x) => `<div class="farm-line">${x}</div>`).join('');
  function gearAbout(it, next = true) {
    const G = DM.gear, x = G.info(it.g), set = G.setOf(x.set);
    return `${plus(G.stats(it), next && it.s < G.MAX_STAR ? G.stats(it, it.s + 1) : null)}${farmLines(G.farmOf(it))}${set.text ? `<div class="muted">Bộ ${set.name}. ${set.text}</div>` : ''}`;
  }
  function cardAbout(key, star = 1, lv = 1) {
    const A = DM.account, P = DM.pvp, [id, r] = key.split(':'), x = A.info(key);
    if (A.kindOf(id) === 'hero') return `${own(P.base(id, lv))}<div class="farm-line">📈 Mỗi cấp: +${P.GROW}% máu, sức đánh, thủ; +${num(P.GROW_SLOW)}% tốc đánh, chí mạng</div><div class="muted">${P.ULT[id].name}: ${P.ULT[id].text}. Trong tháp: ${DM.battle.KITS[id].trait}</div>`;
    const next = star < A.MAX_STAR ? P.bonus(id, star + 1, lv, x.tier) : null;
    return `${plus(P.bonus(id, star, lv, x.tier), next)}${farmLines(A.petFarm({ id, r: r || x.tier, star }))}<div class="muted">Trong tháp: ${DM.battle.PETKITS[id].text}. Thêm ${x.exp}% EXP.</div>`;
  }
  function about(tip) {
    const a = DM.net.acct(), A = DM.account, G = DM.gear, [item, star, lv] = tip.slice(2).split('|'), top = (name, tier, more = '') => `<div class="tip__top ${tierClass(tier)}"><b>${name}</b><span class="tier-text">${DM.rarity(tier) ? DM.tierName(tier) : 'Anh hùng'}</span> ${more}</div>`;
    if (tip[0] === 'c') { const c = A.card(a, Number(item)); if (!c) return ''; const x = A.info(A.keyOf(c)); return top(x.name, x.tier, rank(c)) + cardAbout(A.keyOf(c), c.star || 1, c.lv); }
    if (tip[0] === 'g') { const it = a.gear.find((g) => g.u === Number(item)); return it ? top(G.info(it.g).name, G.info(it.g).tier, stars(it.s)) + gearAbout(it) : ''; }
    const t = thing(item);
    if (!DM.CROPS[item] && A.kindOf(item)) return top(t.name, t.tier, star ? rank({ star: Number(star) || undefined, lv: Number(lv) }) : '') + cardAbout(item, Number(star) || 1, Number(lv) || 1);
    if (G.info(item)) return top(t.name, t.tier, stars(Number(star) || 0)) + gearAbout({ g: item, s: Number(star) || 0, q: 1 });
    const i = G.CRYSTALS.findIndex((c) => 'cr-' + c.id === item), f = DM.FISH[item];
    return `<div class="tip__top"><b>${t.name}</b></div><div class="muted">${i >= 0 ? `Cần ${G.NEED[i]} viên để nâng trang bị từ ${i} lên ${i + 1} sao. Bạn có ${a.cr[item.slice(3)]} viên.` : f ? `Cho pet ăn được ${f.en} năng lượng. Bạn có ${a.fish[item]} con.` : item === 'egg' ? `Cho pet ăn được 60 năng lượng, cũng dùng để nâng cấp pet. Bạn có ${a.egg} quả.` : `Cho gà, pet ăn và dùng để nâng cấp pet. Bạn có ${a.food[item]}.`}</div>`;
  }

  // Tên, hình và màu bậc của mọi loại vật phẩm.
  function thing(item) {
    const G = DM.gear, x = !DM.CROPS[item] && DM.account.kindOf(item) && DM.account.info(item); // 'ngo' là Bắp ngô, con Ngựa luôn kèm độ hiếm
    if (x) return { name: x.name, tier: x.tier, art: `<img src="${x.src}" alt="">` };
    if (G.info(item)) return { name: G.info(item).name, tier: G.info(item).tier, art: gearArt(item) };
    if (Object.hasOwn(DM.FISH, item)) return { name: DM.FISH[item].name, tier: 'Common', art: `<b class="emo">${DM.FISH[item].icon}</b>` };
    if (item === 'egg') return { name: 'Trứng', tier: 'Common', art: '<b class="emo">🥚</b>' };
    if (DM.CROPS[item]) return { name: DM.CROPS[item].name, tier: 'Common', art: `<b class="emo">${DM.CROPS[item].icon}</b>` };
    const c = G.CRYSTALS.find((q) => 'cr-' + q.id === item);
    return { name: 'Tinh thể ' + c.name, tier: 'Common', art: gem(c.id, 40) };
  }
  const statText = (s) => Object.entries(s).filter(([, v]) => v).map(([k, v]) => `${{ hp: '❤️', atk: '⚔️', def: '🛡️', aspd: '⚡', crit: '🎯' }[k] || k}+${num(v, 1)}%`).join(' ');
  // Bảng xác nhận trượt lên từ dưới.
  const sheet = (title, body, ok, { busy = false, off = false, act = 'ok', no = 'close' } = {}) => `<div class="sheet" data-key="sheet"><div class="panel sheet__box rise"><h2>${title}</h2>${body}<div class="sheet__btns"><button class="btn-blue" data-act="${no}">Quay lại</button>${ok ? `<button class="btn-gold" data-act="${act}"${busy || off ? ' disabled' : ''}>${busy ? 'Đang xử lý…' : ok}</button>` : ''}</div></div></div>`;
  const tabs = (act, list, active, cls = '') => `<div class="tabs ${cls}">${list.map(([v, label]) => `<button data-act="${act}" data-arg="${v}" aria-pressed="${v === active}">${label}</button>`).join('')}</div>`;
  const note = (s) => (s.note ? `<div class="panel arena-note${s.bad ? '' : ' is-good'}" role="status" data-key="note-${s.n}">${esc(s.note)}</div>` : '');
  const left = (ms) => { if (ms > 0 && ms < 60e3) return `${Math.ceil(ms / 1000)} giây`; const m = Math.max(0, Math.ceil(ms / 60e3)), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} ngày ${h % 24} giờ` : h ? `${h} giờ ${m % 60} phút` : `${m} phút`; };
  const when = (t) => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  const back = (href = 'dao', label = 'Về đảo') => `<a class="btn-teal btn-teal--small" href="#/${href}">${label}</a>`;
  // Gọi máy chủ một lần mỗi lượt bấm, rồi ghi lời nhắn vào state.
  async function run(ctx, name, body, pick) {
    if (ctx.state.busy) return null;
    ctx.set({ busy: true });
    const r = await DM.net.send(name, body);
    DM.sound.play(r.error ? 'whiff' : 'boon');
    ctx.set((s) => ({ busy: false, n: (s.n || 0) + 1, note: r.error || (typeof r.note === 'string' ? r.note : ''), bad: !!r.error, ...(pick ? pick(r) : {}), lack: r.lack || null, ...(r.lack ? { note: '' } : {}) }));
    return r.error ? null : r;
  }

  return { gearArt, gearAbout, cardAbout, about, farmLines, acts, short, want, places, placeList, lackSheet, stick, gem, thing, statText, sheet, tabs, note, left, when, back, run, stars, esc, num, tierClass, row, balance, header, nav, soundRows, card, buffs, rank, statRow, scroll, skillBar, autoBtn, kitBox };
})();
