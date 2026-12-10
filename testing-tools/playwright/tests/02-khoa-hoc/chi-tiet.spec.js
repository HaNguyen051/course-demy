// PHẦN 2 - KHÓA HỌC: kiểm thử CHI TIẾT KHÓA HỌC và YÊU THÍCH (TC031 - TC036)
const { test, expect } = require('@playwright/test');
const { taoHocVien, dangNhapNhanh, timKhoaHoc, tien } = require('../../helpers/auth');

test.describe('Chi tiết khóa học', () => {
  test('TC031 - Xem chi tiết khóa học', async ({ page, request }) => {
    const khoaHoc = await timKhoaHoc(request, 'Figma');
    await page.goto('/index.html');
    await page.getByRole('link', { name: khoaHoc.title }).last().click();

    await expect(page.getByRole('heading', { name: khoaHoc.title })).toBeVisible();
    await expect(page.locator('.price-display')).toHaveText(tien(khoaHoc.price));
    await expect(page.locator('#btn-action')).toContainText('Đăng nhập để mua'); // vì chưa đăng nhập
  });

  test('TC033 - Mở khóa học không tồn tại', async ({ page }) => {
    await page.goto('/course.html?id=999999');

    await expect(page.getByText('Không tìm thấy khóa học')).toBeVisible();
  });
});

test.describe('Yêu thích', () => {
  test('TC034, TC035, TC036 - Thêm, xem và bỏ yêu thích', async ({ page, request }) => {
    const khoaHoc = await timKhoaHoc(request, 'Figma');
    await dangNhapNhanh(page, request, await taoHocVien(request));
    const nutYeuThich = page.locator('#btn-wish-detail');

    await test.step('TC034 - Thêm yêu thích', async () => {
      await page.goto(`/course.html?id=${khoaHoc.id}`);
      await nutYeuThich.click();
      await expect(nutYeuThich).toContainText('Đã yêu thích');
    });

    await test.step('TC036 - Khóa học có trong trang Yêu thích', async () => {
      await page.goto('/wishlist.html');
      await expect(page.locator('#wishlist-container')).toContainText(khoaHoc.title);
    });

    await test.step('TC035 - Bỏ yêu thích: danh sách trống', async () => {
      await page.goto(`/course.html?id=${khoaHoc.id}`);
      await nutYeuThich.click();
      await expect(nutYeuThich).toContainText('Thêm yêu thích');
      await page.goto('/wishlist.html');
      await expect(page.locator('#wishlist-container')).toContainText('đang trống');
    });
  });
});
