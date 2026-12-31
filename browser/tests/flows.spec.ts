import { expect, expectAccessible, make, makePost, save, test, unique } from './panel';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

test.describe('signing in', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('a wrong password says so, and the right one opens the panel', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('input[type=email]').fill('ada@example.com');
    await page.locator('input[type=password]').fill('wrong');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alert').filter({ hasText: /\S/ }).first()).toBeInViewport();
    await page.locator('input[type=password]').fill('password');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/admin$/);
    await page.getByRole('button', { name: 'User menu' }).click();
    await page.getByRole('button', { name: 'Log out' }).or(page.getByRole('menuitem', { name: 'Log out' })).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});

test('search, filter and sort a list', async ({ page }) => {
  const one = await makePost(page, 'Findable'), other = await makePost(page, 'Findable', { status: 'published' });
  await page.goto('/admin/posts');
  const rows = page.locator('tbody tr');

  await page.getByRole('searchbox', { name: 'Search' }).fill(one.title);
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText(one.title);
  await expect(page).toHaveURL(/search=/);

  await page.getByRole('searchbox', { name: 'Search' }).fill('Findable');
  await expect(rows.filter({ hasText: other.title })).toBeVisible();
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.locator('[data-lk="filters"], [data-lk="filters-menu"], dialog[open]').getByLabel('Status').first().click();
  await page.getByRole('option', { name: 'Published' }).click();
  await expect(page).toHaveURL(/filter\.status=published/);
  await page.keyboard.press('Escape');
  await expect(rows.filter({ hasText: other.title })).toBeVisible();
  await expect(rows.filter({ hasText: one.title })).toHaveCount(0);

  await page.goto('/admin/posts?filter.rating=4');
  await page.getByRole('columnheader', { name: 'Title' }).getByRole('button').click();
  await expect(page.getByRole('columnheader', { name: 'Title' })).toHaveAttribute('aria-sort', 'ascending');
  await page.getByRole('columnheader', { name: 'Title' }).getByRole('button').click();
  await expect(page.getByRole('columnheader', { name: 'Title' })).toHaveAttribute('aria-sort', 'descending');
  // The address keeps the list: a reload shows the same.
  await expect(page).toHaveURL(/sort=-title/);
  await page.reload();
  await expect(page.getByRole('columnheader', { name: 'Title' })).toHaveAttribute('aria-sort', 'descending');
});

test('create, edit and delete a record', async ({ page }) => {
  const title = unique('Written');
  await page.goto('/admin/posts');
  await page.locator('[data-lk="new"]').click();
  await expect(page).toHaveURL(/\/admin\/posts\/create/);
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  // A select works with the keyboard alone.
  await page.getByRole('combobox', { name: 'Category' }).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.type('Bug');
  await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('combobox', { name: 'Category' })).toContainText('Bug fix');
  await save(page).click();
  await expect(page.locator('[data-lk="notice"]')).toBeInViewport();

  await page.goto(`/admin/posts?search=${encodeURIComponent(title)}`);
  await page.locator('tbody tr').getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByRole('combobox', { name: 'Category' })).toContainText('Bug fix');
  await page.getByRole('textbox', { name: 'Title' }).fill(title + ' again');
  await save(page).click();
  await expect(page.locator('[data-lk="notice"]')).toBeInViewport();

  await page.goto(`/admin/posts?search=${encodeURIComponent(title)}`);
  const row = page.locator('tbody tr');
  await expect(row).toContainText(title + ' again');
  await row.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).or(page.locator(':popover-open').getByRole('button', { name: 'Delete' })).click();
  await page.locator('[data-lk="confirm-yes"]').click();
  await expect(row.filter({ hasText: title })).toHaveCount(0);
});

for (const [name, viewport] of Object.entries({ desktop: { width: 1280, height: 800 }, phone: { width: 375, height: 812 } })) {
  test.describe(`a save that fails, on a ${name}`, () => {
    test.use({ viewport });

    test('says it on screen, by the field', async ({ page }) => {
      const { id } = await makePost(page, 'Long', { status: 'published' });
      await page.goto(`/admin/posts/${id}/edit`);
      await page.getByRole('textbox', { name: 'Title' }).fill('x'.repeat(130));
      await save(page).scrollIntoViewIfNeeded();
      await save(page).click();
      const field = page.getByRole('textbox', { name: 'Title' });
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      await expect(field).toBeInViewport();
      await expect(field).toBeFocused();
    });

    test('says that the server failed, and keeps what was typed', async ({ page }) => {
      const { id } = await makePost(page, 'Broken');
      await page.goto(`/admin/posts/${id}/edit`);
      await page.getByRole('textbox', { name: 'Title' }).fill('Still here');
      await page.route('**/*', (route) => route.request().method() === 'GET' ? route.continue() : route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"Server Error"}' }));
      await save(page).click();
      await expect(page.getByText('Something went wrong on the server').first()).toBeInViewport();
      await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Still here');
    });

    test('says that the connection is lost, and saves once it is back', async ({ page, context }) => {
      const { id } = await makePost(page, 'Offline');
      await page.goto(`/admin/posts/${id}/edit`);
      const title = unique('Online');
      await page.getByRole('textbox', { name: 'Title' }).fill(title);
      await context.setOffline(true);
      await save(page).click();
      await expect(page.getByText('The server could not be reached').first()).toBeInViewport();
      await context.setOffline(false);
      await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue(title);
      await save(page).click();
      await expect(page.locator('[data-lk="notice"]').filter({ hasText: 'Saved' })).toBeVisible();
      await page.goto(`/admin/posts/${id}/edit`);
      await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue(title);
    });
  });
}

test('deleting roles says how many people lose them', async ({ page }) => {
  const team = unique('Team'), editor = `${team} editor`, viewer = `${team} viewer`;
  for (const name of [editor, viewer]) await make(page, 'roles', { name, label: name, permissions: [] });
  await make(page, 'users', { name: unique('Grace'), roles: [editor, viewer] });
  await make(page, 'users', { name: unique('Linus'), roles: [viewer] });
  await page.goto(`/admin/roles?search=${encodeURIComponent(team)}`);
  const rows = page.locator('tbody tr'), detail = page.locator('[data-lk="confirm-detail"]');
  await expect(rows).toHaveCount(2);

  await rows.filter({ hasText: viewer }).getByRole('button', { name: 'Delete' }).click();
  await expect(detail).toHaveText('People with this role: 2');
  await page.locator('[data-lk="confirm-no"]').click();
  await expect(rows).toHaveCount(2);

  for (const name of [editor, viewer]) await rows.filter({ hasText: name }).getByRole('checkbox').check();
  await page.locator('[data-lk="bulk-delete"]').click();
  await expect(detail.getByRole('listitem')).toHaveText([`${editor}: 1`, `${viewer}: 2`]);
  await expectAccessible(page);
  await page.locator('[data-lk="confirm-yes"]').click();
  await expect(rows.filter({ hasText: team })).toHaveCount(0);
});

test('two people who edit one record: the second one is told', async ({ page, context }) => {
  const { id } = await makePost(page, 'Shared');
  const other = await context.newPage();
  for (const one of [page, other]) await one.goto(`/admin/posts/${id}/edit`);
  const first = unique('First');
  await other.getByRole('textbox', { name: 'Title' }).fill(first);
  await save(other).click();
  await expect(other.locator('[data-lk="notice"]')).toBeVisible();

  await page.getByRole('textbox', { name: 'Title' }).fill('Second');
  await save(page).click();
  await expect(page.locator('[data-lk="conflict"]')).toBeInViewport();
  await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Second');
  await other.goto(`/admin/posts/${id}/edit`);
  await expect(other.getByRole('textbox', { name: 'Title' })).toHaveValue(first);
});

test('an action of a row asks for its form, and says what it did', async ({ page }) => {
  const { title } = await makePost(page, 'Noted');
  await page.goto(`/admin/posts?search=${encodeURIComponent(title)}`);
  await page.locator('tbody tr').getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Note' }).or(page.locator(':popover-open').getByRole('button', { name: 'Note' })).click();
  const dialog = page.locator('dialog[open]');
  await dialog.locator('button[type=submit]').click();
  await expect(dialog.getByRole('textbox', { name: 'Note' })).toBeFocused();
  await dialog.getByRole('textbox', { name: 'Note' }).fill('hello');
  await dialog.locator('button[type=submit]').click();
  await expect(page.getByText(`Noted on ${title}: hello`)).toBeInViewport();
});

test('an upload is kept with the record', async ({ page }) => {
  const { id } = await makePost(page, 'Pictured');
  await page.goto(`/admin/posts/${id}/edit`);
  await page.locator('input[type=file]').setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('[data-lk="remove-file"]')).toBeVisible();
  await save(page).click();
  await expect(page.locator('[data-lk="notice"]')).toBeInViewport();
  await page.goto(`/admin/posts/${id}/edit`);
  const picture = page.locator('[data-lk="files"] img, [data-lk="file"] img').first();
  await expect(picture).toBeVisible();
  // The browser really read the picture from the server.
  await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
});
