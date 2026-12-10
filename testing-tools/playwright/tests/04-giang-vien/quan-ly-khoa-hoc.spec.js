// PHẦN 4 - GIẢNG VIÊN: quản lý khóa học (TC065 - TC067, TC077)
const { test, expect } = require('@playwright/test');
const {
  taoGiangVien, layToken, goiApi, dangNhapNhanh, taoKhoaHoc, xoaKhoaHoc, tuBamOK, tien,
} = require('../../helpers/auth');

let token; // token của giảng viên đang dùng

// Trước mỗi test: tạo giảng viên mới và đăng nhập
test.beforeEach(async ({ page, request }) => {
  const giangVien = await taoGiangVien(request);
  token = (await layToken(request, giangVien)).token;
  await dangNhapNhanh(page, request, giangVien);
});

// Sau mỗi test: xóa các khóa học vừa tạo để không để lại rác
test.afterEach(async ({ request }) => {
  const res = await goiApi(request, token, 'get', '/instructor/courses');
  for (const khoaHoc of (await res.json()).data) await xoaKhoaHoc(request, token, khoaHoc.id);
});

test.describe('Giảng viên', () => {
  test('TC065 - Tạo khóa học mới', async ({ page }) => {
    await page.goto('/instructor-course-form.html');
    await page.fill('#title', 'Lap trinh C# co ban');
    await page.fill('#description', 'Khóa học tạo bởi Playwright');
    await page.fill('#price', '250000');
    await page.selectOption('#category_id', { label: 'Lap trinh' });
    await page.getByText('🟡 Trung cấp').click();
    await page.click('#submit-btn');

    await expect(page.locator('.toast')).toContainText('Tạo thành công');
    await expect(page).toHaveURL(/instructor-course-form\.html\?id=\d+/); // chuyển sang trang sửa

    // Khóa học nằm trong danh sách, trạng thái "Chờ duyệt"
    await page.goto('/instructor.html');
    const dong = page.locator('tr', { hasText: 'Lap trinh C# co ban' });
    await expect(dong).toContainText('Chờ duyệt');
    await expect(dong).toContainText(tien(250000));
  });

  test('TC066 - Tạo khóa học để trống tiêu đề', async ({ page }) => {
    await page.goto('/instructor-course-form.html');
    await page.fill('#price', '100000');
    await page.click('#submit-btn');

    await expect(page.locator('#title:invalid')).toBeFocused();
  });

  test('TC067 - Sửa giá khóa học', async ({ page, request }) => {
    const id = await taoKhoaHoc(request, token, 'Khoa hoc can sua gia', 100000);

    await page.goto(`/instructor-course-form.html?id=${id}`);
    await expect(page.locator('#price')).toHaveValue('100000'); // đợi tải xong dữ liệu cũ
    await page.fill('#price', '350000');
    await page.click('#submit-btn');
    await expect(page.locator('.toast')).toContainText('Cập nhật thành công');

    await page.goto('/instructor.html');
    await expect(page.locator('tr', { hasText: 'Khoa hoc can sua gia' })).toContainText(tien(350000));
  });

  test('TC077 - Xóa khóa học', async ({ page, request }) => {
    await taoKhoaHoc(request, token, 'Khoa hoc can xoa');

    await page.goto('/instructor.html');
    const dong = page.locator('tr', { hasText: 'Khoa hoc can xoa' });
    tuBamOK(page);
    await dong.getByRole('button').click();

    await expect(page.locator('.toast')).toContainText('Đã xóa khóa học');
    await expect(dong).toHaveCount(0);
  });

  test('Khách không xem được khóa học đang chờ duyệt', async ({ browser, request }) => {
    const id = await taoKhoaHoc(request, token, 'Khoa hoc chua duyet');

    const khach = await browser.newPage({ baseURL: 'http://localhost:3000' }); // trình duyệt khác, chưa đăng nhập
    await khach.goto(`/course.html?id=${id}`);
    await expect(khach.locator('.empty-state')).toContainText('Về trang chủ');
    await expect(khach.getByText('Khoa hoc chua duyet')).toHaveCount(0);
    await khach.close();
  });
});
