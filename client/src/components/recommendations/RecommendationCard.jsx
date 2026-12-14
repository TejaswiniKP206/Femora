import { Bookmark, BookmarkCheck, ExternalLink, EyeOff } from 'lucide-react';
import { REC_CATEGORY_LABELS } from '../../utils/labels';
import { formatDay } from '../../utils/format';

export default function RecommendationCard({ rec, onSave, onDismiss }) {
  return (
    <article className="card odd:!bg-surface even:!bg-surface-sage">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="chip">{REC_CATEGORY_LABELS[rec.category] || rec.category}</span>
          <h3 className="mt-2 font-display text-xl">{rec.title}</h3>
        </div>
        <div className="flex shrink-0 gap-1">
          {onSave && (
            <button className="btn-ghost !p-2" onClick={() => onSave(rec)} aria-pressed={rec.saved} aria-label={rec.saved ? `Unsave: ${rec.title}` : `Save: ${rec.title}`}>
              {rec.saved ? <BookmarkCheck size={18} className="text-lavender-600" /> : <Bookmark size={18} />}
            </button>
          )}
          {onDismiss && (
            <button className="btn-ghost !p-2" onClick={() => onDismiss(rec)} aria-label={`Dismiss: ${rec.title}`}>
              <EyeOff size={18} />
            </button>
          )}
        </div>
      </div>
      <p className="mt-1 text-sm text-ink-soft">{rec.description}</p>
      <p className="mt-3 rounded-lg bg-surface-lavender px-3 py-2 text-xs text-lavender-700">
        <strong>Why you’re seeing this:</strong> {rec.reason}
      </p>
      <p className="mt-3 text-xs text-ink-faint">
        Source:{' '}
        <a className="underline" href={rec.source.url} target="_blank" rel="noopener noreferrer">
          {rec.source.organization} — {rec.source.title} <ExternalLink size={11} className="inline" aria-hidden />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>{' '}
        · Checked {formatDay(String(rec.reviewDate).slice(0, 10))}
      </p>
      <p className="mt-1 text-xs italic text-ink-faint">{rec.disclaimer}</p>
    </article>
  );
}
