import { expect, expectAccessible, expectNoSidewaysScroll, makePost, test } from './panel';

// Every screen, on a desktop and a phone, in light and dark: no accessibility problem, nothing too wide.
const looks = [
  { name: 'desktop, light', viewport: { width: 1280, height: 800 }, colorScheme: 'light' },
  { name: 'desktop, dark', viewport: { width: 1280, height: 800 }, colorScheme: 'dark' },
  { name: 'phone, light', viewport: { width: 375, height: 812 }, colorScheme: 'light' },
  { name: 'phone, dark', viewport: { width: 375, height: 812 }, colorScheme: 'dark' },
] as const;

const screens = {
  dashboard: '/admin',
  list: '/admin/posts',
  'filtered list': '/admin/posts?filter.status=draft&filter.rating=0',
  'empty list': '/admin/posts?search=nothing-has-this-title',
  'create form': '/admin/posts/create',
  users: '/admin/users',
  'user form': '/admin/users/1/edit',
  roles: '/admin/roles',
  'role form': '/admin/roles/create',
  'page with a form': '/admin/settings',
  'page with widgets': '/admin/reports',
  "the application's own page": '/admin/greeting',
  "a plugin's page": '/admin/stars/ratings',
  profile: '/admin/profile',
  'not found': '/admin/nothing-here',
};

for (const { name, ...look } of looks) {
  test.describe(name, () => {
    test.use(look);

    const check = async (page: Parameters<typeof expectAccessible>[0]) => {
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('[data-lk="skeleton"]')).toHaveCount(0);
      await expectNoSidewaysScroll(page);
      await expectAccessible(page);
    };

    for (const [screen, path] of Object.entries(screens)) {
      test(screen, async ({ page }) => {
        await page.goto(path);
        await check(page);
      });
    }

    test('view, edit and own page of a record', async ({ page }) => {
      const { id } = await makePost(page, 'Look', { status: 'published', note: 'A note', tags: ['go', 'rust'], credits: [{ user_id: 1, topic_id: 1, role: 'editor' }] });
      for (const path of [`/admin/posts/${id}`, `/admin/posts/${id}/edit`, `/admin/posts/${id}/history`]) {
        await page.goto(path);
        await check(page);
      }
      await page.goto(`/admin/posts/${id}/edit`);
      await page.getByRole('tab', { name: 'Publishing' }).click();
      await check(page);
    });

    test.describe('for a guest', () => {
      test.use({ storageState: { cookies: [], origins: [] } });
      for (const path of ['/admin/login', '/admin/forgot-password', '/admin/reset-password/token?email=ada@example.com']) {
        test(path.split('?')[0], async ({ page }) => {
          await page.goto(path);
          await check(page);
        });
      }
    });
  });
}

// What opens over a screen.
for (const { name, ...look } of looks) {
  test.describe(`open, on ${name}`, () => {
    test.use(look);

    test('the notifications, the user menu and the filters', async ({ page }) => {
      await page.goto('/admin/posts');
      for (const button of ['Notifications', 'User menu', 'Filters', 'Columns']) {
        await page.getByRole('button', { name: button }).first().click();
        await expectNoSidewaysScroll(page);
        await expectAccessible(page);
        await page.keyboard.press('Escape');
      }
    });

    test('a select, an action with a form and a question', async ({ page }) => {
      const { id } = await makePost(page, 'Open');
      await page.goto(`/admin/posts/${id}/edit`);
      await page.getByRole('combobox', { name: 'Category' }).click();
      await expect(page.getByRole('option', { name: 'Bug fix' })).toBeVisible();
      await expectAccessible(page);
      await page.keyboard.press('Escape');
      for (const button of ['Note', 'Delete']) {
        await page.getByRole('main').getByRole('button', { name: button, exact: true }).click();
        await expect(page.locator('dialog[open]')).toBeVisible();
        await expectNoSidewaysScroll(page);
        await expectAccessible(page);
        await page.keyboard.press('Escape');
        await expect(page.locator('dialog[open]')).toHaveCount(0);
      }
    });
  });
}
