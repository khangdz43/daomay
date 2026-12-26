// Danh mục anh hùng và pet dùng chung cho máy chủ và các màn hình.
window.DM = window.DM || {};

// Chạy trong HubPi: đăng nhập bằng tài khoản HubPi, đang thử nghiệm nên đóng nạp và rút.
DM.HUB = typeof location !== 'undefined' && location.pathname.startsWith('/dao-may/');

// Trong HubPi chỉ có một loại tiền là Hub: xu được tính và ghi thành Hub (1 xu = 1 Hub). Bản chạy riêng vẫn có H và xu.
// words đổi chữ trong một câu, page đổi trong HTML: chỉ phần chữ và nhãn đọc, không đụng tên lớp CSS. Chữ người chơi gõ đi qua esc nên giữ nguyên.
DM.words = (t) => (DM.HUB && typeof t === 'string' ? t.replace(/(^|[^\p{L}\p{N}])(xu|Xu|H)(?![\p{L}\p{N}])/gu, '$1Hub') : t);
DM.page = (html) => (DM.HUB ? html.replace(/>[^<]+/g, DM.words).replace(/(aria-label|title)="[^"]*"/g, DM.words) : html);

DM.BALANCE = 500; // Hub tặng cho tài khoản mới, tiêu được nhưng không rút ra Pi được
DM.STARTER_XU = 500;
DM.HUB_PER_PI = 100; // 1 Pi = 100 H = 100 xu
DM.HERO_PRICE = 1000; // chỉ anh hùng và Trứng Bí Ẩn tính bằng H, mọi thứ khác bằng xu

// Mã thẻ (id) giữ nguyên từ bản cũ để không mất anh hùng của ai: Vân -> Kim, Lam -> Thủy, Nguyệt -> Thổ.
// `beats` là hệ bị khắc. Màu từng hệ nằm trong css/ngu-hanh.css (.tier-kim, ...).
// Ảnh thẻ (assets/the-*.webp) chụp từ mô hình trong js/nhan-vat-3d.js và js/con-vat-3d.js.
DM.HEROES = [
  { id: 'van', name: 'Kim', old: 'Vân', el: 'Kim', tier: 'kim', beats: 'moc', color: '#FFE9A8', src: 'assets/the-van.webp', price: DM.HERO_PRICE, about: 'Chí mạng cao nhất, đòn sắc và nhanh' },
  { id: 'moc', name: 'Mộc', old: 'Mộc', el: 'Mộc', tier: 'moc', beats: 'nguyet', color: '#8BE07A', src: 'assets/the-moc.webp', price: DM.HERO_PRICE, about: 'Máu dày, vừa đánh vừa hồi máu' },
  { id: 'lam', name: 'Thủy', old: 'Lam', el: 'Thủy', tier: 'thuy', beats: 'hoa', color: '#6CC8FF', src: 'assets/the-lam.webp', price: DM.HERO_PRICE, about: 'Khống chế, làm địch ra đòn chậm' },
  { id: 'hoa', name: 'Hỏa', old: 'Hỏa', el: 'Hỏa', tier: 'hoa', beats: 'van', color: '#FF8A3D', src: 'assets/the-hoa.webp', price: DM.HERO_PRICE, about: 'Đánh đau nhất và thiêu đốt, máu mỏng' },
  { id: 'nguyet', name: 'Thổ', old: 'Nguyệt', el: 'Thổ', tier: 'tho', beats: 'lam', color: '#E0AE62', src: 'assets/the-nguyet.webp', price: DM.HERO_PRICE, about: 'Máu và thủ cao nhất, giảm nửa sát thương sau chiêu' }
];

// Độ hiếm. id giữ nguyên từ bản cũ vì đã nằm trong dữ liệu và tên lớp CSS.
// rate: tỉ lệ (%) cố định khi mở Trứng Bí Ẩn. k: hệ số chỉ số chiến đấu. farm: hệ số lợi ích nông trại. price: xu. exp: % EXP thêm ở tháp.
DM.RARITY = [
  { id: 'Common', name: 'Phổ biến', rate: 50, k: 1, farm: 1, price: 180, exp: 5 },
  { id: 'Rare', name: 'Hiếm', rate: 28, k: 1.25, farm: 1.5, price: 550, exp: 10 },
  { id: 'Epic', name: 'Sử thi', rate: 15, k: 1.55, farm: 2, price: 1300, exp: 15 },
  { id: 'Legendary', name: 'Huyền thoại', rate: 6, k: 1.9, farm: 3, price: 3600, exp: 20 },
  { id: 'Legacy', name: 'Thần thoại', rate: 1, k: 2.4, farm: 4, price: 9500, exp: 30 }
];
DM.rarity = (id) => DM.RARITY.find((x) => x.id === id);
DM.tierName = (id) => (DM.rarity(id) || { name: id }).name;

// Lợi ích nông trại. max: tổng cộng mọi nguồn (pet, đồ mặc, nhà) không vượt quá số này.
DM.FARM = {
  time: { icon: '🌱', name: 'Cây lớn nhanh hơn', max: 50 }, crop: { icon: '🧺', name: 'Cơ hội thu thêm 1 nông sản', max: 80 }, seed: { icon: '💰', name: 'Giảm giá hạt giống', max: 50 }, back: { icon: '♻️', name: 'Cơ hội giữ lại hạt khi trồng', max: 60 },
  lay: { icon: '🐔', name: 'Gà đẻ nhanh hơn', max: 50 }, egg: { icon: '🥚', name: 'Cơ hội trứng nhân đôi', max: 60 }, feed: { icon: '🌽', name: 'Cơ hội cho gà ăn không tốn', max: 60 }, guard: { icon: '🛡️', name: 'Gà chịu đói lâu hơn', max: 100 },
  fish: { icon: '🐟', name: 'Cá lớn nhanh hơn', max: 50 }, catch: { icon: '🎣', name: 'Cơ hội vớt được 2 con', max: 60 }, cost: { icon: '🔨', name: 'Giảm giá mở đất, chuồng, ao, nhà', max: 40 }
};
DM.farmText = (f) => Object.entries(f || {}).filter(([, v]) => v).map(([k, v]) => `${DM.FARM[k].icon} ${DM.FARM[k].name} ${(Math.round(v * 10) / 10).toLocaleString('vi-VN')}%`);

// Tên pet dùng tiếng Việt thuần. Mã (id) giữ nguyên nên không mất pet của ai.
// kind: giap (12 con giáp), db (đặc biệt), co (pet mùa đầu), moi (đợt mới). Con giáp có đủ 5 độ hiếm, độ hiếm nằm trên từng thẻ (`r`);
// `tier` ở đây là độ hiếm của thẻ đời cũ chưa ghi `r`. farm: [lợi ích nông trại riêng, % ở bậc Phổ biến].
const pet = (id, name, tier, kind, trait, farm) => ({ id, name, tier, kind, src: `assets/the-${id}.webp`, price: DM.rarity(tier).price, exp: DM.rarity(tier).exp, trait, farm });
DM.PETS = [
  pet('ty', 'Chuột', 'Common', 'giap', 'Tai thính', ['seed', 6]),
  pet('suu', 'Trâu', 'Common', 'giap', 'Sừng khỏe', ['time', 4]),
  pet('dan', 'Cọp', 'Epic', 'giap', 'Vằn hổ', ['guard', 12]),
  pet('meo-may', 'Mèo', 'Common', 'giap', 'Lông mây bồng', ['catch', 6]),
  pet('rong-con', 'Rồng', 'Legacy', 'giap', 'Cánh rồng vàng', ['all', 1.5]),
  pet('ti-ran', 'Rắn', 'Epic', 'giap', 'Vảy ngọc', ['back', 7]),
  pet('ngo', 'Ngựa', 'Rare', 'giap', 'Bờm gió', ['cost', 5]),
  pet('mui', 'Dê', 'Common', 'giap', 'Lông xoăn', ['feed', 7]),
  pet('than', 'Khỉ', 'Rare', 'giap', 'Đuôi dài', ['crop', 8]),
  pet('dau', 'Gà', 'Common', 'giap', 'Mào đỏ', ['lay', 4]),
  pet('tuat', 'Chó', 'Rare', 'giap', 'Mũi thính', ['egg', 6]),
  pet('hoi', 'Lợn', 'Common', 'giap', 'Mũi hồng', ['fish', 4]),
  pet('phuong-hoang', 'Chim Lửa', 'Legendary', 'db', 'Lửa tái sinh'),
  pet('dai-bang', 'Diều Hâu', 'Legendary', 'db', 'Mắt trời cao'),
  pet('lan', 'Nghê', 'Legendary', 'db', 'Sừng cát tường'),
  pet('rua-ngoc', 'Rùa', 'Legendary', 'db', 'Mai ngọc xanh'),
  pet('cu-den', 'Cú Đèn', 'Rare', 'co', 'Mắt phát sáng'),
  pet('cao-lua', 'Cáo Lửa', 'Epic', 'co', 'Đuôi rực lửa'),
  pet('tho', 'Thỏ Ngọc', 'Rare', 'moi', 'Tai dài', ['crop', 6]),
  pet('gau-truc', 'Gấu Trúc', 'Epic', 'moi', 'Bụng tròn', ['feed', 7]),
  pet('huou-sao', 'Hươu Sao', 'Epic', 'moi', 'Sừng nhánh', ['time', 4]),
  pet('soi-tuyet', 'Sói Tuyết', 'Legendary', 'moi', 'Lông bạc', ['guard', 10]),
  pet('su-tu', 'Sư Tử', 'Legendary', 'moi', 'Bờm vàng', ['egg', 6]),
  pet('ky-lan', 'Kỳ Lân', 'Legacy', 'moi', 'Một sừng', ['all', 1.2])
];

DM.CROPS = {
  'ca-chua': { name: 'Cà chua', icon: '🍅' }, 'khoai-tay': { name: 'Khoai tây', icon: '🥔' }, ngo: { name: 'Ngô', icon: '🌽' }
};

// Cá nuôi trong ao: thả giống, đợi lớn rồi vớt. `en`: năng lượng khi cho pet ăn, `bond`: thân mật cộng thêm.
DM.FISH = {
  ro: { name: 'Cá rô', icon: '🐟', en: 40, bond: 1, color: '#7C8F4A' }, chep: { name: 'Cá chép', icon: '🐠', en: 70, bond: 2, color: '#F07A2C' }, tram: { name: 'Cá trắm', icon: '🐋', en: 100, bond: 4, color: '#5F7F9C' }
};

DM.STARTER_PETS = ['meo-may', 'cu-den']; // pet khóa, tặng kèm anh hùng đầu tiên

DM.byId = (list, id) => list.find((x) => x.id === id);
// Hệ của hero a có khắc hệ của hero b không.
DM.beats = (a, b) => { const h = DM.byId(DM.HEROES, a); return !!h && h.beats === b; };

// Hai acc để thử, sức ngang người chơi mới được vài ngày: mở ?acc=test1 và ?acc=test2. Chỉ có tác dụng trên máy của mình.
DM.TEST_ACCS = {
  test1: { name: 'Test Một', rating: 1200 },
  test2: { name: 'Test Hai', rating: 1200 }
};
// ?acc=moi (hoặc moi2, moi3...): chơi thử như người mới tinh, mỗi tên là một tài khoản riêng. Chỉ có tác dụng trên máy của mình.
DM.MOI = (() => {
  if (typeof location === 'undefined' || !['localhost', '127.0.0.1'].includes(location.hostname)) return '';
  const acc = new URLSearchParams(location.search).get('acc') || '';
  return /^moi\d{0,4}$/.test(acc) ? acc : '';
})();
DM.ACC = (() => {
  if (typeof location === 'undefined' || !['localhost', '127.0.0.1', ''].includes(location.hostname)) return null;
  const acc = new URLSearchParams(location.search).get('acc');
  return Object.keys(DM.TEST_ACCS).includes(acc) ? acc : null;
})();
