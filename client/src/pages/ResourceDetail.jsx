import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { ErrorState, Notice, PageHeader, Spinner } from '../components/common/ui';
import { RESOURCE_CATEGORY_LABELS } from '../utils/labels';
import { formatDay } from '../utils/format';

export default function ResourceDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/resources/${id}`);
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const r = data.resource;

  return (
    <article className="max-w-3xl">
      <Link to="/app/learn" className="mb-4 inline-flex items-center gap-1 text-sm text-lavender-700 underline"><ArrowLeft size={14} aria-hidden /> Back to Learn</Link>
      <PageHeader eyebrow={RESOURCE_CATEGORY_LABELS[r.category]} title={r.title} />
      <p className="mt-2 text-sm text-ink-faint">Source: {r.sourceName} · Summary checked {formatDay(r.reviewDate)}</p>
      <p className="mt-4 text-lg text-ink-soft">{r.summary}</p>
      <div className="card mt-4 space-y-3 whitespace-pre-line leading-relaxed text-ink-soft">{r.content}</div>
      <a className="btn-primary mt-6" href={r.sourceUrl} target="_blank" rel="noopener noreferrer">
        Read the full source at {r.sourceName} <ExternalLink size={14} aria-hidden />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <div className="mt-6"><Notice>This overview is educational and is not medical advice. It was written by the project team from the linked source, and has not been clinically reviewed.</Notice></div>
    </article>
  );
}
