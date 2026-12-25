// Danh mục anh hùng và pet dùng chung cho máy chủ và các màn hình.
window.DM = window.DM || {};

DM.BALANCE = 320; // Hub tặng cho tài khoản mới, tiêu được nhưng không rút ra Pi được
DM.STARTER_XU = 60;
DM.HERO_PRICE = 1000;

// Mã thẻ (id) giữ nguyên từ bản cũ để không mất anh hùng của ai: Vân -> Kim, Lam -> Thủy, Nguyệt -> Thổ.
// `beats` là hệ bị khắc. Màu từng hệ nằm trong css/ngu-hanh.css (.tier-kim, ...).
DM.HEROES = [
  { id: 'van', name: 'Kim', old: 'Vân', el: 'Kim', tier: 'kim', beats: 'moc', color: '#FFE9A8', src: 'assets/hero-van.webp', price: DM.HERO_PRICE, about: 'Sát thủ chí mạng, đòn sắc và nhanh' },
  { id: 'moc', name: 'Mộc', old: 'Mộc', el: 'Mộc', tier: 'moc', beats: 'nguyet', color: '#8BE07A', src: 'assets/hero-moc.webp', price: DM.HERO_PRICE, about: 'Bền bỉ, vừa đánh vừa hồi máu' },
  { id: 'lam', name: 'Thủy', old: 'Lam', el: 'Thủy', tier: 'thuy', beats: 'hoa', color: '#6CC8FF', src: 'assets/hero-lam.webp', price: DM.HERO_PRICE, about: 'Khống chế, làm địch ra đòn chậm' },
  { id: 'hoa', name: 'Hỏa', old: 'Hỏa', el: 'Hỏa', tier: 'hoa', beats: 'van', color: '#FF8A3D', src: 'assets/hero-hoa.webp', price: DM.HERO_PRICE, about: 'Sát thương lớn và thiêu đốt' },
  { id: 'nguyet', name: 'Thổ', old: 'Nguyệt', el: 'Thổ', tier: 'tho', beats: 'lam', color: '#E0AE62', src: 'assets/hero-tho.webp', price: DM.HERO_PRICE, about: 'Lì đòn, giảm nửa sát thương sau chiêu' }
];

// kind: giap (12 con giáp), db (đặc biệt), co (pet mùa đầu). `rate` là tỉ lệ (%) ra từ Trứng Bí Ẩn.
const pet = (id, name, tier, kind, price, exp, rate, trait, ext = 'svg') => ({ id, name, tier, kind, src: `assets/pet-${id}.${ext}`, price, exp, rate, trait });
DM.PETS = [
  pet('ty', 'Tý', 'Common', 'giap', 150, 5, 14, 'Tai thính'),
  pet('suu', 'Sửu', 'Common', 'giap', 150, 5, 12, 'Sừng khỏe'),
  pet('dan', 'Dần', 'Epic', 'giap', 1100, 15, 2, 'Vằn hổ'),
  pet('meo-may', 'Mão', 'Common', 'giap', 150, 5, 14, 'Lông mây bồng', 'webp'),
  pet('rong-con', 'Thìn', 'Legacy', 'giap', 8000, 30, 1, 'Cánh rồng vàng', 'webp'),
  pet('ti-ran', 'Tỵ', 'Epic', 'giap', 1100, 15, 2, 'Vảy ngọc'),
  pet('ngo', 'Ngọ', 'Rare', 'giap', 450, 10, 5, 'Bờm gió'),
  pet('mui', 'Mùi', 'Common', 'giap', 150, 5, 12, 'Lông xoăn'),
  pet('than', 'Thân', 'Rare', 'giap', 450, 10, 5, 'Đuôi dài'),
  pet('dau', 'Dậu', 'Common', 'giap', 150, 5, 12, 'Mào đỏ'),
  pet('tuat', 'Tuất', 'Rare', 'giap', 450, 10, 5, 'Mũi thính'),
  pet('hoi', 'Hợi', 'Common', 'giap', 150, 5, 12, 'Mũi hồng'),
  pet('phuong-hoang', 'Phượng Hoàng', 'Legendary', 'db', 3000, 20, 0, 'Lửa tái sinh'),
  pet('dai-bang', 'Đại Bàng', 'Legendary', 'db', 3000, 20, 0, 'Mắt trời cao'),
  pet('lan', 'Lân', 'Legendary', 'db', 3000, 20, 0, 'Sừng cát tường'),
  pet('rua-ngoc', 'Kim Quy', 'Legendary', 'db', 3000, 20, 0, 'Mai ngọc xanh', 'webp'),
  pet('cu-den', 'Cú Đèn', 'Rare', 'co', 450, 10, 3, 'Mắt phát sáng', 'webp'),
  pet('cao-lua', 'Cáo Lửa', 'Epic', 'co', 1100, 15, 1, 'Đuôi rực lửa', 'webp')
];

DM.CROPS = {
  'ca-chua': { name: 'Cà chua', icon: '🍅' }, 'khoai-tay': { name: 'Khoai tây', icon: '🥔' }, ngo: { name: 'Ngô', icon: '🌽' }
};

DM.STARTER_PETS = ['meo-may', 'cu-den']; // pet khóa, tặng kèm anh hùng đầu tiên

DM.byId = (list, id) => list.find((x) => x.id === id);
// Hệ của hero a có khắc hệ của hero b không.
DM.beats = (a, b) => { const h = DM.byId(DM.HEROES, a); return !!h && h.beats === b; };

// Hai acc mạnh nhất để thử: mở ?acc=test1 và ?acc=test2. Chỉ có tác dụng trên máy của mình.
DM.TEST_ACCS = {
  test1: { name: 'Test Một', rating: 2400 },
  test2: { name: 'Test Hai', rating: 2400 }
};
DM.ACC = (() => {
  if (typeof location === 'undefined' || !['localhost', '127.0.0.1', ''].includes(location.hostname)) return null;
  const acc = new URLSearchParams(location.search).get('acc');
  return Object.keys(DM.TEST_ACCS).includes(acc) ? acc : null;
})();
