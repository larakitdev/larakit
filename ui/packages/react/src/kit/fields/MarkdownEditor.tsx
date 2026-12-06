import { useId, useRef, useState } from 'react';
import { useT } from '../i18n';
import { Icon } from '../icons';

const DEFAULT_TOOLBAR = ['bold', 'italic', 'strike', 'h2', 'h3', 'bulletList', 'orderedList', 'quote', 'code', 'link'];
const SAFE_URL = /^(https?:\/\/|\/)/i;
const UNSAFE_URL_CHARS = /[\s"'<>`]|&quot;|&#39;|&lt;|&gt;/i;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInline(escaped: string, slots: string[]): string {
  // Preserve inline code spans before formatting bold/italic/links.
  let out = escaped.replace(/`([^`\n]+)`/g, (_, code: string) => {
    const idx = slots.push(`<code>${code}</code>`) - 1;
    return `\u0000SLOT${idx}\u0000`;
  });

  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (full, label: string, url: string) => {
    const trimmed = url.trim();
    if (!SAFE_URL.test(trimmed) || UNSAFE_URL_CHARS.test(trimmed)) return label;
    const isExternal = /^https?:/i.test(trimmed);
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${trimmed}"${attrs}>${label}</a>`;
  });

  out = out
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  return out.replace(/\u0000SLOT(\d+)\u0000/g, (_, i: string) => slots[Number(i)] ?? '');
}

/** Converts Markdown to safe HTML by escaping all HTML entities first and allowlisting safe link URLs. */
export function markdownToHtml(md: string): string {
  if (!md || !md.trim()) return '';
  const escaped = escapeHtml(md.replace(/\r\n?/g, '\n'));
  const slots: string[] = [];

  // Extract fenced code blocks before block-level parsing.
  const withFences = escaped.replace(/```[^\n]*\n([\s\S]*?)```/g, (_, body: string) => {
    const idx = slots.push(`<pre><code>${body.replace(/\n$/, '')}</code></pre>`) - 1;
    return `\n\u0000BLOCK${idx}\u0000\n`;
  });

  const lines = withFences.split('\n');
  const html: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let quoteLines: string[] = [];

  const flushList = () => {
    if (listType) {
      html.push(`</${listType}>`);
      listType = null;
    }
  };

  const flushQuote = () => {
    if (quoteLines.length) {
      html.push(`<blockquote><p>${quoteLines.map((l) => formatInline(l, slots)).join('<br />')}</p></blockquote>`);
      quoteLines = [];
    }
  };

  for (const line of lines) {
    const blockMatch = line.match(/^\u0000BLOCK(\d+)\u0000$/);
    if (blockMatch) {
      flushList();
      flushQuote();
      html.push(slots[Number(blockMatch[1])] ?? '');
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      flushQuote();
      continue;
    }

    if (/^###\s+/.test(trimmed)) {
      flushList();
      flushQuote();
      html.push(`<h3>${formatInline(trimmed.replace(/^###\s+/, ''), slots)}</h3>`);
      continue;
    }
    if (/^##\s+/.test(trimmed)) {
      flushList();
      flushQuote();
      html.push(`<h2>${formatInline(trimmed.replace(/^##\s+/, ''), slots)}</h2>`);
      continue;
    }
    if (/^#\s+/.test(trimmed)) {
      flushList();
      flushQuote();
      html.push(`<h2>${formatInline(trimmed.replace(/^#\s+/, ''), slots)}</h2>`);
      continue;
    }

    if (/^&gt;\s?/.test(trimmed)) {
      flushList();
      quoteLines.push(trimmed.replace(/^&gt;\s?/, ''));
      continue;
    }
    flushQuote();

    if (/^[-*+]\s+/.test(trimmed)) {
      if (listType !== 'ul') {
        flushList();
        listType = 'ul';
        html.push('<ul>');
      }
      html.push(`<li>${formatInline(trimmed.replace(/^[-*+]\s+/, ''), slots)}</li>`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      if (listType !== 'ol') {
        flushList();
        listType = 'ol';
        html.push('<ol>');
      }
      html.push(`<li>${formatInline(trimmed.replace(/^\d+\.\s+/, ''), slots)}</li>`);
      continue;
    }

    flushList();
    html.push(`<p>${formatInline(trimmed, slots)}</p>`);
  }

  flushList();
  flushQuote();
  return html.join('\n');
}

export type MarkdownEditorProps = {
  id: string;
  value: string;
  set: (v: string) => void;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  toolbar?: string[];
  minHeight?: number;
  maxHeight?: number;
};

type ToolDef = { id: string; labelKey: string; icon: string; run: () => void };

/** Markdown editor with formatting toolbar, Write/Preview tabs, and XSS-safe HTML preview. */
export function MarkdownEditor({
  id,
  value,
  set,
  invalid,
  describedBy,
  required,
  readOnly,
  placeholder,
  toolbar = DEFAULT_TOOLBAR,
  minHeight = 180,
  maxHeight = 480,
}: MarkdownEditorProps) {
  const t = useT();
  const tabId = useId();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const savedSel = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const wrapSelection = (before: string, after: string, fallbackText = '') => {
    if (readOnly) return;
    const el = areaRef.current;
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const selected = value.slice(start, end) || fallbackText;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    set(next);
    setTab('write');
    requestAnimationFrame(() => {
      if (!areaRef.current) return;
      areaRef.current.focus();
      const posStart = start + before.length;
      areaRef.current.setSelectionRange(posStart, posStart + selected.length);
    });
  };

  const prefixLine = (prefix: string) => {
    if (readOnly) return;
    const el = areaRef.current;
    const start = el ? el.selectionStart : value.length;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    set(next);
    setTab('write');
    requestAnimationFrame(() => {
      if (!areaRef.current) return;
      areaRef.current.focus();
      const cursor = start + prefix.length;
      areaRef.current.setSelectionRange(cursor, cursor);
    });
  };

  const openLinkPopover = () => {
    if (readOnly) return;
    if (linkOpen) {
      setLinkOpen(false);
      return;
    }
    const el = areaRef.current;
    savedSel.current = {
      start: el ? el.selectionStart : value.length,
      end: el ? el.selectionEnd : value.length,
    };
    setLinkUrl('https://');
    setLinkOpen(true);
    requestAnimationFrame(() => linkInputRef.current?.focus());
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed || !SAFE_URL.test(trimmed)) {
      setLinkOpen(false);
      return;
    }
    const { start, end } = savedSel.current;
    const label = value.slice(start, end) || 'link';
    const inserted = `[${label}](${trimmed})`;
    set(value.slice(0, start) + inserted + value.slice(end));
    setLinkOpen(false);
    setTab('write');
    requestAnimationFrame(() => {
      areaRef.current?.focus();
    });
  };

  const tools: Record<string, ToolDef> = {
    bold: { id: 'bold', labelKey: 'rich.bold', icon: 'bold', run: () => wrapSelection('**', '**', 'bold') },
    italic: { id: 'italic', labelKey: 'rich.italic', icon: 'italic', run: () => wrapSelection('*', '*', 'italic') },
    strike: { id: 'strike', labelKey: 'rich.strike', icon: 'strike', run: () => wrapSelection('~~', '~~', 'text') },
    h2: { id: 'h2', labelKey: 'rich.h2', icon: 'h2', run: () => prefixLine('## ') },
    h3: { id: 'h3', labelKey: 'rich.h3', icon: 'h3', run: () => prefixLine('### ') },
    bulletList: { id: 'bulletList', labelKey: 'rich.bulletList', icon: 'list', run: () => prefixLine('- ') },
    orderedList: { id: 'orderedList', labelKey: 'rich.orderedList', icon: 'list-ordered', run: () => prefixLine('1. ') },
    quote: { id: 'quote', labelKey: 'rich.quote', icon: 'quote', run: () => prefixLine('> ') },
    code: { id: 'code', labelKey: 'rich.code', icon: 'code', run: () => wrapSelection('`', '`', 'code') },
    link: { id: 'link', labelKey: 'rich.link', icon: 'link', run: openLinkPopover },
  };

  const activeTools = toolbar.map((name) => tools[name]).filter(Boolean);
  const previewHtml = tab === 'preview' ? markdownToHtml(value) : '';

  return (
    <div data-lk="markdown-editor" className="surface overflow-hidden border" aria-invalid={invalid || undefined}>
      <div className="rich-toolbar flex flex-wrap items-center justify-between gap-2 border-b px-2 py-1.5">
        <div role="tablist" className="flex items-center gap-1">
          <button
            type="button"
            role="tab"
            id={tabId + '-write'}
            aria-selected={tab === 'write'}
            className="btn px-2 py-1 text-xs"
            data-variant={tab === 'write' ? 'soft' : 'ghost'}
            data-color={tab === 'write' ? 'primary' : undefined}
            data-size="xs"
            onClick={() => setTab('write')}
          >
            {t('form.markdownWrite')}
          </button>
          <button
            type="button"
            role="tab"
            id={tabId + '-preview'}
            aria-selected={tab === 'preview'}
            className="btn px-2 py-1 text-xs"
            data-variant={tab === 'preview' ? 'soft' : 'ghost'}
            data-color={tab === 'preview' ? 'primary' : undefined}
            data-size="xs"
            onClick={() => {
              setLinkOpen(false);
              setTab('preview');
            }}
          >
            {t('form.markdownPreview')}
          </button>
        </div>

        {tab === 'write' && !readOnly && (
          <div role="toolbar" aria-label={t('rich.toolbar')} className="flex flex-wrap items-center gap-0.5">
            {activeTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className="rich-btn"
                title={t(tool.labelKey)}
                aria-label={t(tool.labelKey)}
                aria-expanded={tool.id === 'link' ? linkOpen : undefined}
                onMouseDown={(e) => e.preventDefault()}
                onClick={tool.run}
              >
                <Icon name={tool.icon} className="size-4" />
              </button>
            ))}
          </div>
        )}
      </div>

      {linkOpen && (
        <div className="rich-link-popover flex items-center gap-2 border-b px-3 py-2">
          <input
            ref={linkInputRef}
            type="url"
            className="input flex-1 text-sm"
            value={linkUrl}
            aria-label={t('rich.linkPrompt')}
            placeholder="https://"
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setLinkOpen(false);
              }
            }}
          />
          <button type="button" className="btn" data-size="sm" data-variant="solid" data-color="primary" onClick={applyLink}>
            {t('form.add')}
          </button>
          <button type="button" className="btn" data-size="sm" onClick={() => setLinkOpen(false)}>
            {t('form.cancel')}
          </button>
        </div>
      )}

      {tab === 'write' ? (
        <textarea
          ref={areaRef}
          id={id}
          readOnly={readOnly}
          value={value}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          className="bare block w-full resize-y px-3 py-2.5 font-mono text-sm leading-6"
          style={{ minHeight: `${minHeight}px`, maxHeight: `${maxHeight}px` }}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <div
          id={id}
          role="tabpanel"
          aria-labelledby={tabId + '-preview'}
          data-lk="markdown-preview"
          className="rich-content overflow-y-auto px-3 py-2.5 text-sm"
          style={{ minHeight: `${minHeight}px`, maxHeight: `${maxHeight}px` }}
        >
          {previewHtml ? (
            <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
          ) : (
            <p className="muted text-sm">{t('form.markdownEmpty')}</p>
          )}
        </div>
      )}
    </div>
  );
}
