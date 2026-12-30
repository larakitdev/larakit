import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { fail, type ButtonSize, type ButtonVariant, type Link, type ModalWidth } from './api';
import { TONES, xsrfToken } from './hooks';
import { t as translate, useT } from './i18n';
import { Icon } from './icons';
import { complain, say } from './notice';
import { RenderHook, Slot, useHasHook, type Parts } from './plugins';

const iconSize: Record<ButtonSize, string> = { xs: 'size-3.5', sm: 'size-3.5', md: 'size-4', lg: 'size-4' };

/** Submits a POST request to a panel or hook link target with the XSRF header; the session holds the tenant. */
export async function postLink(href: string) {
  const token = xsrfToken();
  try {
    const r = await fetch(href, {
      method: 'POST',
      headers: {
        Accept: 'text/html, application/json',
        ...(token ? { 'X-XSRF-TOKEN': token } : {}),
      },
    });
    const data = r.headers.get('content-type')?.includes('json') ? await r.json() : {};
    if (!r.ok) throw new Error(data.message || translate('form.requestFailed', { status: r.status }));
    if (r.redirected) location.href = r.url;
    else if (data.message) say(data.message);
    else location.reload();
  } catch (e) {
    complain(fail(e));
  }
}

/** Infer default visual attributes for action/panel buttons without changing explicit props. */
export function buttonAttrs({
  color,
  variant,
  size,
  danger,
}: {
  color?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  danger?: boolean;
}) {
  const effectiveColor = color || (danger ? 'danger' : undefined);
  const effectiveVariant = variant ?? (effectiveColor ? 'soft' : undefined);
  return {
    color: effectiveColor,
    variant: effectiveVariant,
    size: size ?? 'md',
  };
}

function DefaultButton({
  label,
  icon,
  color,
  variant,
  size = 'md',
  danger,
  iconOnly,
  disabled,
  type = 'button',
  className = '',
  title,
  ariaLabel,
  dataLk,
  onClick,
  children,
}: Parts['button']) {
  const attrs = buttonAttrs({ color, variant, size, danger });
  const bare = !!(iconOnly && icon);
  const tip = title ?? (bare && typeof label === 'string' ? label : undefined);
  const aLabel = ariaLabel ?? (bare && typeof label === 'string' ? label : undefined);
  return (
    <button
      type={type}
      disabled={disabled}
      data-lk={dataLk ?? 'button'}
      data-variant={attrs.variant}
      data-color={attrs.color}
      data-size={attrs.size}
      data-icon-only={bare || undefined}
      title={tip}
      aria-label={aLabel}
      className={'btn inline-flex items-center justify-center ' + className}
      onClick={onClick}
    >
      {icon && <Icon name={icon} className={iconSize[attrs.size] + ' shrink-0'} />}
      {!bare && (children ?? label)}
    </button>
  );
}

export function Btn(props: Parts['button']) {
  return <Slot part="button" own={DefaultButton} props={props} />;
}

/** Renders a panel Link or HookButtonItem as either a rich `.btn` or classic `.tool` anchor/post-button. */
export function LinkBtn({
  link,
  styled = false,
  className = '',
  dataLk,
  defaultSize = 'md',
  sameTab = false,
}: {
  link: Link;
  styled?: boolean;
  className?: string;
  dataLk?: string;
  defaultSize?: ButtonSize;
  /** Opens an https:// address in this tab too, not in a new one. */
  sameTab?: boolean;
}) {
  const out = !sameTab && !link.post && link.href.startsWith('https://') ? { target: '_blank', rel: 'noreferrer' } : {};
  if (!styled) {
    const cls = className || 'tool';
    const title = link.icon ? link.label : undefined;
    const content = link.icon ? (
      <>
        <Icon name={link.icon} />
        <span className="sr-only">{link.label}</span>
      </>
    ) : (
      link.label
    );
    return link.post ? (
      <button type="button" data-lk={dataLk} className={cls} title={title} onClick={() => void postLink(link.href)}>
        {content}
      </button>
    ) : (
      <a href={link.href} data-lk={dataLk} className={cls} title={title} {...out}>
        {content}
      </a>
    );
  }
  const attrs = buttonAttrs({ color: link.color, variant: link.variant, size: link.size ?? defaultSize });
  const bare = !!(link.iconOnly && link.icon);
  const toneClass = attrs.color && TONES.includes(attrs.color) ? ' tone-' + attrs.color : '';
  const cls = 'btn inline-flex items-center justify-center' + toneClass + (className ? ' ' + className : '');
  const tip = bare ? link.label : undefined;
  const aLabel = bare ? link.label : undefined;
  const content = (
    <>
      {link.icon && <Icon name={link.icon} className={iconSize[attrs.size] + ' shrink-0'} />}
      {!bare && (
        <>
          <span>{link.label}</span>
          {link.badge && <Badge label={link.badge} color={link.badgeColor ?? link.color} />}
        </>
      )}
    </>
  );
  return link.post ? (
    <button
      type="button"
      data-lk={dataLk}
      data-variant={attrs.variant}
      data-color={attrs.color}
      data-size={attrs.size}
      data-icon-only={bare || undefined}
      title={tip}
      aria-label={aLabel}
      className={cls}
      onClick={() => void postLink(link.href)}
    >
      {content}
    </button>
  ) : (
    <a
      href={link.href}
      data-lk={dataLk}
      data-variant={attrs.variant}
      data-color={attrs.color}
      data-size={attrs.size}
      data-icon-only={bare || undefined}
      title={tip}
      aria-label={aLabel}
      className={cls}
      {...out}
    >
      {content}
    </a>
  );
}

function DefaultBadge({ label, color, title, value, className = '', children }: Parts['badge']) {
  return (
    <span
      data-lk="badge"
      data-value={value}
      data-color={color || 'primary'}
      title={title}
      className={'badge inline-flex items-center px-2 py-0.5 text-xs whitespace-nowrap ' + (color ? 'tone-' + color + ' ' : '') + className}
    >
      {children ?? label}
    </span>
  );
}

export function Badge(props: Parts['badge']) {
  return <Slot part="badge" own={DefaultBadge} props={props} />;
}

function DefaultBreadcrumb({ items }: Parts['breadcrumb']) {
  const t = useT();
  if (!items.length) return null;
  return (
    <nav aria-label={t('form.breadcrumb')} data-lk="breadcrumb" className="muted flex flex-wrap items-center gap-1.5 text-sm">
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {i > 0 && <Icon name="right" className="size-3.5 rtl:rotate-180" />}
          {item.href !== undefined ? (
            <a
              href={item.href}
              className="hover:underline"
              onClick={
                item.onClick
                  ? (e) => {
                      e.preventDefault();
                      item.onClick!();
                    }
                  : undefined
              }
            >
              {item.label}
            </a>
          ) : (
            <span aria-current={item.current ? 'page' : undefined}>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Breadcrumb(props: Parts['breadcrumb']) {
  return <Slot part="breadcrumb" own={DefaultBreadcrumb} props={props} />;
}

function DefaultHeader({ title, description, breadcrumb, actions, children }: Parts['header']) {
  const hasBefore = useHasHook('page.header.actions.before');
  const hasAfter = useHasHook('page.header.actions.after');
  const showActions = !!actions || hasBefore || hasAfter;
  return (
    <div data-lk="toolbar">
      {breadcrumb && <div className="mb-2">{breadcrumb}</div>}
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto min-w-0">
          <h1 data-lk="title" className="text-2xl font-semibold tracking-[-0.025em] break-words">
            {title}
          </h1>
          {description && (
            <p data-lk="description" className="muted mt-1 text-sm">
              {description}
            </p>
          )}
        </div>
        {showActions && (
          <div data-lk="actions" className="flex flex-wrap items-center gap-2">
            <RenderHook name="page.header.actions.before" />
            {actions}
            <RenderHook name="page.header.actions.after" />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

// The space around a part is drawn here, not by Larakit's drawing of it: an application's component that wraps
// `Default` next to its own elements then lines up with them.
export function PageHeader(props: Parts['header']) {
  return <div className="mb-6"><Slot part="header" own={DefaultHeader} props={props} /></div>;
}

type ModalInternalProps = Parts['modal'] & {
  dialogRef?: React.RefObject<HTMLDialogElement | null>;
  stopCancelPropagation?: boolean;
};

const modalStack: symbol[] = [];

/** Maps modal width token + layout mode into a Tailwind max-width utility class. */
export function modalWidthClass(
  width: ModalWidth | undefined,
  layout: 'dialog' | 'drawer' | 'page' = 'dialog',
  fallback?: string,
): string {
  if (!width) return fallback ?? (layout === 'drawer' ? 'max-w-md' : 'max-w-lg');
  if (layout === 'page') {
    return { sm: 'max-w-3xl', md: 'max-w-5xl', lg: 'max-w-7xl', xl: 'max-w-[96rem]', '2xl': 'max-w-[110rem]', full: 'max-w-none' }[width];
  }
  return {
    sm: 'max-w-sm',
    md: layout === 'drawer' ? 'max-w-md' : 'max-w-lg',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
    '2xl': 'max-w-7xl',
    full: 'max-w-none',
  }[width];
}

function DefaultModal({
  layout,
  widthClass = 'max-w-lg',
  titleId,
  dataLk = 'modal',
  dataView,
  portal,
  className,
  onClose,
  onCancel,
  onKeyDown,
  dialogRef,
  children,
}: ModalInternalProps) {
  const localRef = useRef<HTMLDialogElement>(null);
  const ref = dialogRef ?? localRef;
  const stackIdRef = useRef<symbol | null>(null);
  if (!stackIdRef.current) stackIdRef.current = Symbol('modal');
  const stackId = stackIdRef.current;

  const removeFromStack = () => {
    const idx = modalStack.lastIndexOf(stackId);
    if (idx >= 0) modalStack.splice(idx, 1);
  };

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!modalStack.includes(stackId)) modalStack.push(stackId);
    // A browser without dialogs, such as a test's, opens it as an element.
    if (!d.open) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
    return () => {
      removeFromStack();
      if (d.open) { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }
    };
  }, []);

  const isTopModal = () => modalStack[modalStack.length - 1] === stackId;
  const isNativeDialog = typeof HTMLDialogElement !== 'undefined' && /\[native code\]/.test(String(HTMLDialogElement.prototype.showModal));

  const el = (
    <dialog
      ref={ref}
      data-lk={dataLk}
      data-view={dataView || undefined}
      data-layout={layout}
      aria-labelledby={titleId}
      className={
        className ??
        (layout === 'drawer' ? 'my-0 ms-auto me-0 h-dvh max-h-none overflow-y-auto ' : 'm-auto max-h-[calc(100dvh-2rem)] overflow-y-auto ') +
          widthClass +
          ' w-full surface p-6 backdrop:bg-black/50'
      }
      onClose={(e) => {
        e.stopPropagation();
        removeFromStack();
        onClose();
      }}
      onCancel={(e) => {
        e.stopPropagation();
        if (!isTopModal()) {
          e.preventDefault();
          return;
        }
        if (onCancel) {
          e.preventDefault();
          onCancel();
        }
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key === 'Escape') {
          e.stopPropagation();
          if (!e.defaultPrevented && !isNativeDialog && isTopModal()) {
            const d = ref.current;
            if (d) {
              const cancelled = !d.dispatchEvent(new Event('cancel', { cancelable: true }));
              if (!cancelled) d.close();
            }
          }
        }
      }}
    >
      {children}
    </dialog>
  );
  // Larakit's styles apply inside .larakit only, so a modal drawn elsewhere goes there, not to the bare body.
  if (!portal || typeof document === 'undefined') return el;
  return createPortal(el, document.querySelector('.larakit') ?? document.body);
}

export function Modal(props: ModalInternalProps) {
  return <Slot part="modal" own={DefaultModal as React.ComponentType<Parts['modal']>} props={props} />;
}

export type { ReactNode };
