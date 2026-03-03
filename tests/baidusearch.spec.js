const { test, expect } = require('@playwright/test');

test('百度搜索测试', async ({ page }) => {
  // 打开百度
  await page.goto('https://www.baidu.com');
  
  // 检查标题
  await expect(page).toHaveTitle('百度一下，你就知道');
  
  // 输入搜索词
  await page.fill('#chat-textarea', 'Playwright教程');
  
  // 点击搜索按钮
  await page.click('#chat-submit-button');
  
  // 等待结果
  await page.waitForTimeout(2000);
  
  // 验证结果
  //
  const firstResult = await page.textContent('.c-container h3');
  await expect(firstResult).toContain('Playwright');
});
