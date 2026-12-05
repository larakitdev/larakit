#!/usr/bin/env node
// The docs are written once for both languages. What only fits Go or only Rust is marked:
//
//   <!-- go -->
//   A paragraph, list, table or code block for Go only.
//   <!-- /go -->
//
// or inline, within a line: if <!-- go -->`admin/admin.go`<!-- /go --><!-- rust -->`src/admin.rs`<!-- /rust --> exists.
//
// GitHub hides the markers and shows both. larakit.com shows each language's page with the other language left out,
// and fenced code blocks tagged go or rust are left out the same way.
//
//   node docs/languages.mjs check          checks every page's markers
//   node docs/languages.mjs go docs/x.md   prints the page as the Go docs show it (or rust)

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const LANGS = ['go', 'rust'];
const MARK = /<!--\s*(\/?)(go|rust)\s*-->/g;

/** Returns the problems with a page's markers, one line each. */
export function problems(text) {
  const out = [];
  let open = null, fence = false;
  text.split('\n').forEach((line, i) => {
    const n = i + 1;
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence && !/^\s*(```|~~~)/.test(line)) return;
    const marks = [...line.matchAll(MARK)];
    if (!marks.length) return;
    const alone = line.trim() === marks[0][0] && marks.length === 1;
    if (!alone && line.trimStart().startsWith('<!--')) out.push(`${n}: an inline marker can't start a line; Markdown would end the paragraph there`);
    for (const [, close, lang] of marks) {
      if (close) {
        if (open !== lang) out.push(`${n}: <!-- /${lang} --> closes nothing`);
        open = null;
      } else {
        if (open) out.push(`${n}: <!-- ${lang} --> inside <!-- ${open} -->`);
        open = lang;
      }
    }
    if (!alone && open) out.push(`${n}: an inline <!-- ${open} --> must close on the same line`);
  });
  if (open) out.push(`end: <!-- ${open} --> is never closed`);
  return out;
}

/** Returns the page as the docs of one language show it. */
export function only(text, lang) {
  const other = LANGS.filter((l) => l !== lang);
  let out = text;
  for (const o of other) {
    // Whole lines first, so that no empty lines are left behind; then inline parts.
    out = out.replace(new RegExp(`^[ \\t]*<!--\\s*${o}\\s*-->[ \\t]*\\n[\\s\\S]*?^[ \\t]*<!--\\s*/${o}\\s*-->[ \\t]*\\n`, 'gm'), '');
    out = out.replace(new RegExp(`<!--\\s*${o}\\s*-->[\\s\\S]*?<!--\\s*/${o}\\s*-->`, 'g'), '');
    out = out.replace(new RegExp('^(```|~~~)' + o + '\\b[^\\n]*\\n[\\s\\S]*?^\\1[ \\t]*\\n?', 'gm'), '');
  }
  out = out.replace(new RegExp(`^[ \\t]*<!--\\s*/?${lang}\\s*-->[ \\t]*\\n`, 'gm'), '');
  out = out.replace(new RegExp(`<!--\\s*/?${lang}\\s*-->`, 'g'), '');
  return out.replace(/\n{3,}/g, '\n\n');
}

function pages(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === 'readme' ? [] : pages(path);
    return e.name.endsWith('.md') ? [path] : [];
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, file] = process.argv.slice(2);
  if (what === 'check') {
    let bad = 0;
    for (const page of pages(dirname(fileURLToPath(import.meta.url)))) {
      for (const p of problems(readFileSync(page, 'utf8'))) {
        console.error(`${page}:${p}`);
        bad++;
      }
    }
    process.exit(bad ? 1 : 0);
  } else if (LANGS.includes(what) && file) {
    process.stdout.write(only(readFileSync(file, 'utf8'), what));
  } else {
    console.error('usage: node docs/languages.mjs check | go <page> | rust <page>');
    process.exit(2);
  }
}
