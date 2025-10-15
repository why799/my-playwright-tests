// playwright.config.js
const { devices } = require('@playwright/test');
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'Desktop Chrome',
      use: { ...devices['Desktop Chrome'] },
    },
    // 可以添加更多设备配置，例如 Mobile Safari 等。
  ],
  reporter: [
    ['list'],  // 控制台输出
    ['html', { outputFolder: 'playwright-report' }]  // HTML报告
  ],
});
