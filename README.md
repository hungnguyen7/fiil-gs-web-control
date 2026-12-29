# FIIL GS Web Control

Web app điều khiển tai nghe **FIIL GS** (bản nội địa Trung Quốc), hướng tới dùng được trên iPhone.

> Dự án cá nhân, không do FIIL làm, duyệt hay hỗ trợ. Tên "FIIL" thuộc về chủ sở hữu.

## Trạng thái

Mới là **trang dò thử, chỉ đọc**: tìm kênh Bluetooth LE và thử đọc pin, mẫu tai, firmware, EQ đang dùng. Trang không gửi lệnh thay đổi cài đặt. Chưa được thử trên tai nghe thật.

| Thiết bị | Trình duyệt | Đường kết nối |
|---|---|---|
| iPhone | Bluefy (Safari không hỗ trợ) | Bluetooth LE, chưa rõ FIIL GS có nhận lệnh không |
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
- UUID của các kênh BLE: [FNKG9527/fiil-headphone-protocol](https://github.com/FNKG9527/fiil-headphone-protocol)

## Giấy phép

[MIT](LICENSE)
