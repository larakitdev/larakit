import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';
import { useT } from './i18n';

const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'a', 'hr', 'div', 'span']);
const SAFE_HREF = /^(https?:|mailto:|\/|#)/i;

const DEFAULT_TOOLBAR = ['bold', 'italic', 'underline', 'strike', 'h2', 'h3', 'bulletList', 'orderedList', 'quote', 'code', 'link', 'undo', 'redo', 'clear'];

/** Sanitizes rich HTML strictly to safe prose tags and safe URLs. */
export function sanitizeHtml(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]+>/g, '');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const clean = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent ?? '');
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as Element, tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed' || tag === 'svg' || tag === 'form') return null;
    const frag = document.createDocumentFragment();
    for (const child of [...el.childNodes]) {
      const next = clean(child);
      if (next) frag.appendChild(next);
    }
    if (!ALLOWED_TAGS.has(tag)) return frag;
    const out = document.createElement(tag);
    if (tag === 'a') {
      const href = (el.getAttribute('href') ?? '').trim();
      if (SAFE_HREF.test(href)) {
        out.setAttribute('href', href);
        if (/^https?:/i.test(href)) {
          out.setAttribute('target', '_blank');
          out.setAttribute('rel', 'noopener noreferrer');
        }
      }
    }
    out.appendChild(frag);
    return out;
  };
  const wrap = document.createElement('div');
  for (const child of [...doc.body.childNodes]) {
    const next = clean(child);
    if (next) wrap.appendChild(next);
  }
  return wrap.innerHTML;
}

type ToolDef = { id: string; labelKey: string; icon: string; run: () => void };

/** Built-in accessible rich text editor with sanitization and configurable toolbar. */
export function RichEditor({ id, value, set, invalid, describedBy, labelledBy, required, readOnly, placeholder, toolbar, minHeight, maxHeight }: {
  id: string;
  value: string;
  set: (v: string) => void;
  invalid: boolean;
  describedBy?: string;
  labelledBy?: string;
  required?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  toolbar?: string[];
  minHeight?: number;
  maxHeight?: number;
}) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const initialized = useRef(false);
  const last = useRef(value);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const safe = sanitizeHtml(value);
    if (!initialized.current || value !== last.current) {
      initialized.current = true;
      if (el.innerHTML !== safe) el.innerHTML = safe;
      last.current = safe;
    }
  }, [value]);

  useEffect(() => {
    if (linkOpen) linkInput.current?.focus();
  }, [linkOpen]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    const textOnly = (el.textContent ?? '').trim();
    const raw = textOnly || /<(img|hr|br|li|pre|blockquote)/i.test(el.innerHTML) ? el.innerHTML : '';
    const next = raw ? sanitizeHtml(raw) : '';
    if (next !== last.current) {
      last.current = next;
      set(next);
    }
  };

  const exec = (cmd: string, arg?: string) => {
    if (readOnly) return;
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };

  const toggleBlock = (tag: string) => {
    if (readOnly) return;
    ref.current?.focus();
    const current = document.queryCommandValue('formatBlock').toLowerCase();
    document.execCommand('formatBlock', false, current === tag ? '<p>' : `<${tag}>`);
    emit();
  };

  const openLinkPopover = () => {
    if (readOnly) return;
    if (linkOpen) {
      setLinkOpen(false);
      savedRange.current = null;
      return;
    }
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && ref.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0).cloneRange();
    } else {
      savedRange.current = null;
    }
    let initial = 'https://';
    if (sel?.anchorNode) {
      const anchor = (sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode.parentElement)?.closest('a');
      if (anchor && ref.current?.contains(anchor)) initial = anchor.getAttribute('href') ?? 'https://';
    }
    setLinkUrl(initial);
    setLinkOpen(true);
  };

  const closeLinkPopover = () => {
    setLinkOpen(false);
    savedRange.current = null;
    ref.current?.focus();
  };

  const applyLink = () => {
    if (readOnly) return;
    ref.current?.focus();
    const sel = window.getSelection();
    if (sel && savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
    const trimmed = linkUrl.trim();
    if (!trimmed) document.execCommand('unlink', false);
    else if (SAFE_HREF.test(trimmed)) document.execCommand('createLink', false, trimmed);
    emit();
    setLinkOpen(false);
    savedRange.current = null;
  };

  const tools: Record<string, ToolDef> = {
    bold: { id: 'bold', labelKey: 'rich.bold', icon: 'bold', run: () => exec('bold') },
    italic: { id: 'italic', labelKey: 'rich.italic', icon: 'italic', run: () => exec('italic') },
    underline: { id: 'underline', labelKey: 'rich.underline', icon: 'underline', run: () => exec('underline') },
    strike: { id: 'strike', labelKey: 'rich.strike', icon: 'strike', run: () => exec('strikeThrough') },
    h2: { id: 'h2', labelKey: 'rich.h2', icon: 'h2', run: () => toggleBlock('h2') },
    h3: { id: 'h3', labelKey: 'rich.h3', icon: 'h3', run: () => toggleBlock('h3') },
    bulletList: { id: 'bulletList', labelKey: 'rich.bulletList', icon: 'list', run: () => exec('insertUnorderedList') },
    orderedList: { id: 'orderedList', labelKey: 'rich.orderedList', icon: 'list-ordered', run: () => exec('insertOrderedList') },
    quote: { id: 'quote', labelKey: 'rich.quote', icon: 'quote', run: () => toggleBlock('blockquote') },
    code: { id: 'code', labelKey: 'rich.code', icon: 'code', run: () => toggleBlock('pre') },
    link: { id: 'link', labelKey: 'rich.link', icon: 'link', run: openLinkPopover },
    undo: { id: 'undo', labelKey: 'rich.undo', icon: 'undo', run: () => exec('undo') },
    redo: { id: 'redo', labelKey: 'rich.redo', icon: 'redo', run: () => exec('redo') },
    clear: { id: 'clear', labelKey: 'rich.clear', icon: 'remove-formatting', run: () => exec('removeFormat') },
  };

  const activeTools = (toolbar?.length ? toolbar : DEFAULT_TOOLBAR).map((name) => tools[name]).filter(Boolean);
  const rawToolbarLabel = t('rich.toolbar');
  const toolbarLabel = rawToolbarLabel === 'rich.toolbar' ? 'Formatting toolbar' : rawToolbarLabel;

  return (
    <div data-lk="rich-editor" className="rich-editor input !p-0" aria-invalid={invalid || undefined}>
      {!readOnly && (
        <div role="toolbar" aria-label={toolbarLabel} className="rich-toolbar relative border-b px-2 py-1.5">
          <div className="flex flex-wrap items-center gap-0.5">
            {activeTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                data-lk={'rich-' + tool.id}
                title={t(tool.labelKey)}
                aria-label={t(tool.labelKey)}
                aria-expanded={tool.id === 'link' ? linkOpen : undefined}
                className="rich-btn"
                onMouseDown={(e) => {
                  if (tool.id !== 'link') e.preventDefault();
                }}
                onClick={tool.run}
              >
                <Icon name={tool.icon} className="size-4" />
              </button>
            ))}
          </div>
          {linkOpen && (
            <div data-lk="rich-link-popover" className="rich-link-popover surface mt-1.5 flex flex-wrap items-center gap-1.5 border p-2 shadow-sm">
              <input
                ref={linkInput}
                type="url"
                data-lk="rich-link-input"
                aria-label={t('rich.linkPrompt')}
                placeholder="https://"
                className="input min-w-44 flex-1 px-2.5 py-1 text-sm"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    e.stopPropagation();
                    applyLink();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    closeLinkPopover();
                  }
                }}
              />
              <button type="button" data-lk="rich-link-apply" className="btn primary" data-size="sm" onClick={applyLink}>
                {t('form.add')}
              </button>
              <button type="button" data-lk="rich-link-cancel" className="btn" data-size="sm" onClick={closeLinkPopover}>
                {t('form.cancel')}
              </button>
            </div>
          )}
        </div>
      )}
      <div
        ref={ref}
        id={id}
        role="textbox"
        aria-multiline="true"
        aria-invalid={invalid || undefined}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        data-placeholder={placeholder}
        style={{
          minHeight: minHeight !== undefined ? `${minHeight}px` : undefined,
          maxHeight: maxHeight !== undefined ? `${maxHeight}px` : undefined,
        }}
        className={
          'rich-body rich-content overflow-y-auto px-3.5 py-2.5 text-sm focus:outline-none ' +
          (minHeight === undefined ? 'min-h-36 ' : '') +
          (maxHeight === undefined ? 'max-h-96' : '')
        }
        onBlur={emit}
        onInput={emit}
        onPaste={(e) => {
          e.preventDefault();
          const html = e.clipboardData.getData('text/html');
          if (html) {
            document.execCommand('insertHTML', false, sanitizeHtml(html));
          } else {
            document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
          }
          emit();
        }}
      />
    </div>
  );
}

/** Read-only view of rich editor HTML. */
export function RichView({ html }: { html: string }) {
  return <div data-lk="rich-view" className="rich-content text-sm" dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
}
