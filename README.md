# CourseDemy — Website Bán Khóa Học Online

**CourseDemy** là một hệ thống website bán khóa học online ở mức độ cơ bản. Dự án được xây dựng với mục tiêu chính là cung cấp một bộ **REST API** rõ ràng, dễ hiểu để phục vụ cho việc học tập, thực hành và kiểm thử phần mềm (đặc biệt là kiểm thử API bằng **Postman**).

Dự án bao gồm cả phần **Backend** (REST API) và **Frontend** (giao diện người dùng đơn giản sử dụng HTML/CSS/JS thuần).

---

## 🚀 Công Nghệ Sử Dụng

| Thành phần | Công nghệ | Chi tiết |
|---|---|---|
| **Backend** | Node.js + Express.js | Xây dựng RESTful API gọn nhẹ, hiệu năng tốt. |
| **Database** | **SQLite** (file `database.sqlite`) | Cơ sở dữ liệu quan hệ dạng file, không cần cài đặt server DB phức tạp. |
| **Database Driver** | **better-sqlite3** | Thư viện kết nối SQLite đồng bộ (synchronous), dễ viết query và debug. |
| **Xác thực & Phân quyền** | JWT (`jsonwebtoken`) + `bcrypt` | Phân quyền rõ ràng cho 3 vai trò (Student, Instructor, Admin). |
| **Upload File** | `multer` | Lưu trữ file ảnh thumbnail khóa học cục bộ tại thư mục `/uploads`. |
| **Frontend** | HTML + CSS + JavaScript thuần | Sử dụng fetch API để tương tác với Backend, không dùng framework (React/Vue) để tối giản cấu trúc. |

---

## 📂 Cấu Trúc Dự Án

```text
course-demy/
├── coursedemy/
│   ├── backend/             # Mã nguồn Backend (Node.js & SQLite)
│   │   ├── src/
│   │   │   ├── controllers/ # Xử lý logic API
│   │   │   ├── middlewares/ # Bộ lọc phân quyền, xác thực JWT
│   │   │   ├── routes/      # Định tuyến các endpoint API
│   │   │   └── app.js       # File khởi chạy server Express
│   │   ├── database.sqlite  # File cơ sở dữ liệu SQLite (sinh ra sau khi chạy)
│   │   ├── seed.js          # Script khởi tạo/reset dữ liệu mẫu
│   │   └── package.json
│   │
│   └── frontend/            # Giao diện người dùng dạng Multi-page HTML
│       ├── css/             # CSS styling
│       ├── js/              # Logic xử lý gọi API bằng fetch
│       ├── uploads/         # Nơi chứa ảnh thumbnail khóa học
│       ├── index.html       # Trang chủ danh sách khóa học
│       └── [các trang].html # Đăng nhập, giỏ hàng, dashboard...
│
├── testing-tools/
│   ├── postman/             # Bộ test API (Postman + Newman), dữ liệu CSV
│   └── playwright/          # Bộ test giao diện, chia thư mục theo chức năng
│
├── GIOI_THIEU_CONG_CU.html                # Trang giới thiệu công cụ, mở bằng trình duyệt
├── HUONGDAN_CONG_CU_KIEM_THU.md           # Hướng dẫn cài và chạy từng công cụ kiểm thử
├── TestCase_Nhom_2_processing (1).csv     # Bộ test case thủ công
├── postman-test.md                        # Tài liệu API chi tiết cho Postman
└── README.md                # Tài liệu giới thiệu tổng quan (File này)
```

---

## 👥 Vai Trò & Quyền Hạn Trong Hệ Thống

Dự án phân quyền chặt chẽ thông qua 3 vai trò chính:

1. **Học viên (Student)**:
   - Đăng ký, đăng nhập và quản lý thông tin cá nhân.
   - Tìm kiếm, lọc khóa học theo danh mục, giá tiền.
   - Quản lý giỏ hàng (thêm/xóa khóa học).
   - Thanh toán đơn hàng (giả lập) và xem danh sách khóa học đã mua ("Khóa học của tôi").
2. **Giảng viên (Instructor)**:
   - Đăng ký và đăng nhập tài khoản giảng viên.
   - Quản lý khóa học của bản thân (Tạo mới, chỉnh sửa, xóa khi khóa học ở trạng thái *Chờ duyệt*).
   - Xem danh sách học viên đã mua khóa học của mình.
3. **Quản trị viên (Admin)**:
   - Đăng nhập (tài khoản Admin được cài đặt sẵn thông qua seed dữ liệu).
   - Duyệt hoặc từ chối các khóa học mới do giảng viên tải lên.
   - Quản lý người dùng (xem danh sách, khóa/mở khóa tài khoản).
   - Quản lý danh mục khóa học (thêm, sửa, xóa danh mục).

---

## 🛠️ Hướng Dẫn Khởi Chạy Nhanh

### 1. Cài đặt các thư viện phụ thuộc (Dependencies)
Truy cập vào thư mục backend và cài đặt:
```bash
cd coursedemy/backend
npm install
```

### 2. Cấu hình biến môi trường
Tạo file `.env` từ file mẫu (vẫn ở thư mục `backend/`). **Thiếu file này thì đăng nhập sẽ bị lỗi 500.**
```bash
cp .env.example .env
```

### 3. Seed dữ liệu mẫu (Khuyên dùng khi chạy lần đầu)
Chạy script sau từ thư mục `backend/` để khởi tạo database SQLite và nạp dữ liệu mẫu:
```bash
node seed.js
```
*Sau khi seed thành công, hệ thống sẽ tạo ra file `database.sqlite` cùng các tài khoản mặc định:*
* **Admin**: `admin@coursedemy.com` / `admin123`
* **Giảng viên 1**: `instructor1@example.com` / `123456`
* **Học viên 1**: `student1@example.com` / `123456`

### 4. Khởi động Server
Khởi động backend server (mặc định chạy tại port 3000):
```bash
node src/app.js
```

### 5. Truy cập ứng dụng
Vì phần frontend được tích hợp chung và phục vụ tĩnh từ backend, bạn có thể mở trình duyệt và truy cập trực tiếp:
* **Trang chủ**: [http://localhost:3000](http://localhost:3000)
* **Trang đăng nhập**: [http://localhost:3000/login.html](http://localhost:3000/login.html)
* **Trang quản trị (Admin)**: [http://localhost:3000/admin.html](http://localhost:3000/admin.html)

---

## 🧪 Kiểm Thử

Nhóm viết test case thủ công trước, sau đó tự động hóa bằng các công cụ sau:

| Công cụ | Kiểm thử | Vị trí |
|---|---|---|
| **Postman + Newman** | API, bảo mật, data-driven (62 request) | `testing-tools/postman/` |
| **Playwright** | Giao diện, luồng người dùng (74 test) | `testing-tools/playwright/` |

### Chạy nhanh

**Test API** (cần bật server trước):
```bash
npm install -g newman newman-reporter-htmlextra
cd testing-tools
newman run postman/CourseDemy.postman_collection.json -e postman/CourseDemy.postman_environment.json -r "cli,htmlextra" --reporter-htmlextra-export reports/api-report.html
```

**Test giao diện** (tự bật server nếu chưa bật):
```bash
cd testing-tools/playwright
npm install
npx playwright install chromium
npx playwright test
```

> Cả hai lệnh đều bắt đầu từ thư mục gốc của dự án. Kết quả bình thường: Newman có **2 fail**, Playwright có **4 fail**. Đó là các lỗi thật của website, danh sách ở [mục 6 của hướng dẫn](HUONGDAN_CONG_CU_KIEM_THU.md#6-các-lỗi-đã-tìm-được).

---

## 📖 Tài Liệu Chi Tiết
* Trang giới thiệu công cụ để trình bày (tải về rồi mở bằng trình duyệt): [GIOI_THIEU_CONG_CU.html](GIOI_THIEU_CONG_CU.html)
* Cài đặt, cách chạy từng công cụ và danh sách lỗi tìm được: [HUONGDAN_CONG_CU_KIEM_THU.md](HUONGDAN_CONG_CU_KIEM_THU.md)
* Danh sách API và cách test từng API trên Postman: [postman-test.md](postman-test.md)
* Bộ test case thủ công: [TestCase_Nhom_2_processing (1).csv](<TestCase_Nhom_2_processing (1).csv>)
