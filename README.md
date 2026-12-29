# FIIL GS Web Control

Điều khiển tai nghe **FIIL GS Links** ngay trong trình duyệt, kể cả trên iPhone. Không cần app `fiil+`, không cần tài khoản.

**Mở trang: [fiil.hungnlab.cloud](https://fiil.hungnlab.cloud)**

> [!IMPORTANT]
> **Dùng iPhone thì phải tải thêm app [Bluefy](https://apps.apple.com/app/id1492822055)** (miễn phí), rồi mở trang này bên trong Bluefy. Safari và Chrome trên iPhone không cho trang web dùng Bluetooth nên không kết nối được tai nghe.

![Màn hình kết nối, các kiểu EQ của FIIL và phần tự chỉnh EQ](docs/screenshot.png)

*In English: an unofficial web app to control FIIL GS Links earbuds from the browser (battery, EQ, touch controls, low latency). On iPhone you must install the [Bluefy](https://apps.apple.com/app/id1492822055) browser and open the page in it. The interface is available in English and Vietnamese.*

> [!NOTE]
> Dự án cá nhân, không do FIIL làm, duyệt hay hỗ trợ. Bạn tự chịu trách nhiệm khi dùng.

## Tính năng

- **Pin:** tai trái, tai phải và hộp sạc, tự cập nhật mỗi phút.
- **EQ của FIIL:** 15 kiểu có sẵn trong tai, như Bass, Treble, Jazz, Pop, Rock.
- **EQ tự chỉnh:** 5 dải (63 Hz, 250 Hz, 1 kHz, 4 kHz, 8 kHz), kèm 6 đường cong gợi ý. Lưu được một kiểu của riêng bạn.
- **Điều khiển cảm ứng:** chọn chức năng cho chạm một, hai, ba lần và chạm giữ, riêng từng tai.
- **Độ trễ thấp:** bật khi chơi game hoặc xem phim.
- **Khôi phục cài đặt ban đầu:** đưa EQ, cảm ứng và độ trễ thấp về như lúc bạn kết nối lần đầu.
- **Hai ngôn ngữ:** tiếng Việt và tiếng Anh, đổi bằng nút VI | EN ở đầu trang.

Cài đặt được ghi vào chính tai nghe, không phải vào điện thoại.

## Thiết bị hỗ trợ

| Tai nghe | Mức hỗ trợ |
|---|---|
| **FIIL GS Links** | Đầy đủ. Đã thử với tai thật, firmware 1.3.4.0 |
| FIIL GS và các mẫu dùng giao thức cũ | Chỉ xem thông tin, qua Bluetooth thường. Chưa thử với tai thật |

| Thiết bị của bạn | Trình duyệt | Tình trạng |
|---|---|---|
| **iPhone** | [Bluefy](https://apps.apple.com/app/id1492822055), phải tải thêm từ App Store | Đã thử với tai thật |
| Máy tính | Chrome hoặc Edge 117 trở lên | Chưa thử với tai thật |
| Android | Chrome 138 trở lên | Chưa thử với tai thật |

Các kiểu EQ của FIIL và nút khôi phục cài đặt ban đầu vừa được thêm hoặc sửa, mới thử với tai giả lập.

## Cách dùng

1. **Chỉ với iPhone:** tải [Bluefy](https://apps.apple.com/app/id1492822055) từ App Store và cho phép app dùng Bluetooth khi được hỏi.
2. Lấy tai nghe ra khỏi hộp và đóng app `fiil+` nếu đang mở.
3. Mở [fiil.hungnlab.cloud](https://fiil.hungnlab.cloud). Trên iPhone, gõ địa chỉ này vào thanh địa chỉ của Bluefy.
4. Bấm **Kết nối** và chọn **LE-FIIL GS Links**.

### Khi gặp trục trặc

- **Không thấy tai nghe:** cất tai vào hộp rồi lấy ra lại, và chắc chắn `fiil+` đã đóng hẳn trên mọi thiết bị.
- **Báo trình duyệt không hỗ trợ Bluetooth:** bạn đang mở bằng Safari hoặc trình duyệt khác. Hãy dùng trình duyệt trong bảng trên.
- **Vẫn lỗi:** mở mục **Chẩn đoán**, nhấn **Sao chép nhật ký** rồi [tạo issue](https://github.com/hungnguyen7/fiil-gs-web-control/issues/new), kèm mẫu tai, điện thoại và trình duyệt. Hãy đọc lại nhật ký trước khi gửi, vì issue ai cũng xem được.

## An toàn và riêng tư

- **Ghi có kiểm tra:** mỗi lần đổi, trang đọc giá trị cũ, ghi, rồi đọc lại. Nếu kết quả sai, trang thử ghi lại giá trị cũ.
- **Giới hạn lệnh ghi:** trang chỉ đổi được EQ, điều khiển cảm ứng và độ trễ thấp. Trang không có chức năng cập nhật firmware hay khôi phục cài đặt gốc của nhà máy.
- **Không gửi dữ liệu đi:** trang nói chuyện thẳng với tai nghe. Kiểu EQ của bạn và cài đặt ban đầu chỉ lưu trong trình duyệt; xoá dữ liệu trình duyệt là mất.

## Dành cho người phát triển

Trang dùng HTML, CSS và JavaScript thuần, không cần bước build hay cài thư viện.

```bash
git clone https://github.com/hungnguyen7/fiil-gs-web-control.git
cd fiil-gs-web-control
npm start        # http://localhost:8000, cần Python 3
npm test         # cần Node.js
npm run deploy   # đưa public/ lên Cloudflare
```

Web Bluetooth chỉ chạy qua HTTPS hoặc `localhost`. Trước khi tự đưa lên Cloudflare, hãy đổi `name` và `routes` trong `wrangler.jsonc` thành của bạn, rồi chạy `npx wrangler login`.

| File | Việc |
|---|---|
| `public/protocol.js` | Tạo và giải mã gói tin |
| `public/session.js` | Gửi lần lượt từng lệnh, ghi có kiểm tra |
| `public/app.js` | Kết nối Bluetooth và giao diện |
| `public/i18n.js` | Toàn bộ chữ trên giao diện, tiếng Việt và tiếng Anh |
| `test/` | Kiểm thử giao thức, phiên làm việc và bản dịch |

GS Links dùng dịch vụ BLE `FDB3`: ghi vào `FF17`, nhận từ `FF18`.

Rất hoan nghênh báo lỗi, kết quả thử trên thiết bị khác và pull request. Nếu bạn thêm lệnh ghi mới, hãy nêu nguồn của lệnh và kết quả thử trên tai thật.

## Nguồn tham khảo

- [CallmeLonk/fiil-gs-control](https://github.com/CallmeLonk/fiil-gs-control) (MIT): giao thức đời cũ và dữ liệu kiểm thử
- [FNKG9527/fiil-headphone-protocol](https://github.com/FNKG9527/fiil-headphone-protocol) (CC BY-SA 4.0): kênh BLE, dạng gói tin và dữ liệu kiểm thử của GS Links
- [FNKG9527/FiilPods](https://github.com/FNKG9527/FiilPods) (GPL-3.0): thông tin về lệnh phím chạm
- [starry1N/Controller-based-on-AB_Mate](https://github.com/starry1N/Controller-based-on-AB_Mate): tài liệu AB Mate về EQ và phím chạm
- App `fiil+` 3.4.36: đối chiếu thứ tự pin, phím chạm, tần số và mã các kiểu EQ

## Giấy phép

[MIT](LICENSE). Tên "FIIL" và các tên sản phẩm thuộc về chủ sở hữu của chúng.
