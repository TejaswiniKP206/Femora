import { Botanical } from './ui';
import { ExternalLink, Bookmark, BookmarkCheck } from 'lucide-react';
import { RESOURCE_CATEGORY_LABELS } from '../../utils/labels';
import { formatDay } from '../../utils/format';

export default function ResourceCard({ resource, onOpen, onToggleBookmark, linkAs, featured }) {
  const Title = linkAs || 'h3';
  return (
    <article className={`card relative isolate flex flex-col overflow-hidden ${featured ? '!bg-surface-peach md:col-span-2 xl:col-span-3 sm:pr-52' : ''}`}>
      {featured && <><Botanical className="editorial-art" /><p className="eyebrow mb-2">Featured reading</p></>}
      <span className="chip self-start">{RESOURCE_CATEGORY_LABELS[resource.category]}</span>
      <Title className="mt-2 font-display text-xl">{resource.title}</Title>
      <p className="mt-1 flex-1 text-sm text-ink-soft">{resource.summary}</p>
      <p className="mt-3 text-xs text-ink-faint">
        Source: {resource.sourceName} · Reviewed {formatDay(resource.reviewDate)}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {onOpen && (
          <button className="btn-secondary !py-1.5" onClick={() => onOpen(resource)}>Read overview</button>
        )}
        <a className="btn-ghost !py-1.5" href={resource.sourceUrl} target="_blank" rel="noopener noreferrer">
          Open source <ExternalLink size={14} aria-hidden />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        {onToggleBookmark && (
          <button
            className="btn-ghost ml-auto !py-1.5"
            onClick={() => onToggleBookmark(resource)}
            aria-pressed={resource.bookmarked}
            aria-label={resource.bookmarked ? `Remove bookmark: ${resource.title}` : `Bookmark: ${resource.title}`}
          >
            {resource.bookmarked ? <BookmarkCheck size={18} className="text-lavender-600" /> : <Bookmark size={18} />}
          </button>
        )}
      </div>
    </article>
  );
}
