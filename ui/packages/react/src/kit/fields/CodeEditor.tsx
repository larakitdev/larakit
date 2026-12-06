import { useRef, useState, type KeyboardEvent } from 'react';
import { useT } from '../i18n';
import { Icon } from '../icons';

export type CodeEditorProps = {
  id: string;
  value: string;
  set: (v: string) => void;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  language?: string;
  wrap?: boolean;
  minHeight?: number;
  maxHeight?: number;
};

/** Monospace code editor with line numbers, Tab indent, wrap toggle, language badge, and copy button. */
export function CodeEditor({
  id,
  value,
  set,
  invalid,
  describedBy,
  required,
  readOnly,
  placeholder,
  language = 'text',
  wrap: initialWrap = false,
  minHeight = 160,
  maxHeight = 480,
}: CodeEditorProps) {
  const t = useT();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [wrapped, setWrapped] = useState(initialWrap);
  const [copied, setCopied] = useState(false);

  const lines = Math.max(1, value.split('\n').length);

  const syncScroll = () => {
    if (gutterRef.current && areaRef.current) {
      gutterRef.current.scrollTop = areaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly || e.key !== 'Tab') return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (!e.shiftKey) {
      const next = value.slice(0, start) + '  ' + value.slice(end);
      set(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    } else {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const linePrefix = value.slice(lineStart, start);
      const trimLen = linePrefix.startsWith('  ') ? 2 : linePrefix.startsWith(' ') || linePrefix.startsWith('\t') ? 1 : 0;
      if (trimLen > 0) {
        const next = value.slice(0, lineStart) + value.slice(lineStart + trimLen);
        set(next);
        requestAnimationFrame(() => {
          el.selectionStart = el.selectionEnd = Math.max(lineStart, start - trimLen);
        });
      }
    }
  };

  const copy = () => {
    navigator.clipboard?.writeText(value).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => {},
    );
  };

  return (
    <div
      data-lk="code-editor"
      className="code-editor surface overflow-hidden border"
      aria-invalid={invalid || undefined}
    >
      <div className="code-header flex items-center justify-between gap-2 border-b px-3 py-1.5">
        <span data-lk="code-language" className="badge tone-gray px-2 py-0.5 font-mono text-xs">
          {language || 'text'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-lk="code-wrap"
            aria-pressed={wrapped}
            aria-label={t('form.wrapLines')}
            title={t('form.wrapLines')}
            className="rich-btn"
            onClick={() => setWrapped((w) => !w)}
          >
            <Icon name="wrap" className="size-4" />
          </button>
          <button
            type="button"
            data-lk="code-copy"
            aria-label={copied ? t('table.copied') : t('table.copy')}
            title={copied ? t('table.copied') : t('table.copy')}
            className="rich-btn"
            onClick={copy}
          >
            <Icon name={copied ? 'check' : 'copy'} className="size-4" />
          </button>
          <span role="status" className="sr-only">
            {copied ? t('table.copied') : ''}
          </span>
        </div>
      </div>
      <div dir="ltr" className="code-body flex" style={{ minHeight: `${minHeight}px`, maxHeight: `${maxHeight}px` }}>
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="code-gutter muted overflow-hidden border-e px-2.5 py-2.5 text-end font-mono text-xs leading-6 select-none"
        >
          {Array.from({ length: lines }, (_, i) => (
            <div key={i + 1}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={areaRef}
          id={id}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          readOnly={readOnly}
          value={value}
          placeholder={placeholder}
          wrap={wrapped ? 'soft' : 'off'}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          className={
            'code-textarea bare min-w-0 flex-1 resize-y overflow-auto px-3 py-2.5 font-mono text-xs leading-6 ' +
            (wrapped ? 'whitespace-pre-wrap' : 'whitespace-pre')
          }
          style={{ minHeight: `${minHeight}px`, maxHeight: `${maxHeight}px` }}
          onScroll={syncScroll}
          onChange={(e) => set(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
    </div>
  );
}
