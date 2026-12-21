# Đảo Bình Minh

Game sinh tồn 2.5D trên trình duyệt, sử dụng Three.js, TypeScript và Vite. Bạn điều khiển Cáo trên đảo 180 × 90 ô với 49 bot. Duo và Team 4 hiện chỉ có giao diện chọn chế độ. Game chạy cục bộ, chưa hỗ trợ ghép đội trực tuyến.

![Màn hình chính](Images/Lobby.jpg)

## Chơi offline

Tải và giải nén toàn bộ dự án, sau đó mở [index.html](index.html) bằng Chrome hoặc Edge. Không cần cài Node.js để chơi. Nhấn **Chơi ngay** để vào trận.

## Thư mục dự án

- **Game** chứa mã nguồn, cấu hình, tài nguyên và kiểm thử.
- **GitHub** chứa [Push GitHub.cmd](GitHub/Push%20GitHub.cmd). Nhấp đúp để kiểm thử, build, commit và push lên nhánh main của phudepzai-coder/gamesothu.
- **Images** chứa ảnh giao diện.
- **Run Game** chứa bản chơi offline.
- **Archive** chỉ lưu trên máy, gồm các bản cũ và tệp thử nghiệm.

## Phát triển

Dùng Node.js 22.12 trở lên và npm. Chạy các lệnh sau từ thư mục gốc.

```sh
cd Game
npm ci
npm run dev
```

- `npm test` kiểm tra vũ khí, vật phẩm, bot và bụi ẩn nấp.
- `npm run build` kiểm tra TypeScript, tạo thư mục `dist/` và cập nhật bản offline trong `../Run Game/`. Khi sửa mã nguồn, hãy build lại và commit bản offline cùng thay đổi.
- `node generate-map.js` tạo lại bản đồ và ghi đè `map.txt`. Sao lưu trước nếu đã sửa bản đồ thủ công.

## Điều khiển và luật chơi

Nhấp phải lên vật phẩm, đứng yên khoảng 0,87 giây tại tâm. Nội tại Cáo tăng 75% tốc độ nhặt vũ khí và hộp máu. Nhận sát thương hoặc di chuyển sẽ ngắt quá trình nhặt. Q/W/E dùng vũ khí theo hướng chuột. R lướt, S dừng, Y khóa camera, V đổi thời tiết. Mỗi loại vũ khí chỉ được nhặt một lần. Mỗi lượt chơi dùng tối đa 2 hộp máu, kể cả sau khi hồi sinh.

Có 45 vũ khí ngoài trời lúc bắt đầu, thêm 1 mỗi 4 giây đến 65. Mỗi nhà có một vật phẩm, hồi lại sau 30 giây. Hộp máu cộng 50 HP, tối đa 100. Khi đầy máu, hộp ở lại trên đất.

49 villager canh giữ các vùng quanh điểm xuất phát, truy đuổi và tấn công người chơi trong phạm vi 10 ô. Mỗi bot bị hạ rơi vũ khí đang cầm và một hộp máu. Người chơi hết máu hồi sinh ở điểm đầu, giữ vũ khí. Bot không hồi sinh trong lượt chơi.

T bật hoặc tắt chế độ thử, tạm dừng AI. 1 Bom, 2 Shotgun, 3 Cung, 4 Hộp máu. G tạo bia, H trừ 1 HP.

Bụi cỏ ẩn nhân vật trước đối thủ cách hơn 2 ô. Dùng vũ khí làm lộ vị trí trong 3 giây. Chạy node test-bush.mjs để kiểm tra.

Chọn Chơi ngay để vào trận. Esc mở menu và tạm dừng. Xu, ngọc, rương và màu vòng chân lưu trong trình duyệt trên máy.


