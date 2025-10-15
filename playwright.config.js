// playwright.config.js
const { devices } = require('@playwright/test');

module.exports = {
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
};
