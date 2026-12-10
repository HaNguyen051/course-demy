// PHẦN 3 - GIỎ HÀNG (TC037 - TC042)
const { test, expect } = require('@playwright/test');
const { taoHocVien, dangNhapNhanh, timKhoaHoc, tuBamOK, tien } = require('../../helpers/auth');

// Trước mỗi test: tạo học viên mới (giỏ rỗng) và đăng nhập
test.beforeEach(async ({ page, request }) => {
  await dangNhapNhanh(page, request, await taoHocVien(request));
});

async function themVaoGio(page, khoaHoc) {
  await page.goto(`/course.html?id=${khoaHoc.id}`);
  await page.click('#btn-action');
  await expect(page.locator('#btn-action')).toContainText('Đã thêm vào giỏ');
}

test.describe('Giỏ hàng', () => {
  test('TC037 - Thêm khóa học vào giỏ', async ({ page, request }) => {
    const khoaHoc = await timKhoaHoc(request, 'Figma');
    await themVaoGio(page, khoaHoc);

    await page.goto('/cart.html');
    await expect(page.locator('.cart-item')).toHaveCount(1);
    await expect(page.locator('.cart-item-title')).toContainText(khoaHoc.title);
    await expect(page.locator('#summary-total')).toHaveText(tien(khoaHoc.price));
  });

  test('TC040 - Không thêm trùng được: nút đổi thành "Xem trong giỏ hàng"', async ({ page, request }) => {
    await themVaoGio(page, await timKhoaHoc(request, 'Figma'));

    await page.reload();
    await expect(page.locator('#btn-action')).toContainText('Xem trong giỏ hàng');
  });

  test('TC041 - Xóa khỏi giỏ: tổng tiền tính lại', async ({ page, request }) => {
    const figma = await timKhoaHoc(request, 'Figma');
    const python = await timKhoaHoc(request, 'Lap trinh Python');
    await themVaoGio(page, figma);
    await themVaoGio(page, python);

    await page.goto('/cart.html');
    await expect(page.locator('#summary-total')).toHaveText(tien(figma.price + python.price));

    tuBamOK(page); // web sẽ hỏi "Bạn có chắc muốn xóa?"
    await page.locator(`#cart-item-${figma.id} .remove-btn`).click();
    await expect(page.locator('.cart-item')).toHaveCount(1);
    await expect(page.locator('#summary-total')).toHaveText(tien(python.price));
  });

  test('TC042 - Xem giỏ hàng trống', async ({ page }) => {
    await page.goto('/cart.html');

    await expect(page.getByText('Giỏ hàng của bạn đang trống')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Khám phá khóa học' })).toBeVisible();
  });

  // Điểm mạnh của Playwright: giả lập server hỏng mà không cần làm hỏng server thật
  test('Giả lập server lỗi 500: web phải báo lỗi và cho thử lại', async ({ page }) => {
    await page.route('**/api/cart', (route) =>
      route.fulfill({ status: 500, json: { success: false, message: 'Lỗi server' } }));
    await page.goto('/cart.html');

    await expect(page.locator('#cart-layout')).toContainText('Không thể tải giỏ hàng');
    await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  });
});
