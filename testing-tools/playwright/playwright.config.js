const path = require("path");
const { defineConfig, devices } = require("@playwright/test");

// Khi chạy kèm --headed (hiện trình duyệt) thì làm chậm mỗi thao tác 0,5 giây để xem kịp
if (process.argv.includes("--headed")) process.env.CHAY_CHAM = "1000";
const chayCham = Number(process.env.CHAY_CHAM || 0);

module.exports = defineConfig({
  testDir: "./tests", // thư mục chứa các file test
  timeout: chayCham ? 120000 : 30000,
  workers: 1, // chạy lần lượt từng test (vì dùng chung 1 database)
  reporter: [["list"], ["html", { open: "never" }]], // in ra terminal + xuất báo cáo HTML

  use: {
    launchOptions: { slowMo: chayCham },
    baseURL: "http://localhost:3000", // nhờ dòng này, trong test chỉ cần ghi '/login.html'
    screenshot: "on", // chụp ảnh sau mỗi test
    trace: "retain-on-failure", // test fail thì lưu lại từng bước để xem
  },

  projects: [{ name: "Chrome", use: devices["Desktop Chrome"] }],

  // Web chưa bật thì tự bật, đang bật rồi thì dùng luôn
  webServer: {
    command: "node src/app.js",
    cwd: path.join(__dirname, "../../coursedemy/backend"),
    url: "http://localhost:3000",
    reuseExistingServer: true,
  },
});
