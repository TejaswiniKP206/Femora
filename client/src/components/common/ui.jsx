import { useEffect, useRef } from 'react';
import { AlertCircle, AlertTriangle, Info, Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-ink-soft">
      <Loader2 className="animate-spin" size={18} aria-hidden />
      <span>{label}</span>
    </div>
  );
}

export function Botanical({ className = '' }) {
  return <img src="/botanical.svg" alt="" className={className} aria-hidden="true" />;
}

export function PageHeader({ title, description, actions, eyebrow = 'The Femora journal', illustrated = false }) {
  return (
    <header className="editorial">
      {illustrated && <Botanical className="editorial-art" />}
      <div className={illustrated ? 'sm:pr-48' : ''}>
        <p className="eyebrow mb-3">{eyebrow}</p>
        <h1 className="font-display text-3xl leading-tight sm:text-4xl lg:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">{description}</p>}
        {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Avatar({ name }) {
  return <span className="avatar" aria-hidden="true">{name?.trim()?.[0]?.toUpperCase() || '·'}</span>;
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-surface-secondary px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 rounded-full bg-surface-lavender p-3 text-lavender-600">
          <Icon size={22} aria-hidden />
        </div>
      )}
      <h3 className="journal-title">{title}</h3>
      {children && <p className="mt-1 max-w-md text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-100 bg-surface-blush p-4 text-sm text-rose-700">
      <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div className="flex-1">
        <p>{message}</p>
        {onRetry && (
          <button onClick={onRetry} className="mt-2 font-medium underline">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function Notice({ tone = 'info', title, children }) {
  const tones = {
    info: 'border-lavender-200 bg-surface-lavender text-lavender-700',
    warn: 'border-rose-100 bg-surface-blush text-rose-700',
    calm: 'border-sage-100 bg-surface-sage text-sage-700',
  };
  const Icon = tone === 'warn' ? AlertTriangle : Info;
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${tones[tone]}`}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div>
        {title && <p className="font-medium">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
      </label>
      {children}
      {hint && !error && <p className="hint">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, busy, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onCancel();
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/40 p-4" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        className="dialog-surface w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="font-display text-xl">
          {title}
        </h2>
        <p id="confirm-desc" className="mt-2 text-sm text-ink-soft">
          {message}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button ref={ref} className="btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 className="animate-spin" size={16} aria-hidden />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Pagination({ page, limit, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
      <button className="btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="text-ink-soft">
        Page {page} of {pages}
      </span>
      <button className="btn-secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}

export function StatTile({ label, value, sub }) {
  return (
    <div className="card metric">
      <p className="text-sm font-medium text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-3xl text-ink">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-soft">{sub}</p>}
    </div>
  );
}

export const HEALTH_DISCLAIMER =
  'Femora is for information, education and self-management only. It cannot diagnose PCOS, recommend treatment or replace advice from a qualified healthcare professional.';
