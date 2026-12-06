// ui/locales holds the panel's messages in every language. Go, Rust and the CLI each carry a copy: this writes them,
// or with --check only says whether they match.
import { cpSync, readdirSync, readFileSync, rmSync } from 'node:fs';

const copies = ['../go/locales', '../rust/locales', '../cli/locales'];
const names = readdirSync('locales').filter((f) => f.endsWith('.json')).sort();
const en = Object.keys(JSON.parse(readFileSync('locales/en.json', 'utf8')));
const wrong = [];
for (const name of names) {
  const keys = Object.keys(JSON.parse(readFileSync(`locales/${name}`, 'utf8')));
  if (keys.join() !== en.join()) wrong.push(`locales/${name} doesn't have the keys of en.json in their order`);
}
if (process.argv.includes('--check')) {
  for (const to of copies) {
    const there = readdirSync(to).filter((f) => f.endsWith('.json')).sort();
    if (there.join() !== names.join()) wrong.push(`${to} has other files than ui/locales`);
    for (const name of names.filter((n) => there.includes(n))) {
      if (!readFileSync(`locales/${name}`).equals(readFileSync(`${to}/${name}`))) wrong.push(`${to}/${name} differs from ui/locales/${name}`);
    }
  }
} else if (!wrong.length) {
  for (const to of copies) {
    rmSync(to, { recursive: true, force: true });
    cpSync('locales', to, { recursive: true });
  }
}
if (wrong.length) {
  console.error(wrong.join('\n') + (process.argv.includes('--check') ? '\nRun bun run locales in ui/.' : ''));
  process.exit(1);
}
