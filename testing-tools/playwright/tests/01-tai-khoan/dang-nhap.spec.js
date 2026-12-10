// PHẦN 1 - TÀI KHOẢN: kiểm thử ĐĂNG NHẬP (TC009 - TC018 trong file test case)
const { test, expect } = require('@playwright/test');
const { dangNhap, taoHocVien, adminKhoa, nutDangXuat } = require('../../helpers/auth');

test.describe('Đăng nhập', () => {
  test('TC009 - Đăng nhập đúng', async ({ page }) => {
    await dangNhap(page, 'student1@example.com', '123456');

    await expect(nutDangXuat(page)).toBeVisible();
    await expect(page.locator('.nav-avatar .avatar-circle')).toHaveText('N'); // Nguyen Van An
  });

  test('TC010 - Sai mật khẩu', async ({ page, request }) => {
    const hocVien = await taoHocVien(request);
    await dangNhap(page, hocVien.email, 'wrongpass');

    await expect(page.locator('#warn-msg')).toContainText('Email hoặc mật khẩu không đúng');
    await expect(page).toHaveURL(/login\.html/);
  });

  test('TC011 - Email không tồn tại', async ({ page }) => {
    await dangNhap(page, 'wrongmail@gmail.com', '123456');

    await expect(page.locator('.toast')).toContainText('Email hoặc mật khẩu không đúng');
  });

  // Data-driven: 1 đoạn code, chạy với 3 bộ dữ liệu -> thành 3 test
  const duLieuSai = [
    { ma: 'TC012', ten: 'Để trống email', email: '', matKhau: '123456', oLoi: '#email' },
    { ma: 'TC013', ten: 'Để trống mật khẩu', email: 'student1@example.com', matKhau: '', oLoi: '#password' },
    { ma: 'TC014', ten: 'Email sai định dạng', email: 'examplegmail.com', matKhau: '123456', oLoi: '#email' },
  ];
  for (const d of duLieuSai) {
    test(`${d.ma} - ${d.ten}`, async ({ page }) => {
      await dangNhap(page, d.email, d.matKhau);
      await expect(page.locator(`${d.oLoi}:invalid`)).toBeFocused();
    });
  }

  test('TC015 - Tài khoản bị admin khóa', async ({ page, request }) => {
    const hocVien = await taoHocVien(request);
    await adminKhoa(request, hocVien.id);

    await dangNhap(page, hocVien.email, hocVien.matKhau);
    await expect(page.locator('.toast')).toContainText('Tài khoản đã bị khóa');
  });

  // Test này FAIL vì web có bug thật: khóa xong là hết hạn ngay (lưu giờ UTC, đọc lại theo giờ Việt Nam)
  test('TC016 - [BUG] Sai mật khẩu 5 lần phải khóa 15 phút', async ({ page, request }) => {
    const hocVien = await taoHocVien(request);

    await test.step('Nhập sai lần 1 đến 4: báo số lần còn lại', async () => {
      for (let lan = 1; lan <= 4; lan++) {
        await dangNhap(page, hocVien.email, 'saimatkhau');
        await expect(page.locator('#warn-msg')).toContainText(`Còn lại ${5 - lan} lần`);
      }
    });

    await test.step('Nhập sai lần 5: báo tài khoản bị khóa', async () => {
      await dangNhap(page, hocVien.email, 'saimatkhau');
      await expect(page.locator('#lockout-banner')).toBeVisible();
    });

    await test.step('Nhập ĐÚNG mật khẩu ngay sau đó: vẫn phải bị khóa', async () => {
      await dangNhap(page, hocVien.email, hocVien.matKhau);
      await expect(page.locator('#lockout-banner'), 'Tài khoản đang bị khóa mà vẫn đăng nhập được').toBeVisible();
    });
  });

  // Bỏ qua vì sẽ gửi email thật ra ngoài -> kiểm thử thủ công
  test.skip('TC017 - Quên mật khẩu', async () => {});

  // "Tắt trình duyệt mở lại" = mở trình duyệt mới nhưng giữ dữ liệu đã lưu (storageState)
  for (const ghiNho of [true, false]) {
    test(`TC018 - ${ghiNho ? 'Có' : 'Không'} tích "Duy trì đăng nhập"`, async ({ page, browser }) => {
      await page.goto('/login.html');
      await page.fill('#email', 'student1@example.com');
      await page.fill('#password', '123456');
      if (ghiNho) await page.check('#remember-me');
      await page.click('#login-btn');
      await expect(nutDangXuat(page)).toBeVisible();

      const trinhDuyetMoi = await browser.newContext({
        baseURL: 'http://localhost:3000',
        storageState: await page.context().storageState(),
      });
      const trangMoi = await trinhDuyetMoi.newPage();
      await trangMoi.goto('/index.html');
      await expect(trangMoi.locator('#navbar')).not.toBeEmpty();
      await expect(nutDangXuat(trangMoi)).toBeVisible({ visible: ghiNho }); // có tích: còn đăng nhập
      await trinhDuyetMoi.close();
    });
  }
});
