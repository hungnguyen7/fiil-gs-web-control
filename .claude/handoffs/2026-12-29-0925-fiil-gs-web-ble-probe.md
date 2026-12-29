# Handoff: dò kênh Bluetooth LE của FIIL GS cho web app

**Date:** 2026-12-29T09:25+07:00
**Status:** blocked, chờ tai nghe thật (hoặc APK `fiil+` 3.5.x)

## Goal
Web app điều khiển tai nghe FIIL GS (bản nội địa), dùng được trên iPhone. App gốc [CallmeLonk/fiil-gs-control](https://github.com/CallmeLonk/fiil-gs-control) chỉ có Android.

## Current state
- Xong: trang dò thử chỉ đọc (pin, mẫu tai, firmware, mã EQ), qua Web Bluetooth (BLE) và Web Serial (RFCOMM).
- `npm test`: 4/4 qua, dùng gói tin ghi từ tai thật trong repo gốc.
- Chưa làm: chưa mở trang trong trình duyệt, chưa thử với tai thật, chưa có link HTTPS, chưa có lệnh ghi nào.

## Key decisions
- Web app thay vì app iOS: không cần Mac hay App Store. Safari không có Web Bluetooth nên iPhone phải dùng Bluefy.
- Chỉ đọc trước, chưa làm giao diện đầy đủ: chưa biết FIIL GS có nhận lệnh qua BLE không (ước lượng ~60%, là phán đoán). Đường RFCOMM trên máy tính ~90%.
- Chỉ gửi lệnh tới kênh có cùng dạng gói tin (`query: true` trong `app.js`); các kênh khác chỉ liệt kê.
- Lưu EQ làm sau cùng, giữ nguyên các bước an toàn của `EqStore.java`: kiểm tra trước, ghi một ô, đọc lại, trả nội dung cũ nếu sai.

## Findings
- FIIL GS có mã sản phẩm 43. Gói lệnh: `FF 01 00 [len+2] 02 34 [cmd] [sub] [len] [payload]`.
- RFCOMM: lệnh `d52b47bc-2dea-42c4-b26d-20252fceeeb3`, EQ (Airoha RACE) `3e48516c-47c0-4fe5-aa96-e039b51039d9`.
- F042 dùng cùng dạng gói qua BLE: service `13fa60a2-429a-4a90-a3e8-d4c2b9a17655`, characteristic `3d4dac58-7d68-4734-8a71-21bc659df11c` (ghi và notify).
- Chưa tìm được UUID BLE riêng của FIIL GS. Tài liệu mâu thuẫn: `fiil-headphone-protocol` xếp F043 vào nhóm Airoha có BLE; mã `FiilPods` xếp mẫu 1~43 vào nhóm SPP đời cũ.
- `fiil+` iOS (App Store Trung Quốc) có hỗ trợ FIIL GS, nên phải đi qua BLE hoặc MFi. Nếu là MFi thì web app trên iPhone không làm được.
- `fiil+` 3.4.5 trong repo Kiwironic/FIILEng quá cũ, không nhắc tới FIIL GS; các UUID BLE của F042 và Airoha trong đó đã có trong `app.js`.
- Các kho APK chặn tải tự động. Trang jb51 (`/softs/888495.html`) có bản 3.5.1, MD5 theo kết quả tìm kiếm: `877CF19DEAE39E0A0BEF7F4F4642BD9B`.

## Files changed
- `protocol.js`: tạo gói đọc, ghép và giải mã trả lời
- `app.js`: dò BLE, đọc qua Web Serial, nhật ký
- `index.html`: giao diện trang dò
- `test/protocol.test.js`: kiểm thử giao thức

## Open questions / blockers
- Cần tai FIIL GS thật để kiểm tra.
- Chọn nơi đặt trang HTTPS: chuyển repo sang public + GitHub Pages, hay giữ private + Cloudflare Pages.

## Next steps
1. Khi có tai: tắt `fiil+`, quét bằng nRF Connect trên iPhone, ghi lại danh sách service và characteristic.
2. Đưa trang lên HTTPS, mở bằng Bluefy, bấm dò và chép nhật ký.
3. Thử trên máy tính: `npm start`, mở `http://localhost:8000` bằng Chrome.
4. Nếu UUID khác, thêm vào `SERVICES` trong `app.js`.
5. Đọc được pin rồi mới làm preset, lệnh chạm, EQ. Nếu chỉ máy tính chạy được thì lưu EQ vào tai từ máy tính.
6. Tuỳ chọn khi chưa có tai: tự tải APK bằng trình duyệt, chỉ phân tích tĩnh để tìm UUID của F043, không cài.
