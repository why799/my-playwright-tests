import { test, expect } from '@playwright/test';

test('test', async ({ page }) => {
  await page.goto('https://weibo.com/newlogin?tabtype=weibo&gid=102803&openLoginLayer=0&url=https%3A%2F%2Fwww.weibo.com%2F');
  await page.getByText('实时', { exact: true }).click();
  const page1Promise = page.waitForEvent('popup');
  await page.getByRole('link', { name: '骗你就骗你了 50815' }).click();
  const page1 = await page1Promise;
});