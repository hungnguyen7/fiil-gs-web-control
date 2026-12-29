# FIIL GS Web Control

Web app điều khiển tai nghe **FIIL GS / GS Links** (bản nội địa Trung Quốc), hướng tới dùng được trên iPhone.

> Dự án cá nhân, không do FIIL làm, duyệt hay hỗ trợ. Tên "FIIL" thuộc về chủ sở hữu.

## Trạng thái

Điều khiển **FIIL GS Links** qua kênh BLE `FDB3` (ghi `FF17`, nhận `FF18`):

- Xem pin, firmware
- Đổi độ trễ thấp, phím chạm, EQ (15 kiểu có sẵn của FIIL hoặc tự chỉnh 5 dải)

Đã thử với tai thật trên iPhone (Bluefy 3.9.3).

Mỗi lần đổi, trang đọc giá trị cũ, ghi, đọc lại, và trả về giá trị cũ nếu kết quả không đúng. Trang chỉ gửi được ba loại lệnh ghi này. Cài đặt lúc kết nối lần đầu được lưu trong trình duyệt để trả lại khi cần.

Các mẫu dùng dạng gói tin cũ như FIIL GS mới chỉ xem được thông tin qua Bluetooth thường, chưa thử với tai thật.

| Thiết bị | Trình duyệt | Đường kết nối |
|---|---|---|
| iPhone | Bluefy (Safari không hỗ trợ) | Bluetooth LE (chỉ GS Links) |
| Máy tính | Chrome / Edge 117+ | Bluetooth thường (Web Serial) |
| Android | Chrome 138+ | Bluetooth thường (Web Serial) |

## Chạy thử

```bash
npm start   # http://localhost:8000
npm test    # cần Node.js
npm run deploy   # đưa public/ lên Cloudflare, cần `wrangler login` trước
```

Trên điện thoại, trang phải được mở qua HTTPS. Tắt `fiil+` và GS Control trước khi kết nối.

## Nguồn

- Giao thức và dữ liệu kiểm thử: [CallmeLonk/fiil-gs-control](https://github.com/CallmeLonk/fiil-gs-control) (MIT)
- UUID của các kênh BLE, dạng gói tin và dữ liệu kiểm thử của GS Links: [FNKG9527/fiil-headphone-protocol](https://github.com/FNKG9527/fiil-headphone-protocol)
- Lệnh phím chạm: [FNKG9527/FiilPods](https://github.com/FNKG9527/FiilPods); thứ tự phím và cấu trúc EQ: tài liệu AB Mate trong [starry1N/Controller-based-on-AB_Mate](https://github.com/starry1N/Controller-based-on-AB_Mate)

## Giấy phép

[MIT](LICENSE)
