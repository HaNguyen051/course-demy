// PHẦN 2 - KHÓA HỌC: kiểm thử TÌM KIẾM và BỘ LỌC (TC019 - TC030)
const { test, expect } = require('@playwright/test');

const theKhoaHoc = (page) => page.locator('.course-card'); // mỗi khóa học là 1 thẻ

// Gõ từ khóa rồi nhấn Enter, đợi server trả kết quả
async function timKiem(page, tuKhoa) {
  const ketQua = page.waitForResponse((r) => r.url().includes('/api/courses?'));
  await page.fill('#search-input', tuKhoa);
  await page.press('#search-input', 'Enter');
  await ketQua;
}

// Lấy con số trong từng thẻ khóa học, ví dụ giá "299.000₫" -> 299000
const layGia = async (page) =>
  (await page.locator('.course-card .price').allTextContents()).map((chu) => Number(chu.replace(/\D/g, '')));
const laySao = async (page) =>
  (await page.locator('.course-card .rating-val').allTextContents()).map(Number);

// Trước mỗi test: mở trang chủ, đợi danh sách khóa học hiện ra
test.beforeEach(async ({ page }) => {
  await page.goto('/index.html');
  await expect(theKhoaHoc(page).first()).toBeVisible();
});

test.describe('Tìm kiếm', () => {
  test('TC019 - Tìm theo tên khóa học', async ({ page }) => {
    await timKiem(page, 'Figma');

    await expect(theKhoaHoc(page)).toHaveCount(1);
    await expect(theKhoaHoc(page)).toContainText('Figma');
  });

  test('TC020 - Tìm theo tên giảng viên', async ({ page }) => {
    await timKiem(page, 'Le Van Hung');

    await expect(theKhoaHoc(page).filter({ hasNotText: 'Le Van Hung' })).toHaveCount(0);
    await expect(theKhoaHoc(page).first()).toBeVisible();
  });

  // Data-driven: cùng 1 cách kiểm tra cho nhiều từ khóa
  const tuKhoaLa = [
    { ma: 'TC021', ten: 'Từ khóa không tồn tại', tuKhoa: 'ABCXYZ' },
    { ma: 'TC022', ten: 'Ký tự đặc biệt', tuKhoa: '@#$' },
    { ma: 'TC023', ten: 'Từ khóa 300 ký tự', tuKhoa: 'a'.repeat(300) },
  ];
  for (const d of tuKhoaLa) {
    test(`${d.ma} - ${d.ten}`, async ({ page }) => {
      await timKiem(page, d.tuKhoa);
      await expect(page.getByText('Không tìm thấy khóa học phù hợp')).toBeVisible();
    });
  }

  test('TC024 - Chỉ gõ khoảng trắng: hiện toàn bộ', async ({ page }) => {
    const banDau = await theKhoaHoc(page).count();
    await timKiem(page, '   ');

    await expect(theKhoaHoc(page)).toHaveCount(banDau);
  });
});

test.describe('Bộ lọc', () => {
  test('TC025 - Lọc theo danh mục', async ({ page }) => {
    await page.selectOption('#category-filter', { label: 'Lap trinh' });

    const nhan = page.locator('.course-card .badge-outline', { hasText: /^Lap trinh$/ });
    await expect(theKhoaHoc(page).filter({ hasNot: page.locator('.badge-outline', { hasText: /^Lap trinh$/ }) })).toHaveCount(0);
    await expect(nhan.first()).toBeVisible();
  });

  test('TC026 - Lọc theo giá tối đa 300.000đ', async ({ page }) => {
    await page.fill('#max-price', '300000');
    await page.getByRole('button', { name: 'Tìm kiếm' }).click();

    await expect(async () => {
      const gia = await layGia(page);
      expect(gia.length).toBeGreaterThan(0);
      expect(Math.max(...gia)).toBeLessThanOrEqual(300000);
    }).toPass({ timeout: 5000 });
  });

  test('TC027 - Lọc từ 4 sao trở lên', async ({ page }) => {
    await page.selectOption('#rating-filter', '4');

    await expect(theKhoaHoc(page).filter({ hasText: 'Chưa có đánh giá' })).toHaveCount(0);
    const sao = await laySao(page);
    expect(sao.length).toBeGreaterThan(0);
    expect(Math.min(...sao)).toBeGreaterThanOrEqual(4);
  });

  test('TC028 - Lọc theo cấp độ Cơ bản', async ({ page }) => {
    await page.selectOption('#level-filter', 'beginner');

    await expect(theKhoaHoc(page).filter({ hasNotText: '🟢 Cơ bản' })).toHaveCount(0);
    await expect(theKhoaHoc(page).first()).toBeVisible();
  });

  test('TC029 - Kết hợp danh mục + giá + đánh giá', async ({ page }) => {
    await page.selectOption('#category-filter', { label: 'Lap trinh' });
    await page.selectOption('#rating-filter', '4');
    await page.fill('#max-price', '300000');
    await page.getByRole('button', { name: 'Tìm kiếm' }).click();

    await expect(theKhoaHoc(page)).toHaveCount(1);
    await expect(theKhoaHoc(page)).toContainText('Lap trinh Python');
  });

  test('TC030 - Xóa lọc: quay về danh sách ban đầu', async ({ page }) => {
    const banDau = await theKhoaHoc(page).count();
    await timKiem(page, 'Figma');
    await expect(theKhoaHoc(page)).toHaveCount(1);

    await page.getByRole('button', { name: 'Xóa lọc' }).click();
    await expect(theKhoaHoc(page)).toHaveCount(banDau);
    await expect(page.locator('#search-input')).toHaveValue('');
  });
});
