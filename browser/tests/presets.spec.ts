import { expect, expectAccessible, test } from './panel';

// Each preset of the theme in both modes, from the CSS of a production build: a minifier may rewrite its selectors.
const presets = ['ink', 'petrol', 'cobalt', 'savanna', 'ocean', 'forest', 'mono', 'contrast'];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`preset, ${colorScheme}`, () => {
    test.use({ colorScheme });
    for (const preset of presets) {
      test(preset, async ({ page }) => {
        for (const path of ['/admin', '/admin/posts', '/admin/posts/create']) {
          await page.goto(path);
          await expect(page.locator('html')).toHaveAttribute('data-lk-mode', colorScheme);
          // Without this, the check would see colors on their way from one preset to the other.
          await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
          await page.evaluate((name) => { document.documentElement.dataset.lkPreset = name; }, preset);
          // The page, its cards and its text all belong to the mode.
          const light = await page.evaluate(() => {
            const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
            const style = getComputedStyle(document.documentElement);
            return ['bg', 'surface', 'text'].map((name) => {
              c.fillStyle = style.getPropertyValue('--lk-' + name);
              c.fillRect(0, 0, 1, 1);
              const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
              return r + g + b > 382;
            });
          });
          expect(light, 'light: page, card, text').toEqual(colorScheme === 'light' ? [true, true, false] : [false, false, true]);
          await expectAccessible(page);
        }
        // The primary color is also the color of links on a card, and carries the text of a solid button.
        const [onCard, onButton] = await page.evaluate(() => {
          const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
          const style = getComputedStyle(document.documentElement);
          const luminance = (token: string) => {
            c.fillStyle = style.getPropertyValue('--lk-' + token);
            c.fillRect(0, 0, 1, 1);
            const [r, g, b] = [...c.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const contrast = (a: string, b: string) => {
            const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
            return (high + 0.05) / (low + 0.05);
          };
          return [contrast('primary', 'surface'), contrast('primary', 'on-primary')];
        });
        expect(onCard, 'primary on a card').toBeGreaterThanOrEqual(4.5);
        expect(onButton, 'text on primary').toBeGreaterThanOrEqual(4.5);
        // A page the server drew has the same colors before the panel's script sets anything on <html>: when the system
        // chooses the mode, and when the theme or the visitor does.
        const colors = await page.evaluate((name) => {
          const html = document.documentElement, root = document.querySelector<HTMLElement>('.larakit')!;
          const tokens = () => ['bg', 'surface', 'surface-2', 'text', 'muted', 'border', 'primary', 'on-primary', 'accent', 'on-accent', 'danger', 'chart', 'chart-2', 'chart-3', 'chart-4', 'radius']
            .map((token) => `${token}: ${getComputedStyle(html).getPropertyValue('--lk-' + token)}`);
          const mode = html.dataset.lkMode!, after = tokens();
          delete html.dataset.lkMode;
          delete html.dataset.lkPreset;
          root.dataset.lkPreset = name;
          delete root.dataset.lkTheme;
          const bySystem = tokens();
          root.dataset.lkTheme = mode;
          return { after, bySystem, byChoice: tokens() };
        }, preset);
        expect(colors.bySystem).toEqual(colors.after);
        expect(colors.byChoice).toEqual(colors.after);
      });
    }
  });
}
