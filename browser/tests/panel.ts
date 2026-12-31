import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

/** Every test fails when the page reports an error of its own, such as an exception in a component. */
export const test = base.extend<{ problems: string[] }>({
  problems: [async ({ page }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await use(problems);
    expect(problems, 'errors in the page').toEqual([]);
  }, { auto: true }],
});

export { expect };

let made = 0;

/** A title that no other test uses: the tests run at the same time, on one database. */
export const unique = (name: string) => `${name} ${Date.now().toString(36)}${process.pid}-${++made}`;

/** Makes a record on a screen, and gives its id. */
export async function make(page: Page, screen: string, data: Record<string, unknown>) {
  // The first request gives the visitor the token that a change needs.
  await page.request.get('/admin/api/panel');
  const token = (await page.context().cookies()).find((cookie) => cookie.name === 'XSRF-TOKEN');
  const answer = await page.request.post(`/admin/api/${screen}`, {
    headers: { Accept: 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(token?.value ?? '') },
    data,
  });
  expect(answer.ok(), await answer.text()).toBe(true);
  return ((await answer.json()) as { id: number }).id;
}

/** Makes a post of the test's own, and gives its id and title. */
export async function makePost(page: Page, name: string, more: Record<string, unknown> = {}) {
  const title = unique(name);
  return { id: await make(page, 'posts', { title, status: 'draft', user_id: 1, ...more }), title };
}

/** The button that saves the form. */
export const save = (page: Page) => page.locator('[data-lk="save"]').last();

/**
 * Fails when something on the page breaks an accessibility rule of WCAG 2.2, level A or AA. The initials on the button
 * of the user menu stand for a picture of the visitor, not for the button's label, so that rule doesn't count there.
 */
export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const found = violations.map((rule) => ({ ...rule, nodes: rule.nodes.filter((node) => !(rule.id === 'label-content-name-mismatch' && node.html.includes('data-lk="user"'))) }))
    .filter((rule) => rule.nodes.length > 0);
  expect(found.map((rule) => `${rule.id}: ${rule.help}\n` + rule.nodes.map((node) => `  ${node.target.join(' ')}\n    ${node.failureSummary}`).join('\n'))).toEqual([]);
}

/** Fails when the page scrolls sideways. A wide table scrolls inside its own card. */
export async function expectNoSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'pixels that the page is too wide').toBeLessThanOrEqual(0);
}
