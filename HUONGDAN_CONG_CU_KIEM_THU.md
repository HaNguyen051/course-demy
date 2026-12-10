# Hướng dẫn công cụ kiểm thử CourseDemy

Tài liệu này giải thích nhóm dùng công cụ gì, cài thế nào và chạy ra sao. Người chưa từng dùng các công cụ này vẫn làm theo được.

**Mục lục**

1. [Tổng quan](#1-tổng-quan)
2. [Cài đặt lần đầu](#2-cài-đặt-lần-đầu)
3. [Postman](#3-postman---kiểm-thử-api)
4. [Newman](#4-newman---chạy-test-postman-tự-động)
5. [Playwright](#5-playwright---kiểm-thử-giao-diện)
6. [OWASP ZAP](#6-owasp-zap---quét-lỗ-hổng-bảo-mật)
7. [Các lỗi đã tìm được](#7-các-lỗi-đã-tìm-được)
8. [Lỗi thường gặp khi chạy](#8-lỗi-thường-gặp-khi-chạy)

---

## 1. Tổng quan

| Công cụ | Dùng để | Giống như |
|---|---|---|
| **Postman** | Gửi yêu cầu thẳng đến server và kiểm tra kết quả trả về | Đưa phiếu gọi món thẳng cho bếp |
| **Newman** | Chạy toàn bộ test Postman bằng một lệnh, xuất báo cáo HTML | Robot đưa cả tập phiếu một lượt rồi ghi báo cáo |
| **Playwright** | Tự mở trình duyệt, gõ chữ, bấm nút như người dùng thật | Robot đóng vai khách vào quán |
| **OWASP ZAP** | Tự dò lỗ hổng bảo mật trên cả website | Bảo vệ đi kiểm tra cửa nào quên khóa |

**Các loại kiểm thử trong dự án**

| Loại | Công cụ | Nằm ở đâu |
|---|---|---|
| Kiểm thử thủ công | File test case | `TestCase_Nhom_2_processing (1).csv` |
| Kiểm thử API | Postman + Newman | `testing-tools/postman/` |
| Kiểm thử theo dữ liệu (data-driven) | Postman + CSV | `testing-tools/postman/login_data.csv` |
| Kiểm thử giao diện (UI/E2E) | Playwright | `testing-tools/playwright/` |
| Kiểm thử bảo mật | Postman, Playwright | folder `6. Security` và `tests/06-bao-mat/` |
| Quét lỗ hổng tự động | OWASP ZAP | quét trực tiếp, xem [mục 6](#6-owasp-zap---quét-lỗ-hổng-bảo-mật) |

Tất cả là **kiểm thử hộp đen**: chỉ dựa vào đầu vào và kết quả của website.

---

## 2. Cài đặt lần đầu

Mỗi máy chỉ làm **một lần**.

**Bước 1. Cài Node.js**: tải bản LTS tại [nodejs.org](https://nodejs.org), bấm Next đến hết. Kiểm tra:

```bash
node -v
```

**Bước 2. Cài và chuẩn bị website** (từ thư mục gốc của dự án):

```bash
cd coursedemy/backend
npm install
cp .env.example .env
npm run seed
```

- `cp .env.example .env`: tạo file cấu hình. **Thiếu file này thì đăng nhập bị lỗi 500.** (Dùng `cmd` thì gõ `copy .env.example .env`.)
- `npm run seed`: nạp dữ liệu mẫu. **Lệnh này xóa hết dữ liệu cũ.**

**Bước 3. Cài công cụ** (chỉ cài cái mình cần):

| Công cụ | Cách cài |
|---|---|
| Postman | Tải tại [postman.com/downloads](https://www.postman.com/downloads/) |
| Newman | `npm install -g newman newman-reporter-htmlextra` |
| Playwright | Vào thư mục `testing-tools/playwright`, chạy `npm install` rồi `npx playwright install chromium` |
| OWASP ZAP | Tải tại [zaproxy.org/download](https://www.zaproxy.org/download/) (cần Java 17 trở lên) |

**Bật website** (trước khi dùng Postman, Newman hoặc ZAP):

```bash
cd coursedemy/backend
npm start
```

Thấy `Server running on port 3000` là được. Giữ nguyên cửa sổ này, mở terminal khác để chạy test. Website ở `http://localhost:3000`.

**Tài khoản có sẵn**

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@coursedemy.com | admin123 |
| Giảng viên | instructor1@example.com | 123456 |
| Học viên | student1@example.com | 123456 |

---

## 3. Postman - kiểm thử API

**Là gì:** công cụ gửi yêu cầu đến server mà không cần giao diện web, rồi tự kiểm tra kết quả trả về.

### Cách chạy

1. Bật website.
2. Mở Postman → **Import** → chọn 2 file trong `testing-tools/postman/`:
   - `CourseDemy.postman_collection.json`: bộ test
   - `CourseDemy.postman_environment.json`: biến môi trường
3. Góc phải trên, chọn environment **CourseDemy Local**.
4. Bấm vào collection **CourseDemy API** → **Run** → **Run CourseDemy API**.

### Bộ test gồm 62 request

| Folder | Số request | Kiểm tra |
|---|---|---|
| 0. Auth | 7 | Đăng nhập 3 vai trò, tự lưu token |
| 1. Register | 7 | Đăng ký |
| 2. Courses | 6 | Tìm kiếm, chi tiết khóa học |
| 3. Cart & Checkout | 13 | Giỏ hàng, thanh toán |
| 4. Instructor | 6 | Giảng viên tạo, sửa, xóa khóa học |
| 5. Admin | 5 | Quản trị |
| 6. Security | 17 | Phân quyền, SQL injection, XSS, dò mật khẩu |
| 7. Login (data-driven) | 1 | Đăng nhập theo file CSV |

> Các folder sau dùng token và dữ liệu từ folder 0, 1, 2. Muốn chạy riêng một folder thì **chạy cả bộ một lần trước**.

### Đọc hiểu một test

Mở request **A01**, tab **Scripts → Post-response**:

```javascript
// Server phải trả về mã 200 (thành công)
pm.test("Status 200", () => pm.response.to.have.status(200));

// Lưu token để các request sau dùng
pm.environment.set("token_student", pm.response.json().data.token);
```

| Mã | Ý nghĩa | Mã | Ý nghĩa |
|---|---|---|---|
| 200 | Thành công | 403 | Không có quyền |
| 201 | Đã tạo mới | 404 | Không tìm thấy |
| 400 | Dữ liệu gửi lên sai | 409 | Bị trùng |
| 401 | Chưa đăng nhập | 423 | Tài khoản đang bị khóa |

### Chạy theo dữ liệu CSV

Một request chạy với nhiều bộ dữ liệu. Muốn thêm test chỉ cần thêm dòng vào `login_data.csv`.

Trong màn hình Run: chỉ tick folder **7. Login (data-driven)** → **Select File** → chọn `login_data.csv` → Run.

---

## 4. Newman - chạy test Postman tự động

**Là gì:** chạy chính bộ test Postman ở trên bằng dòng lệnh, không cần mở Postman. Newman không cần cấu hình gì thêm.

### Cách chạy

Bật website trước, rồi mở terminal khác ở thư mục gốc:

```bash
cd testing-tools
newman run postman/CourseDemy.postman_collection.json -e postman/CourseDemy.postman_environment.json -r "cli,htmlextra" --reporter-htmlextra-export reports/api-report.html
```

Mở báo cáo:

```bash
start reports/api-report.html
```

Chạy phần đăng nhập theo CSV:

```bash
newman run postman/CourseDemy.postman_collection.json -e postman/CourseDemy.postman_environment.json --folder "7. Login (data-driven)" -d postman/login_data.csv
```

### Kết quả đúng phải là

| Mục | Số | Ghi chú |
|---|---|---|
| Requests | 62 | Failed phải là 0 |
| Assertions failed | **2** | Đây là 2 bug của web (SEC08d, SEC10), không phải test viết sai |
| Skipped | 1 | Test CSV bị bỏ qua khi không kèm file dữ liệu |

> Sửa test trong ứng dụng Postman xong phải **Export** lại đè lên file JSON, vì Newman chỉ đọc file này. Bộ test ban đầu được sinh từ `build-collection.js`; chạy lại file đó sẽ **ghi đè** các thay đổi đã Export.

---

## 5. Playwright - kiểm thử giao diện

**Là gì:** công cụ miễn phí của Microsoft, dùng code để điều khiển trình duyệt thay con người.

Mọi test đều có 3 bước: **mở trang → thao tác → kiểm tra**.

```js
test('Đăng nhập đúng', async ({ page }) => {
  await page.goto('/login.html');                        // 1. Mở trang
  await page.fill('#email', 'student1@example.com');     // 2. Thao tác
  await page.fill('#password', '123456');
  await page.click('#login-btn');
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible(); // 3. Kiểm tra
});
```

| Lệnh | Nghĩa |
|---|---|
| `goto` | Mở trang |
| `fill` | Gõ chữ vào ô |
| `click` | Bấm |
| `expect` | Kiểm tra, sai thì test FAIL |

### Cách chạy

Playwright **tự bật website** nếu chưa bật, nên không cần `npm start`.

```bash
cd testing-tools/playwright
```

| Muốn | Lệnh |
|---|---|
| Chạy tất cả | `npx playwright test` |
| **Xem robot tự bấm** | `npx playwright test tests/01-tai-khoan --headed` |
| Chạy từng bước để giải thích | `npx playwright test --ui` |
| Chạy 1 test | `npx playwright test -g TC001 --headed` |
| Chỉ chạy các test ra bug | `npx playwright test -g "BUG" --headed` |
| Xem báo cáo lần gần nhất | `npx playwright show-report` |

### Bộ test gồm 74 test, chia theo chức năng

| Thư mục trong `tests/` | Số test | Nội dung | Mã test case |
|---|---|---|---|
| `01-tai-khoan` | 19 | Đăng ký, đăng nhập | TC001–TC018 |
| `02-khoa-hoc` | 15 | Tìm kiếm, bộ lọc, yêu thích | TC019–TC031, TC033–TC036 |
| `03-gio-hang` | 11 | Giỏ hàng, mã giảm giá, thanh toán | TC037, TC039–TC043, TC045–TC047 |
| `04-giang-vien` | 5 | Tạo, sửa, xóa khóa học | TC065–TC067, TC077 |
| `05-admin` | 9 | Duyệt khóa học, quản lý người dùng | TC078–TC081, TC085, TC086 |
| `06-bao-mat` | 15 | Phân quyền, SQL injection, XSS | TC092 |

Tên test ghi đúng mã trong file test case của nhóm. Các hàm dùng chung nằm ở `helpers/auth.js`.

**Kết quả đúng phải là:** 69 pass, **4 fail** (là 4 bug, có nhãn `[BUG]`), 1 bỏ qua (TC017 quên mật khẩu, vì sẽ gửi email thật).

> Mỗi lần chạy sinh thêm một số tài khoản thử. Muốn dọn thì chạy `npm run seed`.

---

## 6. OWASP ZAP - quét lỗ hổng bảo mật

**Là gì:** công cụ tự duyệt website và thử tấn công để tìm lỗ hổng phổ biến.

> ⚠️ **Chỉ quét localhost của nhóm.** Quét website của người khác là vi phạm pháp luật.

### Cách chạy

1. Bật website. ZAP gửi nhiều dữ liệu thử vào web, nên quét xong hãy chạy lại `npm run seed`.
2. Mở ZAP → chọn **No, I do not want to persist this session** → **Start**.
3. Chọn **Automated Scan**, nhập `http://localhost:3000`.
4. Tick **Use traditional spider** và **Use ajax spider** → **Attack**. Đợi khoảng 5–15 phút.
5. Xem tab **Alerts**: 🔴 High, 🟠 Medium, 🟡 Low, 🔵 Informational.
6. Xuất báo cáo: **Report → Generate Report**.

### Cảnh báo dự kiến gặp

Nhóm đã xem header của server và thấy các điểm này. **Mức độ chính xác lấy theo báo cáo ZAP.**

| Cảnh báo | Ý nghĩa |
|---|---|
| Content Security Policy Header Not Set | Không giới hạn script được chạy, dễ bị XSS |
| Missing Anti-clickjacking Header | Trang có thể bị nhúng vào trang giả mạo |
| X-Content-Type-Options Header Missing | Trình duyệt có thể hiểu nhầm loại file |
| Cross-Domain Misconfiguration | CORS cho phép mọi website gọi API |
| Server Leaks Information via "X-Powered-By" | Lộ công nghệ đang dùng (Express) |

Cách khắc phục: dùng thư viện `helmet` và giới hạn CORS theo tên miền. ZAP có thể **báo nhầm**, cần người kiểm tra lại.

---

## 7. Các lỗi đã tìm được

| # | Lỗi | Mức | Test phát hiện |
|---|---|---|---|
| 1 | **Khóa tài khoản không có tác dụng.** Sai mật khẩu 5 lần thì web báo khóa 15 phút, nhưng nhập đúng ngay sau đó vẫn vào được | Cao | Playwright TC016, Postman SEC08d |
| 2 | **Stored XSS.** Giảng viên chèn mã độc vào tên khóa học, admin chỉ mở trang duyệt là mã chạy | Cao | Playwright `06-bao-mat`, Postman SEC10 |
| 3 | **Xóa mã giảm giá mà vẫn hiện giá đã giảm.** Giá hiển thị không khớp với số tiền đơn hàng | Trung bình | Playwright TC047 |
| 4 | **Bị admin khóa nhưng không bị đăng xuất.** Server vẫn chặn dữ liệu, chỉ giao diện chưa đúng | Thấp | Playwright TC080b |

**Nguyên nhân và cách sửa**

| # | Nguyên nhân | Cách sửa |
|---|---|---|
| 1 | Lưu giờ khóa theo UTC nhưng đọc lại theo giờ Việt Nam, lệch 7 tiếng nên khóa hết hạn ngay (`auth.controller.js`) | Lưu và đọc cùng một múi giờ |
| 2 | Tên khóa học không được lọc và hiển thị bằng `innerHTML` (`admin-courses.html`) | Dùng `textContent` hoặc lọc ký tự HTML |
| 3 | Khi ô mã trống, code thoát sớm mà không tính lại giá (`checkout.html`) | Tính lại giá trước khi thoát |
| 4 | Giao diện không xử lý khi server báo tài khoản bị khóa | Gặp lỗi này thì tự đăng xuất |

---

## 8. Lỗi thường gặp khi chạy

| Lỗi | Cách sửa |
|---|---|
| `ECONNREFUSED` | Website chưa bật, chạy `npm start` trong `coursedemy/backend` |
| `EADDRINUSE` | Website đang chạy sẵn rồi, không cần bật nữa |
| Đăng nhập lỗi 500, `secretOrPrivateKey must have a value` | Thiếu file `.env`, xem [mục 2](#2-cài-đặt-lần-đầu) |
| `running scripts is disabled` | Dùng Git Bash, hoặc thêm `.cmd`: `npm.cmd`, `npx.cmd`, `newman.cmd` |
| `newman` không được nhận diện | Cài lại Newman, rồi mở terminal mới |
| `Executable doesn't exist` (Playwright) | `npx playwright install chromium` |
| `Cannot find path` khi `cd` | Đang đứng sai thư mục, quay về thư mục gốc dự án rồi `cd` lại |
| Test fail nhiều hơn bình thường | Chạy `npm run seed` để làm mới dữ liệu (mã giảm giá mẫu chỉ có hạn 30 ngày sau khi seed) |
