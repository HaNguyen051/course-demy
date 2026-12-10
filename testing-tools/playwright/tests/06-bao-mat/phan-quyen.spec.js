// PHẦN 6 - BẢO MẬT: phân quyền (ai được vào trang nào)
const { test, expect } = require('@playwright/test');
const { taoHocVien, taoGiangVien, dangNhapNhanh, nutDangXuat } = require('../../helpers/auth');

test.describe('Khách chưa đăng nhập: bị đưa về trang đăng nhập', () => {
  for (const trang of ['/cart.html', '/my-courses.html', '/wallet.html', '/instructor.html', '/admin-users.html']) {
    test(`Khách mở ${trang}`, async ({ page }) => {
      await page.goto(trang);
      await expect(page).toHaveURL(/login\.html/);
    });
  }
});

test.describe('Sai vai trò: bị đưa về trang chủ', () => {
  for (const trang of ['/admin-users.html', '/admin-dashboard.html', '/instructor.html']) {
    test(`Học viên mở ${trang}`, async ({ page, request }) => {
      await dangNhapNhanh(page, request, await taoHocVien(request));
      await page.goto(trang);
      await expect(page).toHaveURL(/index\.html/);
    });
  }

  test('Giảng viên mở /admin-users.html', async ({ page, request }) => {
    await dangNhapNhanh(page, request, await taoGiangVien(request));
    await page.goto('/admin-users.html');
    await expect(page).toHaveURL(/index\.html/);
  });
});

test.describe('Cố tình vượt quyền', () => {
  test('Học viên sửa dữ liệu trình duyệt để giả làm admin: server vẫn chặn', async ({ page, request }) => {
    await dangNhapNhanh(page, request, await taoHocVien(request));
    await page.evaluate(() => {
      const user = JSON.parse(sessionStorage.getItem('user'));
      user.role = 'admin'; // kẻ tấn công tự đổi vai trò của mình
      sessionStorage.setItem('user', JSON.stringify(user));
    });
    await page.goto('/admin-users.html');

    // Giao diện bị lừa nên trang mở được, nhưng server không trả dữ liệu
    await expect(page.locator('#content')).toContainText('không có quyền');
    await expect(page.locator('tbody tr')).toHaveCount(0);
  });

  test('TC092 - Đăng xuất xong không vào lại được trang cá nhân', async ({ page, request }) => {
    await dangNhapNhanh(page, request, await taoHocVien(request));
    await page.goto('/cart.html');
    await nutDangXuat(page).click();
    await expect(page.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible();

    await page.goto('/cart.html');
    await expect(page).toHaveURL(/login\.html/);
  });
});
