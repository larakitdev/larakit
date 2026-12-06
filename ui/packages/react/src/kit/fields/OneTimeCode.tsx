import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { useT } from '../i18n';

export type OneTimeCodeProps = {
  id: string;
  value: string;
  set: (v: string) => void;
  length?: number;
  numeric?: boolean;
  submitOnCompletion?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
};

/** Segmented OTP input with paste distribution, arrow navigation, backspace jump, and optional auto-submit. */
export function OneTimeCode({
  id,
  value,
  set,
  length = 6,
  numeric = false,
  submitOnCompletion = false,
  readOnly = false,
  invalid = false,
  describedBy,
  required = false,
}: OneTimeCodeProps) {
  const t = useT();
  const len = Math.max(1, length);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const toCells = (v: string) => Array.from({ length: len }, (_, i) => v[i] ?? '');

  const [cells, setCells] = useState<string[]>(() => toCells(value));
  const [submitTick, setSubmitTick] = useState(0);
  const lastEmitted = useRef(value);

  useEffect(() => {
    if (value !== lastEmitted.current) {
      lastEmitted.current = value;
      setCells(toCells(value));
    }
  }, [value, len]);

  useEffect(() => {
    if (submitTick === 0) return;
    const form = refs.current[0]?.closest('form');
    if (!form) return;
    if (typeof form.requestSubmit === 'function') form.requestSubmit();
    else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }, [submitTick]);

  const filter = (raw: string) => (numeric ? raw.replace(/\D/g, '') : raw.replace(/\s+/g, ''));

  const commitCells = (next: string[], checkComplete: boolean) => {
    setCells(next);
    const joined = next.join('');
    lastEmitted.current = joined;
    set(joined);
    if (checkComplete && submitOnCompletion && next.every((c) => c !== '')) {
      setSubmitTick((n) => n + 1);
    }
  };

  const focusAt = (idx: number) => {
    const clamped = Math.max(0, Math.min(len - 1, idx));
    refs.current[clamped]?.focus();
    refs.current[clamped]?.select();
  };

  const distribute = (raw: string, startIdx: number) => {
    const chars = filter(raw).split('');
    if (!chars.length) return;
    const baseIdx = chars.length >= len ? 0 : startIdx;
    const next = [...cells];
    let lastPos = baseIdx;
    for (let i = 0; i < chars.length && baseIdx + i < len; i++) {
      next[baseIdx + i] = chars[i];
      lastPos = baseIdx + i;
    }
    commitCells(next, true);
    focusAt(Math.min(len - 1, lastPos + 1));
  };

  const handleChange = (idx: number, raw: string) => {
    if (readOnly) return;
    if (raw === '') {
      const next = [...cells];
      next[idx] = '';
      commitCells(next, false);
      return;
    }
    const clean = filter(raw);
    if (!clean) return;

    if (clean.length === 2 && cells[idx] && clean.includes(cells[idx])) {
      const typed = clean[0] === cells[idx] ? clean[1] : clean[0];
      const next = [...cells];
      next[idx] = typed;
      commitCells(next, true);
      if (idx < len - 1) focusAt(idx + 1);
      return;
    }

    if (clean.length > 1) {
      distribute(clean, idx);
      return;
    }

    const next = [...cells];
    next[idx] = clean;
    commitCells(next, true);
    if (idx < len - 1) focusAt(idx + 1);
  };

  const handlePaste = (idx: number, e: ClipboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const pasted = e.clipboardData?.getData('text') ?? '';
    if (!pasted) return;
    e.preventDefault();
    distribute(pasted, idx);
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (idx > 0) focusAt(idx - 1);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (idx < len - 1) focusAt(idx + 1);
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      focusAt(0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      focusAt(len - 1);
      return;
    }
    if (e.key === 'Backspace' && !readOnly) {
      if (cells[idx]) {
        e.preventDefault();
        const next = [...cells];
        next[idx] = '';
        commitCells(next, false);
      } else if (idx > 0) {
        e.preventDefault();
        const next = [...cells];
        next[idx - 1] = '';
        commitCells(next, false);
        focusAt(idx - 1);
      }
    }
  };

  return (
    <div dir="ltr" data-lk="otp" className="flex flex-wrap items-center gap-2">
      {cells.map((char, idx) => (
        <input
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          id={idx === 0 ? id : undefined}
          type="text"
          inputMode={numeric ? 'numeric' : 'text'}
          pattern={numeric ? '[0-9]*' : undefined}
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={len}
          readOnly={readOnly}
          value={char}
          aria-label={t('form.otpDigit', { n: idx + 1, total: len })}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          data-lk="otp-digit"
          className="input otp-box h-11 w-10 px-0 text-center font-mono text-base font-semibold"
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => handleChange(idx, e.target.value)}
          onPaste={(e) => handlePaste(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
        />
      ))}
    </div>
  );
}
