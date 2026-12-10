// Các hàm dùng chung cho mọi phần. Viết 1 lần ở đây, test nào cần thì gọi.
const { expect } = require('@playwright/test');

const API = 'http://localhost:3000/api';
const ADMIN = { email: 'admin@coursedemy.com', matKhau: 'admin123' };

// ───────────── THAO TÁC TRÊN GIAO DIỆN ─────────────

// Điền form đăng nhập rồi bấm nút
async function dangNhap(page, email, matKhau) {
  await page.goto('/login.html');
  await page.fill('#email', email);
  await page.fill('#password', matKhau);
  await page.click('#login-btn');
}

// Điền form đăng ký rồi bấm nút
async function dangKy(page, { hoTen, email, matKhau, nhapLai = matKhau }) {
  await page.goto('/register.html');
  await page.fill('#full_name', hoTen);
  await page.fill('#email', email);
  await page.fill('#password', matKhau);
  await page.fill('#confirm_password', nhapLai);
  await page.click('#register-form button[type=submit]');
}

// Nút "Đăng xuất": chỉ hiện khi đã đăng nhập
const nutDangXuat = (page) => page.getByRole('button', { name: 'Đăng xuất' });

// Tự bấm OK khi web hiện hộp thoại "Bạn có chắc...?"
const tuBamOK = (page) => page.on('dialog', (hopThoai) => hopThoai.accept());

// ───────────── CHUẨN BỊ DỮ LIỆU (gọi API cho nhanh) ─────────────

// Tạo email không bao giờ trùng, để chạy test lại bao nhiêu lần cũng được
function emailMoi() {
  return `pw${Date.now()}${Math.floor(Math.random() * 1000)}@test.com`;
}

// Tạo 1 tài khoản mới, tránh làm hỏng tài khoản có sẵn
async function taoTaiKhoan(request, vaiTro) {
  const email = emailMoi();
  const matKhau = '123456';
  const res = await request.post(`${API}/auth/register`, {
    data: { full_name: 'Nguoi Dung Test', email, password: matKhau, confirm_password: matKhau, role: vaiTro },
  });
  expect(res.status()).toBe(201);
  return { id: (await res.json()).data.id, email, matKhau };
}
const taoHocVien = (request) => taoTaiKhoan(request, 'student');
const taoGiangVien = (request) => taoTaiKhoan(request, 'instructor');

// Đăng nhập bằng API, trả về { token, user }
async function layToken(request, { email, matKhau }) {
  const res = await request.post(`${API}/auth/login`, { data: { email, password: matKhau } });
  expect(res.status()).toBe(200);
  return (await res.json()).data;
}

// Đăng nhập nhanh: lấy token bằng API rồi lưu vào trình duyệt, khỏi phải điền form.
// Dùng cho các phần KHÔNG kiểm thử chức năng đăng nhập.
async function dangNhapNhanh(page, request, taiKhoan) {
  const duLieu = await layToken(request, taiKhoan);
  await page.goto('/index.html');
  await page.evaluate(({ token, user }) => {
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('user', JSON.stringify(user));
  }, duLieu);
}

// Gọi API có kèm token, ví dụ: goiApi(request, token, 'put', '/admin/users/5/lock')
function goiApi(request, token, cach, duongDan, data) {
  return request[cach](`${API}${duongDan}`, { headers: { Authorization: `Bearer ${token}` }, data });
}

// Admin khóa 1 tài khoản
async function adminKhoa(request, userId) {
  const { token } = await layToken(request, ADMIN);
  const res = await goiApi(request, token, 'put', `/admin/users/${userId}/lock`);
  expect(res.status()).toBe(200);
}

// Giảng viên tạo 1 khóa học, trả về id. Nhớ gọi xoaKhoaHoc sau khi test xong.
async function taoKhoaHoc(request, token, tieuDe, gia = 100000) {
  const res = await goiApi(request, token, 'post', '/instructor/courses', { title: tieuDe, price: gia });
  expect(res.status()).toBe(201);
  return (await res.json()).data.id;
}
const xoaKhoaHoc = (request, token, id) => goiApi(request, token, 'delete', `/instructor/courses/${id}`);

// Tìm 1 khóa học có sẵn theo tên (id thay đổi mỗi lần seed nên không ghi cứng)
async function timKhoaHoc(request, ten) {
  const res = await request.get(`${API}/courses?limit=100`);
  const khoaHoc = (await res.json()).data.courses.find((c) => c.title.includes(ten));
  expect(khoaHoc, `Không có khóa học "${ten}", hãy chạy npm run seed`).toBeTruthy();
  return khoaHoc; // { id, title, price, ... }
}

// Đổi số thành dạng tiền của web: 349000 -> "349.000₫"
const tien = (so) => so.toLocaleString('vi-VN') + '₫';

module.exports = {
  API, ADMIN, dangNhap, dangKy, nutDangXuat, tuBamOK,
  emailMoi, taoHocVien, taoGiangVien, layToken, dangNhapNhanh, goiApi,
  adminKhoa, taoKhoaHoc, xoaKhoaHoc, timKhoaHoc, tien,
};
