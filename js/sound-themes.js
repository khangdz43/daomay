// Nhạc nền: file trong assets/nhac (giấy phép CC0, nguồn ở assets/nhac/NGUON.txt). sound.js phát.
// DM.SONGS: tên file -> tên hiện trong game. DM.THEMES: mỗi nơi có vài bài, hết bài này sang bài kia.
DM.SONGS = {
  'que-nha': 'Quê nhà', 'lang-may': 'Làng mây', 'bo-nang': 'Bờ nắng', 'mua-he': 'Mùa hè năm ấy', 'dong-co': 'Đồng cỏ', 'dao-nhiet-doi': 'Đảo nhiệt đới', 'ngay-yen-binh': 'Ngày yên bình',
  'dem-thao-nguyen': 'Đêm thảo nguyên', 'thoi-gian-ngung': 'Thời gian ngừng trôi', 'phien-cho': 'Phiên chợ', 'ban-tho-au': 'Bạn thơ ấu', 'san-sang': 'Sẵn sàng', 'tien-quan': 'Tiến quân', 'phu-thuy': 'Phù thủy'
};
DM.THEMES = {
  dao: ['que-nha', 'lang-may', 'mua-he', 'bo-nang'],
  vuon: ['dong-co', 'dao-nhiet-doi', 'ngay-yen-binh'],
  thap: ['dem-thao-nguyen', 'thoi-gian-ngung'],
  cho: ['phien-cho', 'bo-nang'],
  hop: ['ban-tho-au', 'mua-he'],
  fight: ['san-sang', 'tien-quan'],
  boss: ['phu-thuy'],
  duel: ['tien-quan', 'san-sang']
};
// Màn nào phát nhóm nào; không ghi thì dùng nhóm của Đảo, nên chuyển qua lại Đội hình, Trang bị… nhạc không bị ngắt.
DM.TUNE = { 'ban-do': 'vuon', vuon: 'vuon', 'leo-thap': 'thap', 'dau-truong': 'thap', 'cua-hang': 'cho', 'cho-p2p': 'cho', 'mo-trung': 'hop', 'lai-pet': 'hop', fight: 'fight', boss: 'boss', duel: 'duel' };
