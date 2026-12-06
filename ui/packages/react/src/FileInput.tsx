import { useState } from 'react';
import { list, RequestError, upload } from '@larakit/core';
import { useLarakit } from './context';
import type { ControlProps } from './Field';
import { Button } from './ui';

const bytes = (n: number) => (n >= 1048576 ? `${+(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

/**
 * Larakit's file field. A chosen file goes at once to `uploads/{field}` under `api` (the screen's, or the action's for
 * an action's form), which checks its
 * size and kind and keeps it for this visitor; the form then sends only its path, as JSON, with the other fields.
 * So a form that fails on another field doesn't send the file again, and the record's own endpoint stays JSON.
 */
export function FileInput({ id, field: f, value, set, invalid, describedBy, required, disabled, api, record }: ControlProps) {
  const { t } = useLarakit();
  const s = f.file ?? { maxSize: 10240 };
  const many = Boolean(s.multiple);
  const chosen = list(value);
  const [busy, setBusy] = useState(0);
  const [problem, setProblem] = useState('');
  const [names, setNames] = useState<Record<string, string>>({});
  const room = many ? (s.maxFiles ? s.maxFiles - chosen.length : Infinity) : 1;
  // A kind such as "pdf" is an extension to the browser.
  const accept = s.accept?.map((k) => (k.includes('/') || k.startsWith('.') ? k : '.' + k)).join(',');
  const link = (p: string) => api && `${api}/files/${f.key}?${new URLSearchParams(record ? { path: p, record } : { path: p })}`;

  async function add(files: FileList | null) {
    if (!files?.length || !api) return;
    setProblem('');
    let now = many ? chosen : [];
    for (const file of [...files].slice(0, Math.max(0, room === Infinity ? files.length : room))) {
      if (file.size > s.maxSize * 1024) {
        setProblem(t('form.fileTooLarge', '{name} is larger than {max}.', { name: file.name, max: bytes(s.maxSize * 1024) }));
        continue;
      }
      setBusy((n) => n + 1);
      try {
        const done = await upload(`${api}/uploads/${f.key}`, file);
        setNames((old) => ({ ...old, [done.value]: done.name }));
        now = many ? [...now, done.value] : [done.value];
        set(many ? now : done.value);
      } catch (e) {
        setProblem(e instanceof RequestError && e.errors.file ? e.errors.file.join(' ') : e instanceof Error ? e.message : String(e));
      } finally {
        setBusy((n) => n - 1);
      }
    }
  }

  return (
    <div data-lk="files" className="space-y-2">
      {chosen.length > 0 && (
        <ul className="space-y-2">
          {chosen.map((p) => (
            <li key={p} data-lk="file" className="flex items-center gap-3">
              {s.image && link(p) && <img src={link(p)} alt="" className="size-12 rounded object-cover ring-1 ring-(--lk-border)" />}
              <a href={link(p)} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate text-sm underline">{names[p] ?? p.split('/').pop()}</a>
              {!disabled && <Button data-lk="remove-file" tone="danger" onClick={() => set(many ? chosen.filter((x) => x !== p) : '')}>{t('form.remove', 'Remove')}</Button>}
            </li>
          ))}
        </ul>
      )}
      {!disabled && room > 0 && (
        <label className="flex cursor-pointer flex-col items-center gap-1 rounded-(--lk-radius) px-4 py-5 text-center text-sm ring-1 ring-dashed ring-(--lk-border) hover:bg-black/2">
          <span className="font-medium underline-offset-2 hover:underline">{t(many ? 'form.chooseFiles' : 'form.chooseFile', many ? 'Choose files' : 'Choose a file')}</span>
          <span className="text-xs text-(--lk-muted)">{t('form.maxSizeLimit', 'Max {size}', { size: bytes(s.maxSize * 1024) })}</span>
          <input id={id} type="file" className="sr-only" accept={accept} multiple={many} aria-invalid={invalid} aria-describedby={describedBy}
            aria-required={(required && !chosen.length) || undefined} onChange={(e) => { void add(e.target.files); e.target.value = ''; }} />
        </label>
      )}
      {busy > 0 && <p role="status" className="text-xs text-(--lk-muted)">{t('form.uploading', 'Uploading…')}</p>}
      {problem && <p role="alert" data-lk="file-error" className="text-xs text-(--lk-danger)">{problem}</p>}
    </div>
  );
}
