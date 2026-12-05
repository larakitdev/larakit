import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';

const tones: Record<string, string> = {
  primary: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-300',
  info: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300',
  success: 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-500/10 dark:text-green-300',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300',
  danger: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-300',
  gray: 'bg-gray-50 text-gray-600 ring-gray-500/20 dark:bg-gray-500/10 dark:text-gray-300',
};

export function Badge({ color, children }: { color?: string; children: ReactNode }) {
  return (
    <span data-lk="badge" className={'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ' + (tones[color ?? 'gray'] ?? tones.gray)}>
      {children}
    </span>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'plain' | 'danger' };

export function Button({ tone = 'plain', className = '', ...props }: ButtonProps) {
  const look = {
    primary: 'bg-(--lk-primary) text-(--lk-on-primary) hover:opacity-90',
    danger: 'bg-(--lk-danger) text-white hover:opacity-90',
    plain: 'bg-(--lk-surface) text-(--lk-text) ring-1 ring-inset ring-(--lk-border) hover:bg-black/5 dark:hover:bg-white/5',
  }[tone];
  return <button type="button" className={`inline-flex items-center justify-center gap-1.5 rounded-(--lk-radius) px-3 py-1.5 text-sm font-medium disabled:opacity-50 ${look} ${className}`} {...props} />;
}

const widths = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl', '2xl': 'max-w-2xl', full: 'max-w-6xl' };

/** A dialog over the page. Escape and a click outside close it. */
export function Dialog({ title, width = 'xl', onClose, children, footer }: { title: ReactNode; width?: keyof typeof widths; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div data-lk="modal" className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-10" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} className={`w-full ${widths[width]} rounded-xl bg-(--lk-surface) shadow-xl ring-1 ring-(--lk-border)`}>
        <div className="flex items-center justify-between border-b border-(--lk-border) px-5 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <button type="button" aria-label="Close" className="rounded p-1 text-(--lk-muted) hover:bg-black/5" onClick={onClose}>✕</button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-(--lk-border) px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}
