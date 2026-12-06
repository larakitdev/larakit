// The look of `larakit install` and the plugin commands: a column of steps in the style of @clack/prompts
// (┌ ◇ ◆ ▲ ✗ └), with a spinner while a step runs. Written here because the CLI has no npm dependencies.
import { emitKeypressEvents } from 'node:readline';

const tty = () => Boolean(process.stdout.isTTY) && process.env.TERM !== 'dumb';
const colored = () => tty() && !('NO_COLOR' in process.env);
const paint = (code) => (text) => (colored() ? `\x1b[${code}m${text}\x1b[0m` : text);
export const gray = paint(90), green = paint(32), yellow = paint(33), red = paint(31), cyan = paint(36), bold = paint(1);
const bar = () => gray('│');
const WIDTH = 22;

/** Seconds or milliseconds since `since`, as 12.4s or 300ms. */
export const took = (since) => {
  const ms = Math.round(performance.now() - since);
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
};

/** Whether someone is there to answer questions. */
export const interactive = () => Boolean(process.stdin.isTTY && process.stdout.isTTY);

export function createView(out = (text) => process.stdout.write(text)) {
  const line = (text = '') => out(text + '\n');
  const row = (symbol, label, detail) => line(`${symbol}  ${detail ? label.padEnd(WIDTH) + ' ' + gray(detail) : label}`);
  return {
    intro: (title) => { line(`${gray('┌')}  ${bold(title)}`); line(bar()); },
    line: (text) => line(`${bar()}  ${text}`),
    gap: () => line(bar()),
    done: (label, detail) => row(green('◆'), label, detail),
    warn: (label, detail) => row(yellow('▲'), label, detail),
    fail: (label, detail) => row(red('✗'), label, detail),
    note: (text) => line(`${bar()}  ${gray(text)}`),
    /** A question already answered by what follows it, such as the list before "Continue?". */
    heading: (text) => line(`${green('◇')}  ${text}`),
    outro: (text) => { line(bar()); line(`${gray('└')}  ${text}`); },
    /** A question and its answer, as it reads once it is answered. */
    answered: (question, answer) => { line(`${green('◇')}  ${question}`); line(`${bar()}  ${gray(answer)}`); line(bar()); },

    /** Runs work with a spinner; prints ◆ with the detail it returns, or ✗ with the error's first line. */
    async step(label, work) {
      const start = performance.now();
      const frames = ['◒', '◐', '◓', '◑'];
      let frame = 0, timer;
      const draw = () => out(`\r\x1b[2K${cyan(frames[frame++ % frames.length])}  ${label}${gray('…')}`);
      if (tty()) { draw(); timer = setInterval(draw, 100); }
      const clear = () => { clearInterval(timer); if (tty()) out('\r\x1b[2K'); };
      try {
        const detail = await work(start);
        clear();
        if (detail && typeof detail === 'object') row(yellow('▲'), detail.warn ?? label, detail.detail);
        else row(green('◆'), label, detail ?? took(start));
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

/** Reads one answer from the terminal. `kind` is text, secret or confirm. */
export async function ask(view, { question, fallback = '', kind = 'text', check, quiet = false }) {
  const input = process.stdin, write = (t) => process.stdout.write(t);
  emitKeypressEvents(input);
  const wasRaw = input.isRaw;
  input.setRawMode?.(true);
  input.resume();
  let value = kind === 'confirm' ? Boolean(fallback) : '', error = '';
  const shown = () => {
    if (kind === 'confirm') return value ? `${green('●')} Yes ${gray('/ ○ No')}` : `${gray('○ Yes /')} ${green('●')} No`;
    if (kind === 'secret') return value ? '▪'.repeat(value.length) : gray(fallback === 'random' ? 'Enter for a random one, shown at the end' : '');
    return value || gray(fallback);
  };
  let lines = 0;
  const draw = () => {
    if (lines) write(`\x1b[${lines}A\r\x1b[J`);
    const text = [`${cyan('◆')}  ${question}`, `${cyan('│')}  ${shown()}`, error ? `${yellow('└')}  ${yellow(error)}` : cyan('└')];
    write(text.join('\n') + '\n');
    lines = text.length;
  };
  draw();
  try {
    return await new Promise((done, fail) => {
      const key = (text, k = {}) => {
        if (k.ctrl && k.name === 'c') { input.off('keypress', key); write(`\x1b[${lines}A\r\x1b[J${gray('■')}  ${question}\n${bar()}  ${gray('Cancelled')}\n`); fail(Object.assign(new Error('Cancelled.'), { cancelled: true })); return; }
        if (k.name === 'return' || k.name === 'enter') {
          const answer = kind === 'confirm' ? value : value === '' ? fallback : value;
          const problem = kind === 'confirm' ? '' : check?.(answer) ?? '';
          if (problem) { error = problem; draw(); return; }
          input.off('keypress', key);
          write(`\x1b[${lines}A\r\x1b[J`);
          const said = kind === 'confirm' ? (answer ? 'Yes' : 'No') : kind === 'secret' ? (value ? '▪'.repeat(value.length) : 'random') : answer;
          if (!quiet) view.answered(question, said);
          done(answer);
          return;
        }
        error = '';
        if (kind === 'confirm') {
          if (['left', 'right', 'up', 'down', 'tab'].includes(k.name)) value = !value;
          else if (k.name === 'y') value = true;
          else if (k.name === 'n') value = false;
        } else if (k.name === 'backspace') value = value.slice(0, -1);
        else if (k.ctrl && k.name === 'u') value = '';
        else if (text && !k.ctrl && !k.meta && text >= ' ') value += text;
        draw();
      };
      input.on('keypress', key);
    });
  } finally {
    input.setRawMode?.(wasRaw);
    input.pause();
  }
}
