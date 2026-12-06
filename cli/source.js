// Reading Go and Rust source without a parser, for `larakit upgrade`'s codemods. The CLI has no dependencies, and the
// settings the codemods change have a regular shape: a field of a composite literal (Go) or a call in a builder chain
// (Rust). So the source is first masked (comments and the insides of strings become spaces, offsets stay the same),
// brackets are matched on the masked text, and a codemod changes only a shape it recognises. Anything else goes to
// the "Do this yourself" list, and the build at the end of the upgrade is the last check.

/** The text with comments and the contents of strings and runes blanked out. Quotes and newlines stay. */
export function mask(text, lang) {
  const out = text.split('');
  const blank = (from, to) => { for (let i = from; i < to; i++) if (out[i] !== '\n') out[i] = ' '; };
  let i = 0;
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (c === '/' && n === '/') {
      const end = text.indexOf('\n', i);
      const stop = end < 0 ? text.length : end;
      blank(i, stop);
      i = stop;
    } else if (c === '/' && n === '*') {
      // Rust's block comments nest; Go's don't.
      let depth = 1, j = i + 2;
      while (j < text.length && depth) {
        if (lang === 'rust' && text[j] === '/' && text[j + 1] === '*') { depth++; j += 2; }
        else if (text[j] === '*' && text[j + 1] === '/') { depth--; j += 2; }
        else j++;
      }
      blank(i, j);
      i = j;
    } else if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      blank(i + 1, j);
      i = j + 1;
    } else if (c === '`' && lang === 'go') {
      const end = text.indexOf('`', i + 1);
      const stop = end < 0 ? text.length : end;
      blank(i + 1, stop);
      i = stop + 1;
    } else if (lang === 'rust' && c === 'r' && /^r#*"/.test(text.slice(i, i + 20)) && !/[A-Za-z0-9_]/.test(text[i - 1] ?? '')) {
      const hashes = text.slice(i + 1).match(/^#*/)[0];
      const open = i + 1 + hashes.length;
      const end = text.indexOf('"' + hashes, open + 1);
      const stop = end < 0 ? text.length : end;
      blank(open + 1, stop);
      i = stop + 1 + hashes.length;
    } else if (c === "'") {
      // A rune or char ('a', '\n', '\u{1F600}'); in Rust a quote followed by a name is a lifetime.
      const rune = text.slice(i).match(/^'(\\(u\{[0-9a-fA-F]+\}|x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|U[0-9a-fA-F]{8}|[0-7]{3}|.)|[^\\'\n])'/u);
      if (rune) {
        blank(i + 1, i + rune[0].length - 1);
        i += rune[0].length;
      } else i++;
    } else i++;
  }
  return out.join('');
}

const OPEN = { '(': ')', '[': ']', '{': '}' };

/** The index of the bracket that closes the one at `at`, in masked text; -1 when it isn't closed. */
export function closing(masked, at) {
  const stack = [];
  for (let i = at; i < masked.length; i++) {
    const c = masked[i];
    if (OPEN[c]) stack.push(OPEN[c]);
    else if (c === ')' || c === ']' || c === '}') {
      if (stack.pop() !== c) return -1;
      if (!stack.length) return i;
    }
  }
  return -1;
}

/** The 1-based line of an offset. */
export const lineAt = (text, at) => text.slice(0, at).split('\n').length;

/** The pieces between top-level commas of the bracketed list that opens at `open`, with their offsets. */
export function items(masked, open) {
  const close = closing(masked, open);
  if (close < 0) return undefined;
  const list = [];
  let depth = 0, start = open + 1;
  for (let i = open + 1; i <= close; i++) {
    const c = masked[i];
    if (OPEN[c]) depth++;
    else if ((c === ')' || c === ']' || c === '}') && i < close) depth--;
    if ((c === ',' && depth === 0) || i === close) {
      const raw = masked.slice(start, i);
      if (raw.trim()) {
        const lead = raw.match(/^\s*/)[0].length, trail = raw.match(/\s*$/)[0].length;
        list.push({ start: start + lead, end: i - trail, comma: c === ',' ? i : -1 });
      }
      start = i + 1;
    }
  }
  return { close, list };
}

/** The fields of a Go composite literal whose `{` is at `open`: { key, start, end, value: [from, to], comma }. */
export function goFields(masked, open) {
  const found = items(masked, open);
  if (!found) return undefined;
  return {
    close: found.close,
    fields: found.list.map((item) => {
      const key = masked.slice(item.start, item.end).match(/^([A-Za-z_]\w*)\s*:\s*/);
      return { ...item, key: key?.[1], value: key ? [item.start + key[0].length, item.end] : [item.start, item.end] };
    }),
  };
}

/**
 * The calls chained after the expression that ends at `from` (just after its closing bracket): `.name(...)` and
 * `.name::<T>(...)`, as { name, dot, args: [from, to], end }. It stops at anything else, such as `;` or `)`.
 */
export function chain(masked, from) {
  const calls = [];
  let at = from;
  for (;;) {
    const m = masked.slice(at).match(/^\s*\.\s*([a-z_]\w*)\s*(::\s*<)?/);
    if (!m) break;
    const dot = at + m[0].indexOf('.');
    let open = at + m[0].length;
    if (m[2]) {
      // Skip the turbofish: count angle brackets.
      let depth = 1, j = open;
      while (j < masked.length && depth) { if (masked[j] === '<') depth++; else if (masked[j] === '>') depth--; j++; }
      open = j;
    }
    const paren = masked.slice(open).match(/^\s*\(/);
    if (!paren) break;
    const p = open + paren[0].length - 1, close = closing(masked, p);
    if (close < 0) break;
    calls.push({ name: m[1], dot, args: [p + 1, close], end: close + 1, turbofish: Boolean(m[2]) });
    at = close + 1;
  }
  return calls;
}

/** The start of the line holding `at`, and that line's indentation. */
export function lineStart(text, at) {
  const start = text.lastIndexOf('\n', at - 1) + 1;
  return { start, indent: text.slice(start).match(/^[ \t]*/)[0] };
}

/**
 * The span to delete to take out [from, to) together with what belongs to it: a comma after it, and, when nothing else
 * is on its line(s), the whole lines plus the comment lines right above them.
 */
export function wholeLines(text, from, to, { comma = -1 } = {}) {
  let end = comma >= 0 ? comma + 1 : to;
  const { start } = lineStart(text, from);
  const before = text.slice(start, from);
  let lineEnd = text.indexOf('\n', end);
  if (lineEnd < 0) lineEnd = text.length;
  const after = text.slice(end, lineEnd);
  if (!before.trim() && !after.trim()) {
    // Comment lines just above describe what goes.
    let top = start;
    for (;;) {
      if (top === 0) break;
      const prev = text.lastIndexOf('\n', top - 2) + 1;
      if (!/^[ \t]*\/\/(?!\s*larakit:)/.test(text.slice(prev, top - 1))) break;
      top = prev;
    }
    return [top, Math.min(text.length, lineEnd + 1)];
  }
  // Something else shares the line: take the item, its comma and the spaces after it.
  if (comma >= 0) {
    while (end < text.length && (text[end] === ' ' || text[end] === '\t')) end++;
    // The last item of its line: the spaces before it go too.
    let begin = from;
    if (end === lineEnd || text[end] === '\n') while (begin > 0 && /[ \t]/.test(text[begin - 1])) begin--;
    return [begin, end];
  }
  // The last item of a list on one line: take the comma before it instead.
  let begin = from;
  while (begin > 0 && /[ \t]/.test(text[begin - 1])) begin--;
  if (text[begin - 1] === ',') begin--;
  return [begin, to];
}

/** The text with the edits ([from, to, replacement]) made. They must not overlap. */
export function edit(text, edits) {
  const sorted = [...edits].sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  let out = text, last = Infinity;
  for (const [from, to, replacement = ''] of sorted) {
    if (to > last) throw new Error(`Two changes overlap at offset ${from}.`);
    out = out.slice(0, from) + replacement + out.slice(to);
    last = from;
  }
  return out;
}

/** The text of a Go or Rust string literal, or undefined when it is not one. */
export function literal(source) {
  const s = source.trim();
  if (/^"(?:[^"\\\n]|\\.)*"$/.test(s)) {
    try { return JSON.parse(s); } catch { return undefined; }
  }
  if (/^`[^`]*`$/.test(s)) return s.slice(1, -1);
  return undefined;
}

/** Lines added and removed between two texts (a longest-common-subsequence diff of lines). */
export function lineDiff(a, b) {
  const x = a.split('\n'), y = b.split('\n');
  if (x.length * y.length > 4_000_000) return { added: y.length, removed: x.length };
  const row = new Array(y.length + 1).fill(0);
  for (let i = x.length - 1; i >= 0; i--) {
    let diag = 0;
    for (let j = y.length - 1; j >= 0; j--) {
      const keep = row[j];
      row[j] = x[i] === y[j] ? diag + 1 : Math.max(row[j], row[j + 1]);
      diag = keep;
    }
  }
  const common = row[0];
  return { added: y.length - common, removed: x.length - common };
}
