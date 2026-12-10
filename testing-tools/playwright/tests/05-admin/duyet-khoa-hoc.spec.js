// PHẦN 5 - ADMIN: duyệt khóa học và thống kê (TC078, TC079, TC085)
const { test, expect } = require('@playwright/test');
const {
  ADMIN, taoGiangVien, layToken, goiApi, dangNhapNhanh, taoKhoaHoc, xoaKhoaHoc, tuBamOK,
} = require('../../helpers/auth');

test.describe('Duyệt khóa học', () => {
  let giangVien, token, id, tieuDe;

  // Trước mỗi test: giảng viên gửi 1 khóa học, admin mở trang duyệt
  test.beforeEach(async ({ page, request }) => {
    giangVien = await taoGiangVien(request);
    token = (await layToken(request, giangVien)).token;
    tieuDe = `Khoa hoc cho duyet ${Date.now()}`;
    id = await taoKhoaHoc(request, token, tieuDe);

    await dangNhapNhanh(page, request, ADMIN);
    tuBamOK(page);
    await page.goto('/admin-courses.html');
  });

  // Sau mỗi test: xóa khóa học đó
  test.afterEach(async ({ request }) => {
    await xoaKhoaHoc(request, token, id);
  });

  test('TC078 - Duyệt khóa học: khách xem được', async ({ page, browser }) => {
    await page.locator(`#row-${id}`).getByRole('button', { name: 'Duyệt' }).click();
    await expect(page.locator('.toast')).toContainText('Đã phê duyệt');

    const khach = await browser.newPage({ baseURL: 'http://localhost:3000' });
    await khach.goto(`/course.html?id=${id}`);
    await expect(khach.getByRole('heading', { name: tieuDe })).toBeVisible();
    await khach.close();
  });

  test('TC079 - Từ chối khóa học: giảng viên thấy "Từ chối"', async ({ page, browser, request }) => {
    await page.locator(`#row-${id}`).getByRole('button', { name: 'Từ chối' }).click();
    await expect(page.locator('.toast')).toContainText('Đã từ chối');

    const trangGV = await browser.newPage({ baseURL: 'http://localhost:3000' });
    await dangNhapNhanh(trangGV, request, giangVien);
    await trangGV.goto('/instructor.html');
    await expect(trangGV.locator('tr', { hasText: tieuDe })).toContainText('Từ chối');
    await trangGV.close();
  });
});

test.describe('Thống kê', () => {
  test('TC085 - Trang tổng quan hiện đúng số liệu', async ({ page, request }) => {
    // Lấy số liệu từ server để so với số hiện trên màn hình
    const { token } = await layToken(request, ADMIN);
    const res = await goiApi(request, token, 'get', '/admin/stats/overview');
    const soLieu = (await res.json()).data;

    await dangNhapNhanh(page, request, ADMIN);
    await page.goto('/admin-dashboard.html');
    const o = (nhan) => page.locator('.stat-card', { hasText: nhan }).locator('.stat-value');
    await expect(o('Tổng người dùng')).toHaveText(String(soLieu.total_users));
    await expect(o('Tổng khóa học')).toHaveText(String(soLieu.total_courses));
    await expect(o('Tổng đơn hàng')).toHaveText(String(soLieu.total_orders));
  });
});
