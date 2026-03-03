// tests/baidu-search.spec.ts  测试用例文件（spec = specification）
// 导入 Playwright 的核心测试工具
import { test, expect } from '@playwright/test';     
// 从本地文件 ./pages/BaiduSearchPage.js 或 ./pages/BaiduSearchPage.ts 中导入一个名为 BaiduSearchPage 的类。
// 这是一个自定义的 "页面对象模型"（POM，Page Object Model），用于封装百度搜索页面的交互逻辑。
// 它通常包含方法（如 goto(), search(), getResults()），帮助测试脚本与页面元素交互
import { BaiduSearchPage } from './pages/BaiduSearchPage';

test.describe('Baidu Search Tests', () => {
  test('should search keyword and verify first result', async ({ page }) => {
    const baiduPage = new BaiduSearchPage(page);

    await baiduPage.goto();
    await baiduPage.search('Playwright');

    const firstTitle = await baiduPage.getFirstResultTitle();
    expect(firstTitle).toBeTruthy();
    expect(firstTitle).toContain('Playwright');
  });
});

