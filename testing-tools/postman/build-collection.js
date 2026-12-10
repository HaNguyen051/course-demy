// Script sinh file Postman collection + environment cho CourseDemy.
// Chạy: node build-collection.js  (tạo ra 2 file JSON cùng thư mục)
const fs = require('fs');
const path = require('path');

const lines = (s) => s.trim().split('\n').map((l) => l.replace(/^ {6}/, ''));

function req(name, method, url, { auth, body, test, pre, description } = {}) {
  const item = {
    name,
    request: {
      method,
      header: body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
      url: {
        raw: '{{base_url}}' + url,
        host: ['{{base_url}}'],
        path: url.split('?')[0].split('/').filter(Boolean),
      },
    },
    event: [],
  };
  const q = url.split('?')[1];
  if (q) item.request.url.query = q.split('&').map((kv) => { const [key, value] = kv.split('='); return { key, value }; });
  if (description) item.request.description = description;
  if (auth === 'none') item.request.auth = { type: 'noauth' };
  else if (auth) item.request.auth = { type: 'bearer', bearer: [{ key: 'token', value: auth, type: 'string' }] };
  if (body !== undefined) item.request.body = { mode: 'raw', raw: typeof body === 'string' ? body : JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
  if (pre) item.event.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: lines(pre) } });
  if (test) item.event.push({ listen: 'test', script: { type: 'text/javascript', exec: lines(test) } });
  return item;
}
const folder = (name, items, description) => ({ name, description, item: items });
const status = (code, label) => `pm.test("${label || 'Status ' + code}", () => pm.response.to.have.status(${code}));`;
const failMsg = `pm.test("success = false, có message lỗi", () => {
        const b = pm.response.json();
        pm.expect(b.success).to.be.false;
        pm.expect(b.message).to.be.a("string").and.not.empty;
      });`;

const loginTest = (role, varName) => `
      ${status(200)}
      pm.test("Trả về token và đúng vai trò ${role}", () => {
        const b = pm.response.json();
        pm.expect(b.success).to.be.true;
        pm.expect(b.data.token).to.be.a("string");
        pm.expect(b.data.user.role).to.eql("${role}");
      });
      pm.test("Không trả về mật khẩu trong response", () => {
        pm.expect(pm.response.json().data.user).to.not.have.property("password");
      });
      pm.environment.set("${varName}", pm.response.json().data.token);`;

// ───────────────────────── 0. AUTH ─────────────────────────
const auth = folder('0. Auth (chạy đầu tiên)', [
  req('A01 - Đăng nhập student1', 'POST', '/auth/login', { auth: 'none', body: { email: 'student1@example.com', password: '123456' }, test: loginTest('student', 'token_student') }),
  req('A02 - Đăng nhập instructor1', 'POST', '/auth/login', { auth: 'none', body: { email: 'instructor1@example.com', password: '123456' }, test: loginTest('instructor', 'token_instructor') }),
  req('A03 - Đăng nhập admin', 'POST', '/auth/login', { auth: 'none', body: { email: 'admin@coursedemy.com', password: 'admin123' }, test: loginTest('admin', 'token_admin') }),
  req('A04 - Lấy thông tin tài khoản (/me)', 'GET', '/auth/me', { auth: '{{token_student}}', test: `
      ${status(200)}
      pm.test("Đúng email student1", () => pm.expect(pm.response.json().data.email).to.eql("student1@example.com"));
      pm.test("Đúng schema", () => pm.response.to.have.jsonSchema({
        type: "object", required: ["success", "data"],
        properties: { data: { type: "object", required: ["id", "full_name", "email", "role"] } }
      }));` }),
  req('A05 - Đăng nhập sai mật khẩu', 'POST', '/auth/login', { auth: 'none', body: { email: 'student2@example.com', password: 'saimatkhau' }, test: `
      ${status(401)}
      pm.test("Báo còn lại số lần thử", () => pm.expect(pm.response.json().message).to.include("Còn lại"));` }),
  req('A06 - Đăng nhập lại đúng (reset bộ đếm sai)', 'POST', '/auth/login', { auth: 'none', body: { email: 'student2@example.com', password: '123456' }, test: status(200) }),
  req('A07 - Đăng nhập thiếu mật khẩu', 'POST', '/auth/login', { auth: 'none', body: { email: 'student1@example.com' }, test: `${status(400)}\n      ${failMsg}` }),
]);

// ───────────────────────── 1. REGISTER ─────────────────────────
const register = folder('1. Register', [
  req('R01 - Đăng ký học viên mới (email tự sinh)', 'POST', '/auth/register', {
    auth: 'none',
    pre: `
      // Mỗi lần chạy tạo email khác nhau để chạy lại nhiều lần không bị trùng
      pm.environment.set("new_email", "newman" + Date.now() + "@test.com");`,
    body: '{\n  "full_name": "Hoc Vien Test",\n  "email": "{{new_email}}",\n  "password": "123456",\n  "confirm_password": "123456",\n  "role": "student"\n}',
    test: `
      ${status(201, 'Status 201 Created')}
      pm.test("Trả về user vừa tạo, role student", () => {
        const u = pm.response.json().data;
        pm.expect(u.email).to.eql(pm.environment.get("new_email"));
        pm.expect(u.role).to.eql("student");
      });`,
  }),
  req('R02 - Đăng ký trùng email', 'POST', '/auth/register', { auth: 'none', body: { full_name: 'Trung Email', email: 'student1@example.com', password: '123456', confirm_password: '123456', role: 'student' }, test: `${status(409, 'Status 409 Conflict')}\n      ${failMsg}` }),
  req('R03 - Đăng ký thiếu thông tin', 'POST', '/auth/register', { auth: 'none', body: { full_name: '', email: '', password: '' }, test: `${status(400)}\n      ${failMsg}` }),
  req('R04 - Mật khẩu dưới 6 ký tự', 'POST', '/auth/register', { auth: 'none', body: { full_name: 'Test Ngan', email: 'ngan@test.com', password: '123', confirm_password: '123', role: 'student' }, test: `${status(400)}\n      pm.test("Báo mật khẩu tối thiểu 6 ký tự", () => pm.expect(pm.response.json().message).to.include("6 ký tự"));` }),
  req('R05 - Nhập lại mật khẩu không khớp', 'POST', '/auth/register', { auth: 'none', body: { full_name: 'Test Khop', email: 'khop@test.com', password: '123456', confirm_password: '654321', role: 'student' }, test: `${status(400)}\n      pm.test("Báo mật khẩu không khớp", () => pm.expect(pm.response.json().message).to.include("không khớp"));` }),
  req('R06 - Email sai định dạng', 'POST', '/auth/register', { auth: 'none', body: { full_name: 'Test Email', email: 'abc@', password: '123456', confirm_password: '123456', role: 'student' }, test: `${status(400)}\n      ${failMsg}` }),
  req('R07 - Đăng nhập bằng tài khoản vừa tạo', 'POST', '/auth/login', { auth: 'none', body: '{\n  "email": "{{new_email}}",\n  "password": "123456"\n}', test: loginTest('student', 'token_new') }),
]);

// ───────────────────────── 2. COURSES ─────────────────────────
const courses = folder('2. Courses', [
  req('C01 - Danh sách khóa học', 'GET', '/courses', { auth: 'none', test: `
      ${status(200)}
      const d = pm.response.json().data;
      pm.test("Có mảng courses không rỗng", () => pm.expect(d.courses).to.be.an("array").that.is.not.empty);
      pm.test("Có thông tin phân trang", () => pm.expect(d).to.include.keys("total", "page", "totalPages"));
      pm.test("Chỉ hiện khóa học đã duyệt", () => d.courses.forEach(c => pm.expect(c.status).to.eql("approved")));` }),
  req('C02 - Tìm kiếm "python"', 'GET', '/courses?search=python', { auth: 'none', test: `
      ${status(200)}
      const list = pm.response.json().data.courses;
      pm.test("Có kết quả", () => pm.expect(list).to.not.be.empty);
      pm.test("Mọi kết quả đều chứa từ khóa", () => list.forEach(c =>
        pm.expect((c.title + " " + c.instructor.full_name).toLowerCase()).to.include("python")));
      // Lưu id khóa học có phí để dùng cho luồng giỏ hàng
      const paid = list.find(c => c.price > 0);
      pm.environment.set("course_id", paid.id);
      pm.environment.set("course_price", paid.price);` }),
  req('C03 - Tìm từ khóa không tồn tại', 'GET', '/courses?search=zzzkhongcozzz', { auth: 'none', test: `
      ${status(200)}
      pm.test("Danh sách rỗng, total = 0", () => {
        const d = pm.response.json().data;
        pm.expect(d.courses).to.be.empty;
        pm.expect(d.total).to.eql(0);
      });` }),
  req('C04 - Danh mục khóa học', 'GET', '/categories', { auth: 'none', test: `
      ${status(200)}
      pm.test("Có danh mục", () => pm.expect(pm.response.json().data).to.be.an("array").that.is.not.empty);` }),
  req('C05 - Chi tiết khóa học', 'GET', '/courses/{{course_id}}', { auth: 'none', test: `
      ${status(200)}
      pm.test("Đúng id và đủ thông tin", () => {
        const c = pm.response.json().data;
        pm.expect(c.id).to.eql(Number(pm.environment.get("course_id")));
        pm.expect(c).to.include.keys("title", "price", "description");
      });` }),
  req('C06 - Khóa học không tồn tại', 'GET', '/courses/99999', { auth: 'none', test: `${status(404)}\n      ${failMsg}` }),
]);

// ───────────────────────── 3. CART & CHECKOUT ─────────────────────────
const cart = folder('3. Cart & Checkout (học viên mới)', [
  req('K01 - Giỏ hàng ban đầu rỗng', 'GET', '/cart', { auth: '{{token_new}}', test: `
      ${status(200)}
      pm.test("Giỏ rỗng", () => pm.expect(pm.response.json().data).to.be.an("array").that.is.empty);` }),
  req('K02 - Thêm khóa học vào giỏ', 'POST', '/cart', { auth: '{{token_new}}', body: '{\n  "course_id": {{course_id}}\n}', test: status(201, 'Status 201 - đã thêm') }),
  req('K03 - Thêm trùng khóa học', 'POST', '/cart', { auth: '{{token_new}}', body: '{\n  "course_id": {{course_id}}\n}', test: `${status(409)}\n      pm.test("Báo đã có trong giỏ", () => pm.expect(pm.response.json().message).to.include("giỏ hàng"));` }),
  req('K04 - Thêm khóa học không tồn tại', 'POST', '/cart', { auth: '{{token_new}}', body: { course_id: 99999 }, test: status(404) }),
  req('K05 - Thêm thiếu course_id', 'POST', '/cart', { auth: '{{token_new}}', body: {}, test: status(400) }),
  req('K06 - Xem giỏ có 1 khóa học', 'GET', '/cart', { auth: '{{token_new}}', test: `
      ${status(200)}
      pm.test("Giỏ có đúng 1 khóa học vừa thêm", () => {
        const d = pm.response.json().data;
        pm.expect(d).to.have.lengthOf(1);
        pm.expect(d[0].course.id).to.eql(Number(pm.environment.get("course_id")));
      });` }),
  req('K07 - Tạo đơn hàng (checkout)', 'POST', '/orders/checkout', { auth: '{{token_new}}', body: {}, test: `
      ${status(201)}
      const d = pm.response.json().data;
      pm.test("Tổng tiền đúng bằng giá khóa học", () => pm.expect(d.total_amount).to.eql(Number(pm.environment.get("course_price"))));
      pm.environment.set("order_id", d.order_id);` }),
  req('K08 - Thanh toán bằng ví khi số dư = 0', 'POST', '/payments/wallet/pay', { auth: '{{token_new}}', body: '{\n  "order_id": {{order_id}}\n}', test: `
      ${status(400)}
      pm.test("Báo số dư không đủ", () => pm.expect(pm.response.json().message).to.include("không đủ"));` }),
  req('K09 - Thanh toán demo thành công', 'POST', '/payments/demo/pay', { auth: '{{token_new}}', body: '{\n  "order_id": {{order_id}}\n}', test: `
      ${status(200)}
      pm.test("Đơn hàng chuyển sang paid", () => pm.expect(pm.response.json().data.status).to.eql("paid"));` }),
  req('K10 - Khóa học xuất hiện trong "Khóa học của tôi"', 'GET', '/enrollments', { auth: '{{token_new}}', test: `
      ${status(200)}
      pm.test("Đã ghi danh khóa học vừa mua", () => {
        const ids = pm.response.json().data.map(e => e.course.id);
        pm.expect(ids).to.include(Number(pm.environment.get("course_id")));
      });` }),
  req('K11 - Giỏ hàng tự xóa sau thanh toán', 'GET', '/cart', { auth: '{{token_new}}', test: `
      ${status(200)}
      pm.test("Giỏ rỗng", () => pm.expect(pm.response.json().data).to.be.empty);` }),
  req('K12 - Mua lại khóa học đã sở hữu', 'POST', '/cart', { auth: '{{token_new}}', body: '{\n  "course_id": {{course_id}}\n}', test: `${status(409)}\n      pm.test("Báo đã sở hữu", () => pm.expect(pm.response.json().message).to.include("sở hữu"));` }),
  req('K13 - Checkout khi giỏ rỗng', 'POST', '/orders/checkout', { auth: '{{token_new}}', body: {}, test: `${status(400)}\n      pm.test("Báo giỏ hàng trống", () => pm.expect(pm.response.json().message).to.include("trống"));` }),
]);

// ───────────────────────── 4. INSTRUCTOR ─────────────────────────
const instructor = folder('4. Instructor', [
  req('I01 - Khóa học của giảng viên', 'GET', '/instructor/courses', { auth: '{{token_instructor}}', test: `
      ${status(200)}
      pm.test("Có danh sách khóa học", () => pm.expect(pm.response.json().data).to.be.an("array").that.is.not.empty);` }),
  req('I02 - Tạo khóa học mới', 'POST', '/instructor/courses', { auth: '{{token_instructor}}', body: { title: 'Khoa hoc kiem thu Postman', description: 'Tao boi Newman', price: 100000, level: 'beginner' }, test: `
      ${status(201)}
      const c = pm.response.json().data;
      pm.test("Khóa học mới ở trạng thái chờ duyệt (pending)", () => pm.expect(c.status).to.eql("pending"));
      pm.environment.set("new_course_id", c.id);` }),
  req('I03 - Tạo khóa học thiếu tiêu đề', 'POST', '/instructor/courses', { auth: '{{token_instructor}}', body: { title: '', price: 100000 }, test: `${status(400)}\n      ${failMsg}` }),
  req('I04 - Cập nhật cấp độ không hợp lệ', 'PUT', '/instructor/courses/{{new_course_id}}', { auth: '{{token_instructor}}', body: { level: 'expert' }, test: `${status(400)}\n      pm.test("Báo cấp độ không hợp lệ", () => pm.expect(pm.response.json().message).to.include("Cấp độ"));` }),
  req('I05 - Khóa học mới chưa hiện ở trang public', 'GET', '/courses/{{new_course_id}}', { auth: 'none', test: `
      pm.test("Khách không xem được khóa học pending", () => pm.expect(pm.response.code).to.be.oneOf([403, 404]));` }),
  req('I06 - Xóa khóa học vừa tạo', 'DELETE', '/instructor/courses/{{new_course_id}}', { auth: '{{token_instructor}}', test: status(200) }),
]);

// ───────────────────────── 5. ADMIN ─────────────────────────
const admin = folder('5. Admin', [
  req('D01 - Danh sách người dùng', 'GET', '/admin/users', { auth: '{{token_admin}}', test: `
      ${status(200)}
      pm.test("Có danh sách users", () => pm.expect(pm.response.json().data.users).to.be.an("array").that.is.not.empty);
      pm.test("Không lộ mật khẩu", () => pm.response.json().data.users.forEach(u => pm.expect(u).to.not.have.property("password")));` }),
  req('D02 - Thống kê tổng quan', 'GET', '/admin/stats/overview', { auth: '{{token_admin}}', test: `
      ${status(200)}
      pm.test("Đủ các chỉ số", () => pm.expect(pm.response.json().data).to.include.keys("total_users", "total_courses", "total_orders", "total_revenue"));` }),
  req('D03 - Khóa học chờ duyệt', 'GET', '/admin/courses/pending', { auth: '{{token_admin}}', test: `
      ${status(200)}
      pm.test("Là mảng", () => pm.expect(pm.response.json().data).to.be.an("array"));` }),
  req('D04 - Tạo danh mục tên rỗng', 'POST', '/admin/categories', { auth: '{{token_admin}}', body: { name: '' }, test: `${status(400)}\n      ${failMsg}` }),
  req('D05 - Đổi vai trò không hợp lệ', 'PUT', '/admin/users/1/role', { auth: '{{token_admin}}', body: { role: 'superadmin' }, test: `${status(400)}\n      pm.test("Báo vai trò không hợp lệ", () => pm.expect(pm.response.json().message).to.include("không hợp lệ"));` }),
]);

// ───────────────────────── 6. SECURITY ─────────────────────────
const sqlTest = `
      pm.test("Không lộ thông báo lỗi SQL", () => {
        const t = pm.response.text().toLowerCase();
        pm.expect(t).to.not.include("sqlite");
        pm.expect(t).to.not.include("syntax error");
      });`;
const lockBody = '{\n  "email": "{{lock_email}}",\n  "password": "saimatkhau"\n}';
const security = folder('6. Security', [
  req('SEC01 - Gọi API giỏ hàng không có token', 'GET', '/cart', { auth: 'none', test: status(401, 'Không có token → 401') }),
  req('SEC02 - Token giả mạo', 'GET', '/auth/me', { auth: 'abc.def.ghi', test: status(401, 'Token sai → 401') }),
  req('SEC03 - Student gọi API admin', 'GET', '/admin/users', { auth: '{{token_student}}', test: status(403, 'Student → 403 Forbidden') }),
  req('SEC04 - Instructor gọi API admin', 'GET', '/admin/users', { auth: '{{token_instructor}}', test: status(403, 'Instructor → 403 Forbidden') }),
  req('SEC05 - SQL injection ở form đăng nhập', 'POST', '/auth/login', { auth: 'none', body: { email: "' OR '1'='1' --", password: 'x' }, test: `
      pm.test("SQL injection không đăng nhập được", () => pm.expect(pm.response.code).to.not.eql(200));
      ${sqlTest}` }),
  req("SEC06 - SQL injection ở ô tìm kiếm", 'GET', "/courses?search=' OR 1=1 --", { auth: 'none', test: `
      ${status(200)}
      pm.test("Không trả về toàn bộ khóa học", () => pm.expect(pm.response.json().data.total).to.eql(0));
      ${sqlTest}` }),
  req('SEC07 - XSS ở họ tên khi đăng ký', 'POST', '/auth/register', { auth: 'none', body: { full_name: '<script>alert(1)</script>', email: 'xss@test.com', password: '123456', confirm_password: '123456', role: 'student' }, test: `${status(400, 'Bị chặn → 400')}\n      ${failMsg}` }),
  req('SEC08a - Brute-force: chuẩn bị tài khoản', 'POST', '/auth/register', {
    auth: 'none',
    pre: `pm.environment.set("lock_email", "lock" + Date.now() + "@test.com");`,
    body: '{\n  "full_name": "Tai Khoan Khoa",\n  "email": "{{lock_email}}",\n  "password": "123456",\n  "confirm_password": "123456",\n  "role": "student"\n}',
    test: status(201),
  }),
  ...[1, 2, 3, 4].map((n) => req(`SEC08b - Sai mật khẩu lần ${n}`, 'POST', '/auth/login', { auth: 'none', body: lockBody, test: `
      ${status(401)}
      pm.test("Còn lại ${5 - n} lần thử", () => pm.expect(pm.response.json().message).to.include("Còn lại ${5 - n} lần"));` })),
  req('SEC08c - Sai mật khẩu lần 5 → khóa tài khoản', 'POST', '/auth/login', { auth: 'none', body: lockBody, test: `
      ${status(423, 'Status 423 Locked')}
      pm.test("Báo tài khoản bị khóa", () => pm.expect(pm.response.json().message.toLowerCase()).to.include("khóa"));` }),
  req('SEC08d - Đúng mật khẩu nhưng đang bị khóa', 'POST', '/auth/login', { auth: 'none', body: '{\n  "email": "{{lock_email}}",\n  "password": "123456"\n}', test: status(423, '[BUG] Đang bị khóa thì đúng mật khẩu vẫn phải trả 423') }),
  req('SEC09 - Thanh toán đơn hàng của người khác (IDOR)', 'POST', '/payments/demo/pay', { auth: '{{token_student}}', body: '{\n  "order_id": {{order_id}}\n}', test: `${status(403, 'Không được trả tiền đơn của người khác → 403')}` }),
  req('SEC10 - Lưu HTML/JS vào tiêu đề khóa học (Stored XSS)', 'POST', '/instructor/courses', {
    auth: '{{token_instructor}}',
    body: { title: '<img src=x onerror=alert(1)>', price: 0 },
    description: 'Frontend hiển thị title bằng innerHTML. Nếu backend lưu nguyên HTML thì khi khóa học được duyệt, ai mở trang chủ cũng bị chạy script.',
    test: `
      if (pm.response.code === 201) pm.environment.set("xss_course_id", pm.response.json().data.id);
      pm.test("[BUG] Tiêu đề chứa HTML phải bị từ chối (400)", () => pm.expect(pm.response.code).to.eql(400));`,
  }),
  req('SEC10b - Dọn dẹp khóa học XSS (nếu đã tạo)', 'DELETE', '/instructor/courses/{{xss_course_id}}', {
    auth: '{{token_instructor}}',
    test: `pm.test("Dọn dẹp xong", () => pm.expect(pm.response.code).to.be.oneOf([200, 404]));`,
  }),
]);

// ───────────────────────── 7. DATA-DRIVEN ─────────────────────────
const dataDriven = folder('7. Login (data-driven)', [
  req('L01 - Đăng nhập theo dữ liệu CSV', 'POST', '/auth/login', {
    auth: 'none',
    body: '{\n  "email": "{{email}}",\n  "password": "{{password}}"\n}',
    test: `
      // Chỉ chạy khi có file CSV (Runner → Select File, hoặc newman -d login_data.csv)
      if (!pm.iterationData.has("expected_status")) {
        pm.test.skip("Bỏ qua: không có file dữ liệu CSV", () => {});
      } else {
        const expected = Number(pm.iterationData.get("expected_status"));
        pm.test(pm.iterationData.get("note") + " → mong đợi " + expected, () => pm.expect(pm.response.code).to.eql(expected));
      }`,
  }),
], 'Chạy riêng folder này kèm file login_data.csv');

const collection = {
  info: {
    name: 'CourseDemy API',
    description: 'Bộ kiểm thử API tự động cho CourseDemy (Nhóm 2). Chạy cả collection theo thứ tự từ trên xuống.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  event: [{
    listen: 'test',
    script: { type: 'text/javascript', exec: ['pm.test("Thời gian phản hồi < 2000ms", () => pm.expect(pm.response.responseTime).to.be.below(2000));'] },
  }],
  item: [auth, register, courses, cart, instructor, admin, security, dataDriven],
};

const environment = {
  name: 'CourseDemy Local',
  values: ['base_url', 'token_student', 'token_instructor', 'token_admin', 'token_new', 'new_email', 'course_id', 'course_price', 'order_id', 'new_course_id', 'lock_email', 'xss_course_id']
    .map((key) => ({ key, value: key === 'base_url' ? 'http://localhost:3000/api' : (key === 'xss_course_id' ? '0' : ''), enabled: true })),
  _postman_variable_scope: 'environment',
};

fs.writeFileSync(path.join(__dirname, 'CourseDemy.postman_collection.json'), JSON.stringify(collection, null, 2));
fs.writeFileSync(path.join(__dirname, 'CourseDemy.postman_environment.json'), JSON.stringify(environment, null, 2));
fs.writeFileSync(path.join(__dirname, 'login_data.csv'), [
  'email,password,expected_status,note',
  'student1@example.com,123456,200,Đăng nhập đúng',
  'student1@example.com,sai_mat_khau,401,Sai mật khẩu',
  ',123456,400,Thiếu email',
  'student1@example.com,,400,Thiếu mật khẩu',
  'khongtontai@gmail.com,123456,401,Email không tồn tại',
  'abc@,123456,400,Email sai định dạng',
  'admin@coursedemy.com,admin123,200,Admin đăng nhập',
  'instructor1@example.com,123456,200,Giảng viên đăng nhập',
  'student1@example.com,123456,200,Đăng nhập lại đúng (reset bộ đếm)',
].join('\n') + '\n');
const count = collection.item.reduce((n, f) => n + f.item.length, 0);
console.log('Đã tạo collection với', count, 'request');
