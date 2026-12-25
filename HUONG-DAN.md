# Đảo Mây: chạy, quản trị và kinh tế

## Chạy

```powershell
node may-chu.js
```

Mở `http://localhost:8787`. Tài khoản thử: `http://localhost:8787/?acc=test1` và `?acc=test2`.

- Dữ liệu ở `du-lieu/nguoi-choi.json`, sổ cái ở `du-lieu/so-cai.jsonl`. Lần chạy đầu của bản mới tự chép dữ liệu cũ sang `du-lieu/nguoi-choi.truoc-ngu-hanh.json` rồi mới nâng cấp.
- Muốn quay lại dữ liệu cũ: tắt máy chủ, đổi tên bản sao lưu đó về `nguoi-choi.json` và dùng lại mã nguồn cũ.
- Mọi con số cân bằng ở `luat/cau-hinh.js`, sửa xong khởi động lại máy chủ.

Kiểm tra tự động (chạy trên bản sao, không đụng dữ liệu thật):

```powershell
node kiem-tra/luat.js
```

```powershell
node kiem-tra/may-chu.js
```

## Quản trị rút Pi

1. Đặt biến môi trường `QUAN_TRI` bằng mã người chơi của quản trị viên (xem ở cuối màn Ví), nhiều người thì cách nhau dấu phẩy. Trên máy local, nếu không đặt thì `test1` là quản trị.
2. Vào Ví, bấm Trang quản trị rút Pi, bấm Nhận lệnh để người khác không chuyển trùng.
3. Tự chuyển Pi trong Pi Wallet, rồi dán mã giao dịch vào nút Đã chuyển Pi. Lúc này H mới bị trừ hẳn.
4. Từ chối thì H trả lại ngay cho người chơi và kèm lý do.

Yêu cầu của test1, test2 luôn gắn nhãn DEMO và chỉ nhận mã dạng `DEMO-0001`. Game không giữ khóa ví và không tự gửi Pi. Mã giao dịch chỉ được kiểm tra định dạng, chưa đối chiếu với blockchain.

## Nguồn vào và nguồn ra

| Tài nguyên | Vào | Ra |
|---|---|---|
| H rút được | Số dư cũ; thưởng tuần, mùa; bán ở Chợ cho người trả bằng H rút được | Rút Pi, đổi sang xu, mua, nâng cấp, phí chợ 10% |
| H tặng (không rút được) | 320 H lúc tạo tài khoản; 5 H lượt tháp đầu ngày qua tầng 5 | Như trên trừ rút Pi. Mua bán ở Chợ thì H tặng vẫn là H tặng |
| xu | Đổi từ H (1:1, một chiều); 1 xu mỗi tầng tháp; bán trứng, lương thực cho người chơi khác; thưởng | Hạt 2 đến 4 xu, gà 10 xu, mở đất và chuồng, phí chợ 30% giảm dần tới 10% |
| Tinh thể | Tháp (15 lượt có đồ mỗi ngày); săn 4, 12, 22 giờ Việt Nam; thưởng | 20 viên mỗi lần nâng sao |
| Lương thực | Vườn, tháp | Gà, pet, lên cấp pet |
| Trứng | Gà ăn no: 8 giờ một quả | Cho pet ăn, lên cấp pet, bán |
| Trang bị | Tháp | Bán từ 2 sao |

Nuôi gà: thức ăn khoảng 5,2 xu mỗi ngày, được 3 trứng (giá gốc 9 xu), lãi khoảng 3,8 xu trước phí chợ. Xu không đổi ngược thành H nên lãi vườn không tạo ra Pi.

## Việc chủ game cần quyết định

- `MUA.H_RUT_DUOC` đang bật: H thưởng tuần và mùa rút được, chủ game trả bằng Pi thật. Tối đa 190 H (1,9 Pi) mỗi tuần và 1.080 H (10,8 Pi) mỗi mùa khi đủ người nhận. Muốn dừng thì đổi thành `false`, thưởng trả từ lúc đó sẽ không rút được. Điều kiện nhận thưởng ở `MUA.NEED` và `MUA.AGE`: tuần cần 5 trận với 3 đối thủ trong 2 ngày, mùa cần 20 trận với 6 đối thủ trong 5 ngày; mỗi đối thủ chỉ tính 3 trận (tuần) hoặc 5 trận (mùa), tài khoản dưới 3 ngày không được nhận và không được tính là đối thủ. Điều kiện này làm gian lận khó hơn chứ không chặn hết, nên vẫn nên xem lại trước khi duyệt rút.
- Game chưa có cách nạp Pi để lấy H.
