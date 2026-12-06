// Tests in a real browser. The server is pretend: answer() says what it gives back.
import assert from 'node:assert/strict';

export default (test) => {
  test('the color is saved', async ({ field, fill, save }) => {
    await field('color', { value: '#000000' });
    await fill('#f-color', '#7c3aed');
    assert.equal((await save()).color, '#7c3aed');
  });

  test('the page asks the server', async ({ page, answer, click, see }) => {
    answer('GET /hello', { text: 'Hello from the server' });
    await page('hello', { data: { text: 'Hello' } });
    await click('main div button');
    await see('Hello from the server');
  });
};
