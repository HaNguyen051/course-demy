// PHẦN 5 - ADMIN: quản lý người dùng và danh mục (TC080, TC081, TC086)
const { test, expect } = require('@playwright/test');
const { ADMIN, taoHocVien, dangNhapNhanh, dangNhap, adminKhoa, nutDangXuat, tuBamOK } = require('../../helpers/auth');

// Admin mở trang người dùng và tìm 1 người theo email
async function timNguoiDung(page, request, email) {
  await dangNhapNhanh(page, request, ADMIN);
  await page.goto('/admin-users.html');
  await page.fill('#search-input', email);
  await expect(page.locator('tbody tr')).toHaveCount(1);
  return page.locator('tbody tr', { hasText: email });
}

// Mở 1 trình duyệt khác cho người dùng kia (độc lập với admin)
const trinhDuyetKhac = (browser) => browser.newPage({ baseURL: 'http://localhost:3000' });

test.describe('Quản lý người dùng', () => {
  test('TC080 - Khóa tài khoản: không đăng nhập được nữa', async ({ page, request, browser }) => {
    const hocVien = await taoHocVien(request);
    const dong = await timNguoiDung(page, request, hocVien.email);
    await dong.locator('.toggle-slider').click();
    await expect(page.locator('.toast')).toContainText('Đã khóa tài khoản');

    const trangHV = await trinhDuyetKhac(browser);
    await dangNhap(trangHV, hocVien.email, hocVien.matKhau);
    await expect(trangHV.locator('.toast')).toContainText('Tài khoản đã bị khóa');
    await trangHV.close();
  });

  // File test case ghi: "bị khóa ngay lập tức, bị đăng xuất khỏi hệ thống"
  test('TC080b - [BUG] Người đang đăng nhập bị khóa thì phải bị đăng xuất', async ({ page, request }) => {
    const hocVien = await taoHocVien(request);
    await dangNhapNhanh(page, request, hocVien);
    await adminKhoa(request, hocVien.id);

    await page.goto('/cart.html');
    await expect(page, 'Đã bị khóa mà vẫn ở trong trang giỏ hàng').toHaveURL(/login\.html/);
  });

  test('TC081 - Mở khóa tài khoản: đăng nhập lại được', async ({ page, request, browser }) => {
    const hocVien = await taoHocVien(request);
    await adminKhoa(request, hocVien.id);
    const dong = await timNguoiDung(page, request, hocVien.email);
    await dong.locator('.toggle-slider').click();
    await expect(page.locator('.toast')).toContainText('Đã mở khóa');

    const trangHV = await trinhDuyetKhac(browser);
    await dangNhap(trangHV, hocVien.email, hocVien.matKhau);
    await expect(nutDangXuat(trangHV)).toBeVisible();
    await trangHV.close();
  });

  test('TC086 - Đổi học viên thành giảng viên', async ({ page, request, browser }) => {
    const hocVien = await taoHocVien(request);
    const dong = await timNguoiDung(page, request, hocVien.email);
    await dong.getByRole('button', { name: 'Đổi vai trò' }).click();
    await page.click('#btn-confirm-role'); // hộp thoại đã chọn sẵn "Giảng viên"
    await expect(page.locator('.toast')).toContainText('Đã đổi vai trò');

    const trangHV = await trinhDuyetKhac(browser);
    await dangNhap(trangHV, hocVien.email, hocVien.matKhau);
    await expect(trangHV.getByRole('link', { name: 'Giảng dạy' })).toBeVisible(); // có menu của giảng viên
    await trangHV.close();
  });
});

test.describe('Quản lý danh mục', () => {
  test.beforeEach(async ({ page, request }) => {
    await dangNhapNhanh(page, request, ADMIN);
    tuBamOK(page);
    await page.goto('/admin-categories.html');
  });

  test('Thêm rồi xóa danh mục', async ({ page }) => {
    const ten = `Danh muc ${Date.now()}`;
    const dong = page.locator('tr', { hasText: ten });

    await page.getByRole('button', { name: 'Thêm danh mục' }).click();
    await page.fill('#cat-name', ten);
    await page.click('#modal-submit-btn');
    await expect(dong).toBeVisible();

    await dong.getByRole('button', { name: 'Xóa' }).click();
    await expect(dong).toHaveCount(0);
  });

  test('Không xóa được danh mục đang có khóa học', async ({ page }) => {
    const dong = page.locator('tr', { has: page.locator('strong', { hasText: /^Lap trinh$/ }) });
    await dong.getByRole('button', { name: 'Xóa' }).click();

    await expect(page.locator('.toast-error')).toBeVisible();
    await expect(dong).toBeVisible();
  });
});
