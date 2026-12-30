import { expect, test } from '@playwright/test';

// Signs in once. The other tests start with this session.
test('signs in', async ({ page }, info) => {
  await page.goto('/admin/posts?filter.status=draft');
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.locator('input[type=email]').fill('ada@example.com');
  await page.locator('input[type=password]').fill('password');
  await page.keyboard.press('Enter');
  // Back to the page that the visitor asked for.
  await expect(page).toHaveURL(/\/admin\/posts\?filter\.status=draft/);
  await page.context().storageState({ path: `.run/${info.project.name.replace('-sign-in', '')}-session.json` });
});
