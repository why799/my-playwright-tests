// tests/pages/BaiduSearchPage.ts
// 页面对象模型（Page Object Model, POM）
// 封装了百度搜索页的元素和操作方法，比如：
// ts<br>class BaiduSearchPage {<br> searchInput = '#kw';<br> submitButton = '#su';<br> search(keyword) { ... }<br>}<br>
import { Page, Locator } from '@playwright/test';

export class BaiduSearchPage {
  readonly page: Page;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly resultTitles: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchInput = page.locator('#chat-textarea');
    this.searchButton = page.locator('#chat-submit-button');
    this.resultTitles = page.locator('.c-container h3');
  }

  async goto() {
    await this.page.goto('https://www.baidu.com');
    await this.page.waitForLoadState('networkidle');
  }

  async search(keyword: string) {
    await this.searchInput.fill(keyword);
    await this.searchButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  async getFirstResultTitle(): Promise<string | null> {
    return await this.resultTitles.first().textContent();
  }
}