// PHẦN 3 - MÃ GIẢM GIÁ và THANH TOÁN (TC039, TC043 - TC047)
// Làm thủ công: TC044 (cần mã đã hết hạn), TC048 - TC049 (cần ví MoMo thật)
const { test, expect } = require('@playwright/test');
const {
  dangKy, dangNhap, emailMoi, nutDangXuat, taoHocVien, layToken, goiApi, dangNhapNhanh, timKhoaHoc, tien,
} = require('../../helpers/auth');

// Tạo học viên đã có sẵn 1 khóa học trong giỏ, rồi mở trang thanh toán
async function moTrangThanhToan(page, request, tenKhoaHoc) {
  const khoaHoc = await timKhoaHoc(request, tenKhoaHoc);
  const hocVien = await taoHocVien(request);
  const { token } = await layToken(request, hocVien);
  await goiApi(request, token, 'post', '/cart', { course_id: khoaHoc.id });
  await dangNhapNhanh(page, request, hocVien);
  await page.goto('/checkout.html');
  await expect(page.locator('#val-total')).toHaveText(tien(khoaHoc.price));
  return khoaHoc;
}

async function nhapMa(page, ma) {
  await page.fill('#coupon-input', ma);
  await page.click('#btn-apply-coupon');
}

// Mã WELCOME20: giảm 20%, tối đa 100.000đ
const giaSauWelcome20 = (gia) => gia - Math.min(gia * 0.2, 100000);

test.describe('Mã giảm giá', () => {
  test('TC043 - Mã hợp lệ: giảm đúng số tiền', async ({ page, request }) => {
    const khoaHoc = await moTrangThanhToan(page, request, 'Figma');
    await nhapMa(page, 'WELCOME20');

    await expect(page.locator('#coupon-result')).toContainText('Áp dụng thành công');
    await expect(page.locator('#val-total')).toHaveText(tien(giaSauWelcome20(khoaHoc.price)));
  });

  test('TC045 - Mã không tồn tại', async ({ page, request }) => {
    const khoaHoc = await moTrangThanhToan(page, request, 'Figma');
    await nhapMa(page, 'SAISAI123');

    await expect(page.locator('#coupon-error')).toContainText('không tồn tại');
    await expect(page.locator('#val-total')).toHaveText(tien(khoaHoc.price)); // giá không đổi
  });

  test('TC046 - Đơn chưa đạt giá trị tối thiểu', async ({ page, request }) => {
    await moTrangThanhToan(page, request, 'Tieng Anh'); // giá 199.000đ, mã SAVE50K cần từ 200.000đ
    await nhapMa(page, 'SAVE50K');

    await expect(page.locator('#coupon-error')).toContainText('chưa đạt giá trị tối thiểu');
  });

  test('TC047 - [BUG] Xóa mã đã nhập: giá phải quay về ban đầu', async ({ page, request }) => {
    const khoaHoc = await moTrangThanhToan(page, request, 'Figma');
    await nhapMa(page, 'WELCOME20');
    await expect(page.locator('#coupon-result')).toContainText('Áp dụng thành công');

    await nhapMa(page, ''); // xóa trắng ô mã rồi bấm Áp dụng
    await expect(page.locator('#val-total'), 'Đã xóa mã mà vẫn hiện giá giảm').toHaveText(tien(khoaHoc.price));
  });
});

test.describe('Thanh toán', () => {
  // Đi hết luồng thật trên giao diện, không dùng lối tắt nào
  test('Luồng mua hàng đầy đủ: từ đăng ký đến nhận khóa học', async ({ page }) => {
    const email = emailMoi();
    let tenKhoaHoc;

    await test.step('1. Đăng ký và đăng nhập', async () => {
      await dangKy(page, { hoTen: 'Khách Mua Hàng', email, matKhau: '123456' });
      await expect(page).toHaveURL(/login\.html/);
      await dangNhap(page, email, '123456');
      await expect(nutDangXuat(page)).toBeVisible();
    });

    await test.step('2. Tìm khóa học Python và thêm vào giỏ', async () => {
      await page.fill('#search-input', 'Lap trinh Python');
      await page.press('#search-input', 'Enter');
      await expect(page.locator('.course-card')).toHaveCount(1);
      tenKhoaHoc = await page.locator('.card-title').textContent();
      await page.locator('.card-title a').click();
      await page.click('#btn-action');
      await expect(page.locator('#btn-action')).toContainText('Đã thêm vào giỏ');
    });

    await test.step('3. Vào giỏ hàng và thanh toán', async () => {
      await page.click('#btn-action'); // nút này giờ dẫn tới giỏ hàng
      await page.locator('a[href="/checkout.html"]').click();
      await page.click('#btn-checkout');
      await expect(page.locator('.toast')).toContainText('Thanh toán thành công');
    });

    await test.step('4. Khóa học nằm trong "Khóa học của tôi"', async () => {
      await expect(page).toHaveURL(/my-courses\.html/);
      await expect(page.locator('.my-course-title')).toHaveText(tenKhoaHoc);
    });

    await test.step('5. TC039 - Không mua lại được khóa học đã sở hữu', async () => {
      await page.goto('/index.html');
      await page.locator('.card-title a', { hasText: tenKhoaHoc }).click();
      await expect(page.locator('.enrolled-banner')).toContainText('đã sở hữu');
    });
  });

  test('Vào trang thanh toán khi giỏ trống', async ({ page, request }) => {
    await dangNhapNhanh(page, request, await taoHocVien(request));
    await page.goto('/checkout.html');

    await expect(page.getByText('Giỏ hàng trống')).toBeVisible();
  });
});
