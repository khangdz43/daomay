// Tháp Mây: 11 vùng, mỗi vùng 10 tầng, trùm ở tầng thứ 5 và thứ 10 của vùng. Tầng 1 tới 110 đều có quái riêng.
// Qua tầng 110 thì 100 tầng ở trên quay lại với cấp cao hơn, nên tháp vẫn không có tầng cuối.
(() => {
  // Tài riêng của quái, để mỗi tầng phải đánh một kiểu. battle.js đọc các mã này.
  const TRAITS = {
    giap: { icon: '🛡️', name: 'Da dày', text: 'Đòn thường và pet yếu đi 25%, hãy dùng kỹ năng' },
    nhanh: { icon: '⚡', name: 'Nhanh nhẹn', text: 'Ra đòn nhanh hơn, nhưng nhẹ hơn' },
    nang: { icon: '🔨', name: 'Nặng đòn', text: 'Đòn đau hơn 30%, nhưng nghỉ lâu hơn' },
    hut: { icon: '🩸', name: 'Hút máu', text: 'Đánh trúng bạn thì hồi 4% máu' },
    doc: { icon: '☠️', name: 'Nọc độc', text: 'Đánh trúng làm bạn mất máu dần 4 giây' },
    khien: { icon: '🔮', name: 'Khiên phép', text: 'Có lớp khiên phải phá trước' },
    dien: { icon: '💢', name: 'Hóa điên', text: 'Gần hết máu thì ra đòn dồn dập' },
    gai: { icon: '🌵', name: 'Gai nhọn', text: 'Đỡ không Hoàn hảo vẫn mất nhiều máu' }
  };
  const ART = { nam: 'foe-nam-doc', da: 'foe-nguoi-da', ca: 'foe-ca-voi-bao', doi: 'quai-doi', cua: 'quai-cua', ma: 'quai-ma', cay: 'quai-cay', xuong: 'quai-xuong', nhen: 'quai-nhen', nhot: 'quai-nhot', ho: 'quai-ho', dieu: 'quai-dieu', rong: 'quai-rong' };
  // Mỗi quái: tên | hệ | dáng | xoay màu | tài riêng
  const Z = (id, name, el, hue, tint, air, foes) => ({ id, name, el, hue, tint, air, foes: foes.trim().split('\n').map((row, i) => { const [n, e, art, h, trait] = row.split('|').map((x) => x.trim()); return { name: n, el: e, art, src: ART[art], hue: Number(h), ...(trait ? { trait } : {}), ...(i % 5 === 4 ? { boss: true } : {}) }; }) });
  const ZONES = [
    Z('chan', 'Chân Tháp', 'moc', 0, '', '', `
      Nấm Độc|moc|nam|0
      Người Đá|nguyet|da|0
      Nấm Lửa|hoa|nam|85
      Người Đá Rêu|moc|da|260
      Người Đá Cổ|nguyet|da|150
      Nấm Băng|lam|nam|270
      Người Đá Tím|van|da|60
      Nấm Độc Già|moc|nam|180
      Người Đá Dung Nham|hoa|da|170
      Cá Voi Bão|lam|ca|0`),
    Z('rung', 'Rừng Sương', 'moc', -110, 'rgba(8,60,40,.34)', 'la', `
      Dơi Lá|moc|doi|210|nhanh
      Nhớt Rêu|moc|nhot|0
      Cây Ma Non|moc|cay|0|giap
      Nhện Rừng|moc|nhen|230|doc
      Cây Ma Trăm Tuổi|moc|cay|320|gai
      Nấm Sương|lam|nam|300|khien
      Ma Lá|moc|ma|300|hut
      Dơi Quả Đỏ|hoa|doi|90|nhanh
      Nhện Gỗ Mục|nguyet|nhen|150|doc
      Thần Cây Sương|moc|cay|60|hut`),
    Z('dam', 'Đầm Nước Sâu', 'lam', -65, 'rgba(6,46,86,.36)', 'mua', `
      Cua Bùn|nguyet|cua|30|giap
      Nhớt Nước|lam|nhot|100|khien
      Ma Đầm|lam|ma|0|hut
      Cua Ngọc|moc|cua|150|gai
      Vua Cua Khổng Lồ|lam|cua|200|giap
      Dơi Nước|lam|doi|320|nhanh
      Nấm Đầm|moc|nam|210|doc
      Rồng Nước Con|lam|rong|30
      Cua Lửa|hoa|cua|0|dien
      Cá Voi Đầm Sâu|lam|ca|150|nang`),
    Z('hang', 'Hang Đá Tối', 'nguyet', 130, 'rgba(48,30,12,.42)', 'bui', `
      Dơi Hang|nguyet|doi|150|nhanh
      Người Đá Vụn|nguyet|da|40|nang
      Nhện Hang|nguyet|nhen|180|doc
      Xương Thợ Mỏ|van|xuong|30
      Người Đá Kim Cương|van|da|300|khien
      Nhớt Bùn|nguyet|nhot|310|giap
      Dơi Máu|hoa|doi|80|hut
      Nhện Pha Lê|van|nhen|300|khien
      Người Đá Hắc Ín|nguyet|da|200|nang
      Vua Nhện Hang|nguyet|nhen|60|doc`),
    Z('lua', 'Núi Lửa', 'hoa', 100, 'rgba(110,24,6,.36)', 'tro', `
      Nhớt Dung Nham|hoa|nhot|280|dien
      Dơi Than Hồng|hoa|doi|110|nhanh
      Cua Dung Nham|hoa|cua|10|giap
      Xương Cháy|hoa|xuong|0|dien
      Người Đá Núi Lửa|hoa|da|140|nang
      Nấm Tro|nguyet|nam|60|doc
      Chim Lửa Dại|hoa|dieu|180|nhanh
      Ma Lửa|hoa|ma|190|hut
      Cây Cháy|moc|cay|290|gai
      Rồng Lửa|hoa|rong|210|dien`),
    Z('kim', 'Thành Vàng Bỏ Hoang', 'van', 140, 'rgba(84,60,8,.3)', 'vang', `
      Xương Lính Gác|van|xuong|0
      Hộ Vệ Đồng|van|ho|160|giap
      Nhớt Vàng|van|nhot|320|khien
      Chim Sắt|van|dieu|330|nhanh
      Hộ Vệ Hoàng Kim|van|ho|0|khien
      Nhện Dây Thép|van|nhen|330|gai
      Xương Cung Thủ|hoa|xuong|60|nhanh
      Ma Kho Báu|van|ma|230|hut
      Hộ Vệ Thép Đen|nguyet|ho|60|nang
      Tướng Quân Bất Tử|van|ho|200|dien`),
    Z('dem', 'Nghĩa Địa Đêm', 'nguyet', -15, 'rgba(24,6,58,.46)', 'suong', `
      Ma Lang Thang|lam|ma|60
      Xương Ngủ Vùi|nguyet|xuong|200|giap
      Dơi Trăng|van|doi|270|hut
      Cây Treo Cổ|moc|cay|200|gai
      Chúa Tể Xương|nguyet|xuong|270|dien
      Nhện Góa Phụ|hoa|nhen|100|doc
      Nhớt Tím|moc|nhot|180|khien
      Hộ Vệ Mộ Cổ|nguyet|ho|100|nang
      Ma Khóc|lam|ma|120|hut
      Nữ Hoàng Hồn Ma|lam|ma|270|khien`),
    Z('bang', 'Đỉnh Băng', 'lam', -50, 'rgba(120,180,230,.2)', 'tuyet', `
      Nhớt Tuyết|lam|nhot|120|giap
      Cua Băng|lam|cua|190|gai
      Dơi Sương Giá|lam|doi|300|nhanh
      Người Đá Băng|lam|da|330|khien
      Khổng Lồ Tuyết|lam|da|320|nang
      Chim Bão Tuyết|lam|dieu|0|nhanh
      Xương Đóng Băng|lam|xuong|160|giap
      Nhện Băng|lam|nhen|330|doc
      Ma Gió Bấc|van|ma|20|hut
      Rồng Băng|lam|rong|50|khien`),
    Z('vuc', 'Vực Dung Nham', 'hoa', 120, 'rgba(120,10,20,.42)', 'tro', `
      Rồng Lửa Con|hoa|rong|190|dien
      Cua Hỏa Ngục|hoa|cua|340|gai
      Hộ Vệ Lửa|hoa|ho|150|nang
      Dơi Quỷ|hoa|doi|60|hut
      Quỷ Đá Dung Nham|hoa|da|120|dien
      Nhớt Sôi|hoa|nhot|260|doc
      Xương Quỷ|hoa|xuong|330|nhanh
      Cây Than|nguyet|cay|250|giap
      Chim Diêm Vương|hoa|dieu|150|dien
      Rồng Hỏa Ngục|hoa|rong|160|nang`),
    Z('sam', 'Cung Sấm Sét', 'van', -35, 'rgba(20,24,84,.44)', 'set', `
      Chim Sấm|van|dieu|30|nhanh
      Hộ Vệ Sét|van|ho|320|khien
      Nhớt Điện|van|nhot|330|gai
      Ma Bão|lam|ma|40|hut
      Vua Chim Sấm|van|dieu|300|nhanh
      Nhện Sét|van|nhen|0|doc
      Xương Lôi Tướng|van|xuong|120|dien
      Người Đá Sấm|nguyet|da|250|nang
      Rồng Sét Con|van|rong|80|nhanh
      Cá Voi Lôi Thần|lam|ca|60|dien`),
    Z('troi', 'Đỉnh Trời', 'van', 40, 'rgba(50,20,90,.26)', 'sao', `
      Hộ Vệ Cổng Trời|van|ho|0|khien
      Chim Thiên Đường|hoa|dieu|210|nhanh
      Ma Sao|lam|ma|100|hut
      Nhớt Ngân Hà|van|nhot|210|khien
      Hộ Vệ Cầu Vồng|moc|ho|250|gai
      Xương Tiên Nhân|van|xuong|180|dien
      Cây Bàn Đào|moc|cay|330|giap
      Nhện Dệt Mây|lam|nhen|280|doc
      Rồng Mây Trắng|lam|rong|20|nang
      Rồng Mây Tổ|van|rong|250|dien`)
  ];
  const SIZE = 10, LAST = ZONES.length * SIZE; // tầng cuối có quái riêng
  // floor đếm từ 0. lap: số vòng đã quay lại sau tầng 110.
  const at = (floor) => { const i = floor < LAST ? floor : SIZE + ((floor - LAST) % (LAST - SIZE)); return { zone: ZONES[Math.floor(i / SIZE)], i: i % SIZE, lap: floor < LAST ? 0 : 1 + Math.floor((floor - LAST) / (LAST - SIZE)) }; };
  const foeAt = (floor) => { const q = at(floor), f = q.zone.foes[q.i]; return q.lap ? { ...f, name: `${f.name} +${q.lap}`, hue: (f.hue + q.lap * 47) % 360 } : f; };
  const pic = (src) => `assets/${src}.${src.startsWith('quai-') ? 'svg' : 'webp'}`;

  const api = { TRAITS, ART, ZONES, SIZE, LAST, at, zoneAt: (floor) => at(floor).zone, foeAt, pic };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.tang = api;
})();
