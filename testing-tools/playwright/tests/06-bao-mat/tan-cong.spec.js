// PHẦN 6 - BẢO MẬT: thử tấn công SQL injection và XSS
// Bug khóa tài khoản: xem TC016 trong tests/01-tai-khoan/dang-nhap.spec.js
const { test, expect } = require('@playwright/test');
const {
  ADMIN, taoGiangVien, layToken, dangNhap, dangKy, dangNhapNhanh, emailMoi, taoKhoaHoc, xoaKhoaHoc, nutDangXuat,
} = require('../../helpers/auth');

// Ghi lại mỗi lần web bật hộp thoại alert() - dấu hiệu mã độc đã chạy
function theoDoiAlert(page) {
  const danhSach = [];
  page.on('dialog', async (hopThoai) => {
    danhSach.push(hopThoai.message());
    await hopThoai.dismiss();
  });
  return danhSach;
}

test.describe('SQL injection (chèn lệnh SQL)', () => {
  test('Ở ô mật khẩu khi đăng nhập: không vào được', async ({ page }) => {
    await dangNhap(page, 'khongtontai@example.com', "' OR '1'='1' --");

    await expect(page.locator('.toast')).toContainText('không đúng');
    await expect(nutDangXuat(page)).toBeHidden();
  });

  test('Ở ô tìm kiếm: không lộ dữ liệu', async ({ page }) => {
    await page.goto('/index.html');
    await page.fill('#search-input', "' OR 1=1 --");
    await page.press('#search-input', 'Enter');

    await expect(page.getByText('Không tìm thấy khóa học phù hợp')).toBeVisible();
  });
});

test.describe('XSS (chèn mã độc)', () => {
  test('Ở họ tên khi đăng ký: bị chặn', async ({ page }) => {
    const alert = theoDoiAlert(page);
    await dangKy(page, { hoTen: '<script>alert(1)</script>', email: emailMoi(), matKhau: '123456' });

    await expect(page.locator('.toast')).toContainText('Họ và tên không hợp lệ');
    expect(alert).toEqual([]);
  });

  test('[BUG] Ở tên khóa học: mã độc của giảng viên không được chạy trên máy admin', async ({ page, request }) => {
    const { token } = await layToken(request, await taoGiangVien(request));
    const id = await taoKhoaHoc(request, token, `<img src=x onerror="alert('XSS')">`);

    try {
      await dangNhapNhanh(page, request, ADMIN);
      const alert = theoDoiAlert(page);
      await page.goto('/admin-courses.html'); // admin chỉ mở trang duyệt khóa học, chưa bấm gì
      await expect(page.locator(`#row-${id}`)).toBeVisible();
      await page.waitForTimeout(1000); // chờ xem mã độc có chạy không

      expect(alert, 'Mã độc đã chạy trên trình duyệt của admin').toEqual([]);
    } finally {
      await xoaKhoaHoc(request, token, id); // luôn dọn dẹp dù pass hay fail
    }
  });
});
