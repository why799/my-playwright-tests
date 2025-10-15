// example.test.js
const { test, expect } = require('@playwright/test');

test('example test', async ({ page }) => {
  await page.goto('https://baidu.com');
  await expect(page).toHaveTitle('百度一下，你就知道');
});
