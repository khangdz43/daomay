# Đảo Mây: chạy, quản trị và kinh tế

## Chạy

```powershell
node may-chu.js
```

Mở `http://localhost:8787`. Tài khoản thử: `http://localhost:8787/?acc=test1` và `?acc=test2`. Muốn chơi như người mới tinh: `?acc=moi`, `?acc=moi2`, `?acc=moi3`... (chỉ có tác dụng trên máy của mình).

- Dữ liệu ở `du-lieu/nguoi-choi.json`, sổ cái ở `du-lieu/so-cai.jsonl`. Lần chạy đầu của bản mới tự chép dữ liệu cũ sang `du-lieu/nguoi-choi.truoc-ngu-hanh.json` rồi mới nâng cấp.
- Muốn quay lại dữ liệu cũ: tắt máy chủ, đổi tên bản sao lưu đó về `nguoi-choi.json` và dùng lại mã nguồn cũ.
- Bản làng 3D hạ `test1`, `test2` một lần về 1.500 H, anh hùng cấp 10, pet cấp 5, 1.200 điểm hạng. Trước khi hạ, máy chủ chép dữ liệu sang `du-lieu/nguoi-choi.truoc-ha-cap.json`. Người chơi khác không bị đụng tới.
- Bản độ hiếm nâng cấp dữ liệu một lần nữa, chép dữ liệu cũ sang `du-lieu/nguoi-choi.truoc-do-mac.json` trước khi đổi. Lệnh bán anh hùng còn treo ở Chợ được hủy và trả anh hùng về cho chủ.
- Thế giới và nông trại 3D: kéo vòng tròn góc trái, chạm xuống đất hoặc dùng phím WASD để đi; kéo màn hình để xoay; lại gần tinh thể là tự nhặt; nút 💬 mở khung chat của kênh (giữ 30 câu gần nhất trong 15 phút, chỉ ở bộ nhớ máy chủ). Ở nông trại, đứng gần luống đất, gà, chuồng, ao hay nhà thì nút việc làm được mới hiện ra.
- Làng chia kênh: tới 30 người thì người mới vào kênh kế tiếp, mỗi kênh tối đa 40 người, nhiều nhất 20 kênh (`KENH` trong `luat/cau-hinh.js`). Người chơi bấm nút Kênh để tự đổi. Các kênh cùng chạy trên một máy chủ, giúp mỗi người bớt phải tải và vẽ người khác, chứ không phải nhiều máy dự phòng: máy chủ này tắt thì mọi kênh đều tắt.
- Địa hình làng ở `js/dia-hinh.js`, máy chủ và trình duyệt dùng chung. Mô hình anh hùng ở `js/nhan-vat-3d.js`, con vật ở `js/con-vat-3d.js`, nhà và cây ở `js/mau-3d.js`. Ảnh thẻ `assets/the-*.webp` chụp từ các mô hình đó, nên sửa mô hình thì cần chụp lại.
- Mọi con số cân bằng ở `luat/cau-hinh.js`, sửa xong khởi động lại máy chủ.

Kiểm tra tự động (chạy trên bản sao, không đụng dữ liệu thật):

```powershell
node kiem-tra/luat.js
```

```powershell
node kiem-tra/may-chu.js
```

## Chạy trong HubPi

Web HubPi tự chạy game bằng `hub/chay.js`: đăng nhập bằng vé của HubPi, dữ liệu nằm trong Postgres, đóng nạp và rút vì đang thử nghiệm. Sửa game xong thì chạy `npm run dao-may:build` trong thư mục `frontend` của HubPi.

```powershell
node kiem-tra/hub.js
```

Lệnh trên cần `DATABASE_URL` trỏ tới một database trống.

## Hành trình tân thủ

Bảng bước, quà và mốc mở khóa nằm ở `js/hanh-trinh.js`; luật trao quà và khóa ở `luat/hanh-trinh.js`.

- 18 bước, 4 chương: lên tháp, dựng nông trại, ra thế giới, vững tay. Mỗi bước có quà, nhận một lần, máy chủ tự kiểm.
- Tính năng mở dần: Trang bị (bước 1), Cửa hàng, Mở trứng, Ví (4), Bộ sưu tập (5), Nông trại (6), Chuồng gà (8), Ao cá (11), Nâng nhà, Thế giới, Bạn bè (12), Đấu P2P, Xếp hạng (14), Chợ P2P (15).
- 3 cây, 1 con gà và 1 lứa cá đầu tiên lớn trong 40 giây, sau đó theo giờ bình thường.
- Quà 7 ngày đầu, nghỉ một ngày không mất lượt. Xong Hành trình thì cứ 5 tầng tháp mới có một quà mốc.
- Quà gồm xu, EXP, đồ, tinh thể, nông sản và vé mở trứng. Quà không có H nên không rút ra Pi được.
- Người đã rành bấm "mở hết tính năng"; riêng Chợ P2P vẫn đợi bước 15 để tránh lập tài khoản phụ chuyển quà.
- Tài khoản có từ trước được mở sẵn tất cả. Dữ liệu cũ được chép sang `du-lieu/nguoi-choi.truoc-hanh-trinh.json` trước khi nâng cấp.

## Luật chơi chính

- **Chỉ số**: mỗi anh hùng có máu, sức đánh, thủ, tốc đánh, chí mạng riêng (`HERO` trong `js/pvp.js`). Mỗi cấp tăng 1% máu, sức đánh, thủ và 0,2% tốc đánh, chí mạng, tính trên chỉ số gốc (`GROW`, `GROW_SLOW`). Pet và trang bị chỉ cộng theo %.
- **Trang bị**: chạm vào món đồ để xem rồi bấm Mặc vào hoặc Tháo ra (bấm nhanh 2 lần cũng được). Lên sao 1 tới 5 cần 30, 40, 50, 60, 80 tinh thể đúng màu và 1, 1, 2, 2, 3 món cùng tên, kèm một ít xu (`NEED`, `COPIES`, `UP_XU` trong `js/trang-bi.js`). Món đem ghép sẽ mất.
- **Thiếu đồ**: thiếu món gì cũng hiện bảng chỉ chỗ mua hoặc kiếm (`places` trong `js/ui.js`), nơi chưa mở khóa thì không hiện.
- **Độ khó tháp**: chỉnh ở `foeHp`, `foeHit` đầu `js/battle.js`. Theo mô phỏng một lượt từ tầng 1, để máy tự đánh: cấp 1 chưa có đồ khoảng tầng 65, cấp 25 khoảng tầng 89, cấp 50 khoảng tầng 139, cấp 80 khoảng tầng 179. Bấm tay giỏi lên cao hơn khoảng 40%.
- **Nhiệm vụ ngày**: 16 nhiệm vụ và 3 rương, làm mới lúc 0 giờ Việt Nam. **Sự kiện**: 4 lễ hội xoay vòng, đổi vào thứ Hai, việc đúng chủ đề được nhân 3 điểm, cuối tuần nhân đôi. Bảng ở `js/nhiem-vu.js`. Quà không có H.
- **Dân làng**: nhân vật do máy điều khiển đi lại trong Thế giới (`luat/dan-lang.js`, số lượng ở `DAN` trong `luat/cau-hinh.js`), có hồ sơ và nông trại. Họ không vào Chợ, xếp hạng, ghép trận, giải thưởng và không nhặt tinh thể. Tên giống người chơi mới; đặt `DAN.BAO_HIEU: true` thì tên hiện "Dân làng 1234".

- **Trứng Bí Ẩn**: 200 H, cứ 7 ngày tăng 10 H, trần 600 H, cả máy chủ mở tối đa 60 quả mỗi ngày (`TRUNG` trong `luat/cau-hinh.js`). Tỉ lệ cố định: Phổ biến 50%, Hiếm 28%, Sử thi 15%, Huyền thoại 6%, Thần thoại 1%. Trùng đúng con và độ hiếm thì lên 1 sao, đã 5 sao thì đổi thành 5 tinh thể tím.
- **12 con giáp**: mỗi con có đủ 5 độ hiếm và một lợi ích nông trại riêng, độ hiếm càng cao lợi ích và chỉ số càng lớn (`DM.RARITY`, `DM.FARM` trong `js/data.js`).
- **Quần áo**: 5 bộ, mỗi bộ 7 món, giá 100 tới 1.000 xu, mua ở Cửa hàng. Mặc món nào hiện món đó trên người. Mỗi món có chỉ số đánh và lợi ích nông trại riêng (`js/trang-bi.js`).
- **Tháp Mây**: 11 vùng, 110 tầng có quái riêng (bảng ở `js/thap-tang.js`), trùm ở mỗi tầng thứ 5. Từ tầng 111, 100 tầng này quay lại với cấp cao hơn, nên tháp vẫn không có tầng cuối. Từ tầng 11, nhiều quái có tài riêng (da dày, khiên phép, hút máu, nọc độc…). Lưu tầng cao nhất đã qua, được chọn vào từ tầng 1 tới tầng kế tiếp. Mỗi lượt chỉ quay đồ cho 10 tầng cao nhất. Qua hết mỗi vùng từ tầng 20 tới 110, quà mốc có thêm một món quần áo đúng hệ.
- **5 kỹ năng**: mỗi hệ có 4 kỹ năng hồi theo giây và 1 Tuyệt chiêu, dùng chung cho tháp và P2P. Số liệu ở `SKILLS` trong `js/pvp.js`, lời mô tả tự sinh từ số nên chỉ cần sửa số. Người mới có sẵn kỹ năng đầu và Tuyệt chiêu, qua tầng 1, 2, 3 mở thêm mỗi lần một kỹ năng. P2P luôn đủ 5.
- **Tự đánh**: nút trong trận, máy bấm giúp đỡ, né, kỹ năng; ở tháp còn tự chọn phước lành và đường đi (mở sau khi qua tầng 1). Máy hay lỡ đòn và bấm trễ: trong mô phỏng, tự đánh P2P thắng máy cân sức khoảng 35 đến 50%, bấm tay giỏi khoảng 80%.
- **Nhà**: 10 cấp, giá 40 tới 1.050 xu, mỗi cấp cây, gà, cá nhanh hơn 2%, thu thêm nông sản 3%, trứng nhân đôi 2%.
- **Chợ P2P**: không bán anh hùng. Pet nở từ trứng khóa theo tài khoản, pet mua ở Cửa hàng thì bán được.

## Quản trị rút Pi

1. Đặt biến môi trường `QUAN_TRI` bằng mã người chơi của quản trị viên (xem ở cuối màn Ví), nhiều người thì cách nhau dấu phẩy. Trên máy local, nếu không đặt thì `test1` là quản trị.
2. Vào Ví, bấm Trang quản trị rút Pi, bấm Nhận lệnh để người khác không chuyển trùng.
3. Tự chuyển Pi trong Pi Wallet, rồi dán mã giao dịch vào nút Đã chuyển Pi. Lúc này H mới bị trừ hẳn.
4. Từ chối thì H trả lại ngay cho người chơi và kèm lý do.

Yêu cầu của test1, test2 luôn gắn nhãn DEMO và chỉ nhận mã dạng `DEMO-0001`. Game không giữ khóa ví và không tự gửi Pi. Mã giao dịch chỉ được kiểm tra định dạng, chưa đối chiếu với blockchain.

## Bật nạp bằng Pi

1. Tạo ứng dụng trong Pi Developer Portal (`develop.pi` mở bằng Pi Browser), xác minh tên miền của game và lấy khóa API.
2. Đặt khóa vào biến môi trường `PI_API_KEY` trên máy chủ rồi khởi động lại. Không ghi khóa vào mã nguồn hay đưa lên GitHub. Thử trên Pi Testnet thì đặt thêm `PI_SANDBOX=1`.
3. Người chơi mở game trong Pi Browser, vào Ví, tab Nạp. Tỉ giá: 1 Pi = 100 H = 100 xu.

Máy chủ đối chiếu số Pi, mã đơn, chiều trả và mạng với Pi, chỉ cộng tiền khi Pi xác nhận hoàn tất, và mỗi đơn chỉ cộng một lần. Chưa đặt khóa thì người thường không nạp được; `test1`, `test2` có nút Nạp DEMO, không có Pi thật. Quản trị xem đơn ở tab Nạp của trang quản trị. H nạp vào là H rút được.

## Nguồn vào và nguồn ra

Chỉ anh hùng và Trứng Bí Ẩn tính bằng H, mọi thứ khác tính bằng xu.

**Trong HubPi chỉ có một loại tiền là Hub** (1 xu = 1 Hub, bảng dưới là bản chạy riêng): `A.one()` trong `js/account.js` đưa mọi khoản xu vào Hub và ghi là phần không rút được; xu cũ được gộp một lần (`luat/nang-cap.js`); màn hình đổi chữ "xu" và "H" thành "Hub" qua `DM.page` / `DM.words` (`js/data.js`), nên code màn hình vẫn viết `xu`, `H` như cũ.

| Tài nguyên | Vào | Ra |
|---|---|---|
| H rút được | Số dư cũ; nạp Pi; thưởng tuần, mùa; lệnh Chợ bằng H đăng từ bản cũ | Rút Pi, đổi sang xu, mua anh hùng, mở Trứng Bí Ẩn |
| H tặng (không rút được) | 500 H (và 500 xu) lúc tạo tài khoản; bản thử nghiệm trong HubPi tặng thêm một lần 4.500 H và 4.500 xu cho mọi người (`QUA_THU`), gộp thành 10.000 Hub; 5 H lượt tháp đầu ngày qua tầng 5 | Như trên trừ rút Pi |
| xu | Nạp Pi; đổi từ H (1:1, một chiều); 1 xu mỗi tầng tháp (2 xu từ tầng 21, 3 từ tầng 51, 4 từ tầng 81, 5 từ tầng 101); bán mọi thứ ở Chợ; thưởng | Pet, quần áo, nâng cấp pet và trang bị, hạt 3 đến 5 xu, gà 15 xu, cá giống 5 đến 13 xu, mở đất, chuồng, ao, nâng nhà; phí chợ 10% (pet, trang bị, tinh thể) hoặc 30% giảm dần tới 10% (trứng, lương thực, cá) |
| Tinh thể | Tháp (15 lượt có đồ mỗi ngày); săn 4, 12, 22 giờ Việt Nam; thưởng | 30 tới 80 viên mỗi lần nâng sao |
| Lương thực | Vườn, tháp | Gà, pet, lên cấp pet |
| Trứng | Gà ăn no: 3 giờ một quả | Cho pet ăn, lên cấp pet, bán |
| Cá | Ao: cá rô 1 giờ, cá chép 2 giờ, cá trắm 4 giờ; cho ăn thì nhanh hơn 30% | Cho pet ăn, bán |
| Trang bị | Cửa hàng, tháp | Bán từ 2 sao |

Nuôi gà: thức ăn khoảng 6,9 xu mỗi ngày, được 8 trứng nếu nhặt đều (giá gốc 16 xu), lãi khoảng 9 xu trước phí chợ. Cây lớn trong 20, 40, 60 phút. Xu không đổi ngược thành H nên lãi vườn không tạo ra Pi.

## Việc chủ game cần quyết định

- `MUA.H_RUT_DUOC` đang bật: H thưởng tuần và mùa rút được, chủ game trả bằng Pi thật. Tối đa 190 H (1,9 Pi) mỗi tuần và 1.080 H (10,8 Pi) mỗi mùa khi đủ người nhận. Muốn dừng thì đổi thành `false`, thưởng trả từ lúc đó sẽ không rút được. Điều kiện nhận thưởng ở `MUA.NEED` và `MUA.AGE`: tuần cần 5 trận với 3 đối thủ trong 2 ngày, mùa cần 20 trận với 6 đối thủ trong 5 ngày; mỗi đối thủ chỉ tính 3 trận (tuần) hoặc 5 trận (mùa), tài khoản dưới 3 ngày không được nhận và không được tính là đối thủ. Điều kiện này làm gian lận khó hơn chứ không chặn hết, nên vẫn nên xem lại trước khi duyệt rút.
- Nạp Pi đã viết theo tài liệu chính thức nhưng chưa chạy với Pi thật. Nên thử trọn một lần trên Pi Testnet trước khi mở cho người chơi.

## Giao diện, chỉ dẫn và nhạc

- `css/tuoi-sang.css` nạp sau cùng, giữ lớp màu sáng và các khối mới. Sửa vẻ ngoài thì sửa ở đây trước.
- Màn Đảo luôn hiện đủ 4 nơi để chơi và 5 mục thanh dưới. Nơi chưa mở có ổ khóa, bấm vào có bảng nói cách mở và nút "Mở ngay" (`lockSheet` trong `js/dan-duong.js`, gọi `jr` / `all`); riêng Chợ P2P phải làm đủ việc. Việc đang làm nằm đầu màn Nhiệm vụ, thanh "Việc của bạn" (`guide`) nhắc ở các màn khác.
- Nút Thêm ở màn Đảo chứa Xếp hạng, Hành trình, công tắc nhạc nền, tiếng động và phần Cách chơi.
- Nhạc nền là các file MP3 trong `assets/nhac` (CC0, nguồn ở `NGUON.txt`). `js/sound-themes.js` ghi tên bài và mỗi nơi phát nhóm bài nào; thêm bài mới thì bỏ file vào thư mục và thêm một dòng ở đó. Người chơi đổi bài bằng nút Đổi bài trong Thêm hoặc bảng Tạm dừng.
