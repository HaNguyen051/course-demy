// PHẦN 1 - TÀI KHOẢN: kiểm thử ĐĂNG KÝ (TC001 - TC008 trong file test case)
const { test, expect } = require('@playwright/test');
const { emailMoi, dangKy } = require('../../helpers/auth');

test.describe('Đăng ký', () => {
  test('TC001 - Đăng ký hợp lệ', async ({ page }) => {
    await dangKy(page, { hoTen: 'Nguyễn Văn Test', email: emailMoi(), matKhau: '123456' });

    await expect(page.locator('.toast')).toContainText('Đăng ký thành công');
    await expect(page).toHaveURL(/login\.html/); // tự chuyển sang trang đăng nhập
  });

  test('TC002 - Email đã tồn tại', async ({ page }) => {
    await dangKy(page, { hoTen: 'Nguyễn Văn Test', email: 'student1@example.com', matKhau: '123456' });

    await expect(page.locator('.toast')).toContainText(/tồn tại|đã được/i);
    await expect(page).toHaveURL(/register\.html/); // vẫn ở trang đăng ký
  });

  test('TC003 - Để trống email', async ({ page }) => {
    await dangKy(page, { hoTen: 'Nguyễn Văn Test', email: '', matKhau: '123456' });

    // Trình duyệt chặn lại, đưa con trỏ về ô email để bắt nhập
    await expect(page.locator('#email:invalid')).toBeFocused();
  });

  test('TC004 - Để trống mật khẩu', async ({ page }) => {
    await dangKy(page, { hoTen: 'Nguyễn Văn Test', email: emailMoi(), matKhau: '' });

    await expect(page.locator('#password:invalid')).toBeFocused();
  });

  test('TC005 - Mật khẩu dưới 6 ký tự', async ({ page }) => {
    await dangKy(page, { hoTen: 'Nguyễn Văn Test', email: emailMoi(), matKhau: '123' });

    await expect(page.locator('.toast')).toContainText('ít nhất 6 ký tự');
  });

  test('TC006 - Nhập lại mật khẩu không khớp', async ({ page }) => {
    await dangKy(page, { hoTen: 'Nguyễn Văn Test', email: emailMoi(), matKhau: '123456', nhapLai: '123457' });

    await expect(page.locator('.toast')).toContainText('không khớp');
  });

  test('TC007 - Email thiếu @', async ({ page }) => {
    await dangKy(page, { hoTen: 'Nguyễn Văn Test', email: 'testgmail.com', matKhau: '123456' });

    await expect(page.locator('#email:invalid')).toBeFocused();
  });

  test('TC008 - Họ tên có ký tự đặc biệt', async ({ page }) => {
    await dangKy(page, { hoTen: '@#$%', email: emailMoi(), matKhau: '123456' });

    await expect(page.locator('.toast')).toContainText('Họ và tên không hợp lệ');
  });
});
