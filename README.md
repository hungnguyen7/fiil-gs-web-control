# FIIL GS Web Control

Web app điều khiển tai nghe **FIIL GS / GS Links** (bản nội địa Trung Quốc), hướng tới dùng được trên iPhone.

> Dự án cá nhân, không do FIIL làm, duyệt hay hỗ trợ. Tên "FIIL" thuộc về chủ sở hữu.

## Trạng thái

Mới là **trang dò thử, chỉ đọc**: tìm kênh Bluetooth LE và thử đọc pin, mẫu tai, firmware, EQ đang dùng. Trang không gửi lệnh thay đổi cài đặt.

Đã quét được **FIIL GS Links** bằng nRF Connect: tai có kênh BLE `FDB3` (ghi `FF17`, nhận `FF18`). Trang đã đọc được tên, firmware, pin và EQ từ GS Links thật trên iPhone (Bluefy 3.9.3). Nút Bluetooth thường (Web Serial) chưa thử với tai thật; script trên máy tính thì đã đọc được qua đường này.

| Thiết bị | Trình duyệt | Đường kết nối |
|---|---|---|
| iPhone | Bluefy (Safari không hỗ trợ) | Bluetooth LE (GS Links; chưa rõ FIIL GS có nhận lệnh không) |
| Máy tính | Chrome / Edge 117+ | Bluetooth thường (Web Serial) |
| Android | Chrome 138+ | Bluetooth thường (Web Serial) |

## Chạy thử

```bash
npm start   # http://localhost:8000
npm test    # cần Node.js
```

Trên điện thoại, trang phải được mở qua HTTPS. Tắt `fiil+` và GS Control trước khi kết nối.

## Nguồn

- Giao thức và dữ liệu kiểm thử: [CallmeLonk/fiil-gs-control](https://github.com/CallmeLonk/fiil-gs-control) (MIT)
- UUID của các kênh BLE, dạng gói tin và dữ liệu kiểm thử của GS Links: [FNKG9527/fiil-headphone-protocol](https://github.com/FNKG9527/fiil-headphone-protocol)

## Giấy phép

[MIT](LICENSE)
