// Compresses the built files for both backends, and copies the files to Rust.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'rolldown';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

// The most app.js may weigh with gzip. Every panel downloads it, so a build that grows past it stops.
const limit = 150 * 1024;
const weight = gzipSync(readFileSync('../go/assets/app.js'), { level: 9 }).length;
if (weight > limit) {
  console.error(`app.js is ${weight} bytes with gzip, more than the limit of ${limit}. See limit in ui/pack.js.`);
  process.exit(1);
}

rmSync('../rust/assets', { recursive: true, force: true });
cpSync('../go/assets', '../rust/assets', { recursive: true });
for (const to of ['../go/locales', '../rust/locales', '../cli/locales']) {
  rmSync(to, { recursive: true, force: true });
  cpSync('locales', to, { recursive: true });
}
for (const to of ['../go/packed', '../rust/packed']) {
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to);
}
// The example plugin has one source and a copy per language.
for (const to of ['../go/internal/testapp/stars', '../rust/tests/testapp/stars']) {
  cpSync('../plugins/stars/larakit.json', `${to}/larakit.json`);
  for (const file of ['plugin.js', 'plugin.css']) cpSync(`../plugins/stars/assets/${file}`, `${to}/assets/${file}`);
}
for (const name of readdirSync('../go/assets')) {
  const plain = readFileSync(`../go/assets/${name}`);
  const packed = {
    gz: gzipSync(plain, { level: 9 }),
    br: brotliCompressSync(plain, { params: {
      [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: plain.length } }),
  };
  for (const [kind, bytes] of Object.entries(packed)) {
    console.log(`${name}.${kind}: ${plain.length} -> ${bytes.length}`);
    for (const to of ['go', 'rust']) writeFileSync(`../${to}/packed/${name}.${kind}`, bytes);
  }
}
// The plugin test command opens the real UI in a browser.
rmSync('../cli/ui', { recursive: true, force: true });
cpSync('../go/assets', '../cli/ui', { recursive: true });
// It also renders components with the panel's version of React.
await build({ input: 'src/cli.ts', platform: 'node', transform: { define: { 'process.env.NODE_ENV': '"production"' } },
  output: { file: '../cli/react.cjs', format: 'cjs', minify: true } });
