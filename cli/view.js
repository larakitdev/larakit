// The Larakit CLI design system: emerald brand badge, connected vertical timeline, rounded callout
// boxes, animated spinners with live elapsed time, and bordered interactive prompts (text, secret,
// confirm, select, multiselect). Written with zero external npm dependencies.
import { emitKeypressEvents } from 'node:readline';

const tty = (stream = process.stdout) => Boolean(stream?.isTTY) && process.env.TERM !== 'dumb';
const forceColor = () => process.env.FORCE_COLOR !== undefined && process.env.FORCE_COLOR !== '0';
const colored = (stream = process.stdout) => !('NO_COLOR' in process.env) && (tty(stream) || forceColor());
const truecolor = () => /^(truecolor|24bit)$/i.test(process.env.COLORTERM ?? '');

const sgr = (trueSeq, ansiSeq, stream) => (text) =>
  colored(stream) ? `\x1b[${truecolor() ? trueSeq : ansiSeq}m${text}\x1b[0m` : String(text);

export const gray = sgr('38;2;113;113;122', '90');
export const green = sgr('38;2;34;197;94', '32');
export const emerald = sgr('38;2;16;185;129', '32');
export const mint = sgr('38;2;110;231;183', '92');
export const yellow = sgr('38;2;245;158;11', '33');
export const red = sgr('38;2;239;68;68', '31');
export const cyan = sgr('38;2;56;189;248', '36');
export const bold = (text) => (colored() ? `\x1b[1m${text}\x1b[0m` : String(text));
export const dim = (text) => (colored() ? `\x1b[2m${text}\x1b[0m` : String(text));
export const white = sgr('38;2;244;244;245', '97');

/** Renders the signature Larakit emerald pill badge (or `[TEXT]` when uncolored). */
export const badge = (text = 'LARAKIT', tone = 'emerald', stream = process.stdout) => {
  const label = ` ${text} `;
  if (!colored(stream)) return `[${text}]`;
  const seq = {
    emerald: truecolor() ? '48;2;16;185;129;38;2;4;34;22;1' : '42;30;1',
    cyan: truecolor() ? '48;2;14;116;144;38;2;240;249;255;1' : '46;30;1',
    amber: truecolor() ? '48;2;245;158;11;38;2;28;25;23;1' : '43;30;1',
    red: truecolor() ? '48;2;220;38;38;38;2;255;255;255;1' : '41;97;1',
    gray: truecolor() ? '48;2;63;63;70;38;2;244;244;245;1' : '100;97;1',
  }[tone] ?? (truecolor() ? '48;2;16;185;129;38;2;4;34;22;1' : '42;30;1');
  return `\x1b[${seq}m${label}\x1b[0m`;
};

// eslint-disable-next-line no-control-regex
const ANSI_RE = /\x1b\[[0-9;?]*[ -/]*[@-~]/g;
export const stripAnsi = (text) => String(text ?? '').replace(ANSI_RE, '');
export const visibleLen = (text) => [...stripAnsi(text)].length;

const padEndVisible = (text, width) => {
  const pad = Math.max(0, width - visibleLen(text));
  return text + ' '.repeat(pad);
};

const clipText = (text, max) => {
  const str = String(text ?? '');
  const chars = [...str];
  if (max <= 0) return '';
  return chars.length <= max ? str : `${chars.slice(0, Math.max(0, max - 1)).join('')}…`;
};

export const panelWidth = (stream = process.stdout, max = 82) => {
  const cols = stream?.columns || 80;
  return Math.max(54, Math.min(cols - 2, max));
};

/** Wraps plain/ANSI text to at most `max` visible columns while keeping word boundaries cleanly. */
function wrapLine(raw, max) {
  const str = String(raw ?? '');
  if (visibleLen(str) <= max) return [str];
  // Do not aggressively slice mid-ANSI sequence: fall back cleanly if ANSI codes are complex.
  if (ANSI_RE.test(str)) {
    ANSI_RE.lastIndex = 0;
    return [str];
  }
  const words = str.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) { cur = w; continue; }
    if (cur.length + 1 + w.length <= max) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur || !lines.length) lines.push(cur);
  return lines;
}

const bar = () => gray('│');
const WIDTH = 24;

/** Seconds or milliseconds since `since`, as 1.50s or 38ms. */
export const took = (since) => {
  const ms = Math.round(performance.now() - since);
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`;
};

/** Whether someone is there to answer questions. */
export const interactive = (input = process.stdin, output = process.stdout) => Boolean(input?.isTTY && output?.isTTY);

export function createView(out = (text) => process.stdout.write(text), { stream = process.stdout } = {}) {
  const line = (text = '') => out(text + '\n');
  const row = (symbol, label, detail) =>
    line(`${symbol}  ${detail ? padEndVisible(label, WIDTH) + ' ' + gray(detail) : label}`);

  const toneColors = {
    success: { border: gray, title: emerald, iconColor: emerald },
    info: { border: gray, title: cyan, iconColor: cyan },
    warn: { border: yellow, title: yellow, iconColor: yellow },
    error: { border: red, title: red, iconColor: red },
  };

  return {
    intro(title, subtitle = '') {
      const sub = subtitle ? `  ${gray(subtitle)}` : '';
      line(`${gray('┌')}  ${badge('LARAKIT', 'emerald', stream)}  ${bold(title)}${sub}`);
      line(bar());
    },
    section(title) {
      line(`${mint('◇')}  ${bold(title)}`);
      line(bar());
    },
    line: (text) => line(`${bar()}  ${text}`),
    gap: () => line(bar()),
    info: (label, detail) => row(cyan('◆'), label, detail),
    done: (label, detail) => row(emerald('✓'), label, detail),
    warn: (label, detail) => row(yellow('▲'), label, detail),
    fail: (label, detail) => row(red('✗'), label, detail),
    note: (text) => line(`${bar()}  ${gray(text)}`),
    /** A question already answered by what follows it, such as the list before "Continue?". */
    heading: (text) => line(`${emerald('◇')}  ${text}`),
    outro(text) {
      line(bar());
      line(`${gray('└')}  ${emerald(text)}`);
    },
    /** A question and its answer, as it reads once it is answered. */
    answered(question, answer) {
      line(`${emerald('✓')}  ${question}`);
      line(`${bar()}  ${mint(answer)}`);
      line(bar());
    },
    /** Aligned key/value rows rendered inside the connected rail. */
    kv(rows, value) {
      const pairs = Array.isArray(rows) ? rows : [[rows, value]];
      const clean = pairs.filter(Boolean);
      if (!clean.length) return;
      const w = Math.max(...clean.map(([k]) => visibleLen(k)));
      for (const [k, v] of clean) {
        line(`${bar()}  ${padEndVisible(gray(k), w)}  ${v}`);
      }
    },
    /** File/dependency change plan list with colored action tags (`create`, `change`, `add`, `remove`). */
    changes(items) {
      const verbTone = {
        create: emerald('create'),
        change: cyan('change'),
        update: cyan('update'),
        add: mint('add   '),
        remove: red('remove'),
        refresh: cyan('refresh'),
        skip: gray('skip  '),
      };
      for (const item of items) {
        const tag = verbTone[item.action] ?? gray(String(item.action).padEnd(6));
        const reason = item.why ? `  ${gray(`(${item.why})`)}` : '';
        line(`${bar()}  ${tag}  ${item.file}${reason}`);
      }
    },
    /** Rounded callout box styled in Larakit's emerald aesthetic with ANSI-safe right padding. */
    box(title, bodyLines = [], { tone = 'success', icon = '✓', width } = {}) {
      const palette = toneColors[tone] ?? toneColors.success;
      const lines = Array.isArray(bodyLines) ? bodyLines : String(bodyLines).split('\n');
      const maxTerm = panelWidth(stream);
      const innerMin = Math.max(
        48,
        Math.min(maxTerm - 4, width ?? Math.max(visibleLen(title) + 8, ...lines.map((l) => visibleLen(l) + 4), 60)),
      );
      const wrapped = lines.flatMap((l) => (l === '' ? [''] : wrapLine(l, innerMin - 4)));
      const inner = Math.max(innerMin, visibleLen(title) + 8, ...wrapped.map((l) => visibleLen(l) + 4));
      const headPrefix = `${palette.iconColor(icon)}  ${bold(palette.title(title))} `;
      const topFill = Math.max(2, inner - visibleLen(headPrefix) + 1);
      line(`${headPrefix}${palette.border('─'.repeat(topFill) + '╮')}`);
      for (const content of wrapped) {
        const padded = padEndVisible(content, inner - 4);
        line(`${palette.border('│')}  ${padded}  ${palette.border('│')}`);
      }
      line(`${palette.border('╰' + '─'.repeat(inner) + '╯')}`);
    },
    /** Runs work with an animated emerald spinner & live timer; prints ✓ with detail or ✗ on failure. */
    async step(label, work) {
      const start = performance.now();
      const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
      let frame = 0, timer;
      const draw = () => {
        const elapsed = took(start);
        out(`\r\x1b[2K${emerald(frames[frame++ % frames.length])}  ${padEndVisible(label, WIDTH)} ${gray(elapsed)}`);
      };
      if (tty(stream)) { draw(); timer = setInterval(draw, 80); }
      const clear = () => { clearInterval(timer); if (tty(stream)) out('\r\x1b[2K'); };
      try {
        const detail = await work(start);
        clear();
        if (detail && typeof detail === 'object') row(yellow('▲'), detail.warn ?? label, detail.detail);
        else row(emerald('✓'), label, detail ?? took(start));
        return detail;
      } catch (error) {
        clear();
        row(red('✗'), label, firstLine(error.message));
        throw error;
      }
    },
  };
}

export const firstLine = (text) => String(text).trim().split('\n')[0].slice(0, 160);

function promptStreams(options) {
  return {
    input: options.input ?? process.stdin,
    output: options.output ?? process.stdout,
  };
}

function writePromptBlock(output, previousLines, nextLines) {
  const clear = previousLines && tty(output) ? `\x1b[${previousLines}A\r\x1b[J` : '';
  output.write(clear + nextLines.join('\n') + '\n');
  return nextLines.length;
}

/** Reads a text, secret, or confirm answer inside a Larakit rounded bordered input box. */
export async function ask(view, options) {
  const { question, hint, placeholder = '', fallback = '', kind = 'text', check, quiet = false } = options;
  const { input, output } = promptStreams(options);
  emitKeypressEvents(input);
  const wasRaw = input.isRaw;
  input.setRawMode?.(true);
  input.resume();

  let value = kind === 'confirm' ? Boolean(fallback) : '';
  let cursor = value.length;
  let error = '';
  let lines = 0;

  const boxWidth = Math.max(46, Math.min(panelWidth(output, 72), 68));
  const inner = boxWidth - 2;

  const renderLines = () => {
    const border = error ? yellow : emerald;
    const headHint = hint ? `  ${gray(hint)}` : (kind !== 'confirm' && fallback && fallback !== 'random' ? `  ${gray(`(${fallback})`)}` : '');
    const title = `${emerald('◆')}  ${bold(question)}${headHint}`;
    const top = border('╭' + '─'.repeat(inner) + '╮');
    const bottom = border('╰' + '─'.repeat(inner) + '╯');

    let content;
    if (kind === 'confirm') {
      const yesPill = value ? `${emerald('● Yes')}` : `${gray('○ Yes')}`;
      const noPill = !value ? `${emerald('● No')}` : `${gray('○ No')}`;
      const help = gray('←/→ or y/n · Enter');
      const left = `  ${yesPill}    ${noPill}`;
      const gap = Math.max(2, inner - visibleLen(left) - visibleLen(help) - 2);
      content = `${left}${' '.repeat(gap)}${help}  `;
    } else if (kind === 'secret') {
      const masked = value ? '•'.repeat(value.length) : '';
      if (!masked) {
        const emptyHint = fallback === 'random' ? 'Enter for generated password' : (placeholder || fallback);
        content = ` ${mint('▏')}${gray(emptyHint)}`;
      } else {
        const left = masked.slice(0, cursor);
        const right = masked.slice(cursor);
        content = ` ${left}${mint('▏')}${right}`;
      }
    } else {
      if (!value) {
        const ghost = placeholder || fallback;
        content = ` ${mint('▏')}${gray(ghost)}`;
      } else {
        const visMax = inner - 4;
        const offset = Math.max(0, cursor - visMax);
        const slice = value.slice(offset, offset + visMax);
        const rel = cursor - offset;
        content = ` ${slice.slice(0, rel)}${mint('▏')}${slice.slice(rel)}`;
      }
    }

    const row = `${border('│')}${padEndVisible(content, inner)}${border('│')}`;
    const out = [title, top, row, bottom];
    if (error) out.push(`  ${yellow('▲')}  ${yellow(error)}`);
    return out;
  };

  lines = writePromptBlock(output, lines, renderLines());

  try {
    return await new Promise((done, fail) => {
      const finish = (cancelled, payload) => {
        input.off('keypress', onKey);
        if (tty(output) && lines) output.write(`\x1b[${lines}A\r\x1b[J`);
        if (cancelled) {
          output.write(`${red('■')}  ${question}\n${bar()}  ${gray('Cancelled')}\n`);
          fail(Object.assign(new Error('Cancelled.'), { cancelled: true }));
          return;
        }
        const said = kind === 'confirm'
          ? (payload ? 'Yes' : 'No')
          : kind === 'secret'
            ? (value ? '•'.repeat(value.length) : 'random')
            : payload;
        if (!quiet) view.answered(question, String(said));
        done(payload);
      };

      const onKey = (str, k = {}) => {
        if ((k.ctrl && k.name === 'c') || k.name === 'escape') return finish(true);
        if (k.name === 'return' || k.name === 'enter') {
          const answer = kind === 'confirm' ? value : (value === '' ? fallback : value);
          const problem = kind === 'confirm' ? '' : (check?.(answer) ?? '');
          if (problem) {
            error = problem;
            lines = writePromptBlock(output, lines, renderLines());
            return;
          }
          return finish(false, answer);
        }

        error = '';
        if (kind === 'confirm') {
          if (['left', 'right', 'up', 'down', 'tab', 'space'].includes(k.name) || str === ' ') value = !value;
          else if (str?.toLowerCase() === 'y') value = true;
          else if (str?.toLowerCase() === 'n') value = false;
        } else {
          if (k.name === 'left') cursor = Math.max(0, cursor - 1);
          else if (k.name === 'right') cursor = Math.min(value.length, cursor + 1);
          else if (k.name === 'home' || (k.ctrl && k.name === 'a')) cursor = 0;
          else if (k.name === 'end' || (k.ctrl && k.name === 'e')) cursor = value.length;
          else if (k.ctrl && k.name === 'u') { value = ''; cursor = 0; }
          else if (k.name === 'backspace') {
            if (cursor > 0) {
              value = value.slice(0, cursor - 1) + value.slice(cursor);
              cursor--;
            }
          } else if (k.name === 'delete') {
            if (cursor < value.length) {
              value = value.slice(0, cursor) + value.slice(cursor + 1);
            }
          } else if (str && !k.ctrl && !k.meta && str >= ' ') {
            value = value.slice(0, cursor) + str + value.slice(cursor);
            cursor += str.length;
          }
        }
        lines = writePromptBlock(output, lines, renderLines());
      };

      input.on('keypress', onKey);
    });
  } finally {
    input.setRawMode?.(wasRaw);
    input.pause?.();
  }
}

const normalizeOptions = (options) =>
  options.map((o) => (typeof o === 'string' ? { value: o, label: o, hint: '' } : { hint: '', label: String(o.value), ...o }));

/** Interactive single-option selector rendered inside a rounded Larakit box. */
export async function select(view, options) {
  const { question, hint, initial = 0, quiet = false } = options;
  const items = normalizeOptions(options.options ?? []);
  if (!items.length) throw new Error('select() requires at least one option.');
  const { input, output } = promptStreams(options);
  emitKeypressEvents(input);
  const wasRaw = input.isRaw;
  input.setRawMode?.(true);
  input.resume();

  let index = typeof initial === 'number'
    ? Math.max(0, Math.min(items.length - 1, initial))
    : Math.max(0, items.findIndex((item) => item.value === initial));
  let lines = 0;
  const boxWidth = Math.max(50, Math.min(panelWidth(output, 74), 72));
  const inner = boxWidth - 2;
  const maxRows = 10;

  const renderLines = () => {
    const start = Math.max(0, Math.min(items.length - maxRows, index - Math.floor(maxRows / 2)));
    const slice = items.slice(start, start + maxRows);
    const title = `${emerald('◆')}  ${bold(question)}${hint ? `  ${gray(hint)}` : ''}`;
    const top = emerald('╭' + '─'.repeat(inner) + '╮');
    const rows = slice.map((item, offset) => {
      const i = start + offset;
      const active = i === index;
      const pointer = active ? emerald('❯ ●') : gray('  ○');
      const label = active ? bold(white(item.label)) : item.label;
      const head = ` ${pointer} ${label}`;
      const room = inner - visibleLen(head) - 3;
      const desc = item.hint && room > 4 ? `  ${gray(clipText(item.hint, room))}` : '';
      return `${emerald('│')}${padEndVisible(`${head}${desc}`, inner)}${emerald('│')}`;
    });
    const footerText = items.length > maxRows
      ? ` ↑/↓ move (${index + 1}/${items.length}) · Enter select`
      : ' ↑/↓ move · Enter select';
    const footer = `${emerald('│')}${padEndVisible(gray(footerText), inner)}${emerald('│')}`;
    const bottom = emerald('╰' + '─'.repeat(inner) + '╯');
    return [title, top, ...rows, footer, bottom];
  };

  lines = writePromptBlock(output, lines, renderLines());

  try {
    return await new Promise((done, fail) => {
      const onKey = (str, k = {}) => {
        if ((k.ctrl && k.name === 'c') || k.name === 'escape') {
          input.off('keypress', onKey);
          if (tty(output) && lines) output.write(`\x1b[${lines}A\r\x1b[J`);
          output.write(`${red('■')}  ${question}\n${bar()}  ${gray('Cancelled')}\n`);
          fail(Object.assign(new Error('Cancelled.'), { cancelled: true }));
          return;
        }
        if (k.name === 'return' || k.name === 'enter') {
          const chosen = items[index];
          input.off('keypress', onKey);
          if (tty(output) && lines) output.write(`\x1b[${lines}A\r\x1b[J`);
          if (!quiet) view.answered(question, chosen.label);
          done(chosen.value);
          return;
        }
        if (k.name === 'up' || k.name === 'k' || str === 'k') index = (index - 1 + items.length) % items.length;
        else if (k.name === 'down' || k.name === 'j' || str === 'j') index = (index + 1) % items.length;
        else if (k.name === 'home') index = 0;
        else if (k.name === 'end') index = items.length - 1;
        lines = writePromptBlock(output, lines, renderLines());
      };
      input.on('keypress', onKey);
    });
  } finally {
    input.setRawMode?.(wasRaw);
    input.pause?.();
  }
}

/** Interactive multi-option checklist rendered inside a rounded Larakit box. */
export async function multiselect(view, options) {
  const { question, hint, initial = [], required = false, quiet = false } = options;
  const items = normalizeOptions(options.options ?? []);
  if (!items.length) throw new Error('multiselect() requires at least one option.');
  const { input, output } = promptStreams(options);
  emitKeypressEvents(input);
  const wasRaw = input.isRaw;
  input.setRawMode?.(true);
  input.resume();

  let index = 0;
  const selected = new Set(initial);
  let error = '';
  let lines = 0;
  const boxWidth = Math.max(54, Math.min(panelWidth(output, 76), 74));
  const inner = boxWidth - 2;
  const maxRows = 12;

  const renderLines = () => {
    const border = error ? yellow : emerald;
    const start = Math.max(0, Math.min(items.length - maxRows, index - Math.floor(maxRows / 2)));
    const slice = items.slice(start, start + maxRows);
    const title = `${emerald('◆')}  ${bold(question)}${hint ? `  ${gray(hint)}` : ''}`;
    const top = border('╭' + '─'.repeat(inner) + '╮');
    const rows = slice.map((item, offset) => {
      const i = start + offset;
      const active = i === index;
      const on = selected.has(item.value);
      const pointer = active ? emerald('❯') : ' ';
      const check = on ? emerald('◼') : gray('◻');
      const label = active ? bold(white(item.label)) : item.label;
      const head = ` ${pointer} ${check} ${label}`;
      const room = inner - visibleLen(head) - 3;
      const desc = item.hint && room > 4 ? `  ${gray(clipText(item.hint, room))}` : '';
      return `${border('│')}${padEndVisible(`${head}${desc}`, inner)}${border('│')}`;
    });
    const footerText = ` ${selected.size} selected · Space toggle · a all · Enter confirm`;
    const footer = `${border('│')}${padEndVisible(gray(footerText), inner)}${border('│')}`;
    const bottom = border('╰' + '─'.repeat(inner) + '╯');
    const out = [title, top, ...rows, footer, bottom];
    if (error) out.push(`  ${yellow('▲')}  ${yellow(error)}`);
    return out;
  };

  lines = writePromptBlock(output, lines, renderLines());

  try {
    return await new Promise((done, fail) => {
      const onKey = (str, k = {}) => {
        if ((k.ctrl && k.name === 'c') || k.name === 'escape') {
          input.off('keypress', onKey);
          if (tty(output) && lines) output.write(`\x1b[${lines}A\r\x1b[J`);
          output.write(`${red('■')}  ${question}\n${bar()}  ${gray('Cancelled')}\n`);
          fail(Object.assign(new Error('Cancelled.'), { cancelled: true }));
          return;
        }
        if (k.name === 'return' || k.name === 'enter') {
          if (required && selected.size === 0) {
            error = 'Select at least one option.';
            lines = writePromptBlock(output, lines, renderLines());
            return;
          }
          const values = items.filter((item) => selected.has(item.value)).map((item) => item.value);
          const labels = items.filter((item) => selected.has(item.value)).map((item) => item.label);
          input.off('keypress', onKey);
          if (tty(output) && lines) output.write(`\x1b[${lines}A\r\x1b[J`);
          if (!quiet) view.answered(question, labels.length ? labels.join(', ') : 'none');
          done(values);
          return;
        }
        error = '';
        if (k.name === 'up' || k.name === 'k' || str === 'k') index = (index - 1 + items.length) % items.length;
        else if (k.name === 'down' || k.name === 'j' || str === 'j') index = (index + 1) % items.length;
        else if (k.name === 'home') index = 0;
        else if (k.name === 'end') index = items.length - 1;
        else if (k.name === 'space' || str === ' ') {
          const val = items[index].value;
          if (selected.has(val)) selected.delete(val);
          else selected.add(val);
        } else if (str?.toLowerCase() === 'a') {
          if (selected.size === items.length) selected.clear();
          else items.forEach((item) => selected.add(item.value));
        }
        lines = writePromptBlock(output, lines, renderLines());
      };
      input.on('keypress', onKey);
    });
  } finally {
    input.setRawMode?.(wasRaw);
    input.pause?.();
  }
}
