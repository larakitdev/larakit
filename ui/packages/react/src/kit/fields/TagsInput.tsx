import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useT } from '../i18n';
import { Icon } from '../icons';

export type TagsInputProps = {
  id: string;
  value: string[];
  set: (v: string[]) => void;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  color?: string;
  separator?: string;
  suggestions?: string[];
  maxItems?: number;
};

/** Pill-based tag input with separator splitting, duplicate prevention, and suggestion autocomplete. */
export function TagsInput({
  id,
  value,
  set,
  invalid,
  describedBy,
  required,
  readOnly,
  placeholder,
  color = 'primary',
  separator = ',',
  suggestions = [],
  maxItems,
}: TagsInputProps) {
  const t = useT();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);

  const atCap = maxItems !== undefined && value.length >= maxItems;

  const filtered = suggestions.filter(
    (s) => !value.includes(s) && (!draft.trim() || s.toLocaleLowerCase().includes(draft.trim().toLocaleLowerCase())),
  );

  const commitTokens = (raw: string) => {
    if (readOnly) return;
    const parts = separator ? raw.split(separator) : [raw];
    const next = [...value];
    for (const part of parts) {
      const clean = part.trim();
      if (!clean || next.includes(clean)) continue;
      if (maxItems !== undefined && next.length >= maxItems) break;
      next.push(clean);
    }
    if (next.length !== value.length) set(next);
    setDraft('');
    setActiveIdx(-1);
  };

  const handleChange = (raw: string) => {
    if (readOnly) return;
    if (separator && raw.includes(separator)) {
      const idx = raw.lastIndexOf(separator);
      const head = raw.slice(0, idx);
      const tail = raw.slice(idx + separator.length);
      const parts = head.split(separator);
      const next = [...value];
      for (const part of parts) {
        const clean = part.trim();
        if (!clean || next.includes(clean)) continue;
        if (maxItems !== undefined && next.length >= maxItems) break;
        next.push(clean);
      }
      if (next.length !== value.length) set(next);
      setDraft(tail);
      setActiveIdx(-1);
      return;
    }
    setDraft(raw);
    setActiveIdx(-1);
    setOpen(true);
  };

  const removeTag = (tag: string) => {
    if (readOnly) return;
    set(value.filter((x) => x !== tag));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    if (e.key === 'ArrowDown' && filtered.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActiveIdx((i) => (i + 1) % filtered.length);
      return;
    }
    if (e.key === 'ArrowUp' && filtered.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActiveIdx((i) => (i <= 0 ? filtered.length - 1 : i - 1));
      return;
    }
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      setActiveIdx(-1);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (open && activeIdx >= 0 && filtered[activeIdx]) {
        commitTokens(filtered[activeIdx]);
      } else if (draft.trim()) {
        commitTokens(draft);
      }
      return;
    }
    if (e.key === 'Tab' && draft.trim()) {
      e.preventDefault();
      commitTokens(draft);
      return;
    }
    if (e.key === 'Backspace' && draft === '' && value.length > 0) {
      e.preventDefault();
      set(value.slice(0, -1));
    }
  };

  return (
    <div data-lk="tags" className="relative">
      <div
        className="input frame flex min-h-10 flex-wrap items-center gap-1.5 px-2.5 py-1.5"
        aria-invalid={invalid || undefined}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag) => (
          <span key={tag} data-lk="tag" className={`badge tone-${color} inline-flex items-center gap-1 px-2 py-0.5 text-xs`}>
            <span>{tag}</span>
            {!readOnly && (
              <button
                type="button"
                className="chip-remove inline-flex items-center"
                aria-label={t('form.removeItem', { label: tag })}
                onClick={(e) => {
                  e.stopPropagation();
                  removeTag(tag);
                }}
              >
                <Icon name="x" className="size-3" />
              </button>
            )}
          </span>
        ))}
        {!atCap && !readOnly && (
          <input
            ref={inputRef}
            id={id}
            type="text"
            className="bare min-w-[7rem] flex-1 py-0.5 text-sm"
            value={draft}
            placeholder={value.length === 0 ? (placeholder ?? t('form.tagsPlaceholder')) : undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            aria-required={(required && value.length === 0) || undefined}
            aria-autocomplete={suggestions.length ? 'list' : undefined}
            aria-controls={suggestions.length && open ? listId : undefined}
            aria-activedescendant={open && activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              if (draft.trim()) commitTokens(draft);
              setOpen(false);
            }}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        )}
        {(atCap || readOnly) && (
          <input
            id={id}
            type="text"
            readOnly
            className="sr-only"
            value={value.join(', ')}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />
        )}
      </div>
      {open && !readOnly && !atCap && filtered.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          data-lk="tags-suggestions"
          className="surface menu absolute inset-x-0 z-20 mt-1 max-h-48 overflow-y-auto border p-1 shadow-md"
        >
          {filtered.map((s, idx) => (
            <li
              key={s}
              id={`${listId}-${idx}`}
              role="option"
              aria-selected={idx === activeIdx}
              data-active={idx === activeIdx || undefined}
              className="option px-2.5 py-1.5 text-sm"
              onMouseDown={(e) => {
                e.preventDefault();
                commitTokens(s);
              }}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
