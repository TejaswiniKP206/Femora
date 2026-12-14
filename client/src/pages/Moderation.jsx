import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/common/ui';
import { REPORT_REASONS } from '../utils/labels';
import { timeAgo } from '../utils/format';

export default function Moderation() {
  const toast = useToast();
  const [status, setStatus] = useState('open');
  const { data, loading, error, reload } = useFetch('/community/reports', { status });
  const reasonLabel = Object.fromEntries(REPORT_REASONS);

  const act = async (id, action) => {
    try {
      await api.patch(`/community/reports/${id}`, { action });
      toast.success(action === 'remove' ? 'Content removed.' : 'Report dismissed.');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader eyebrow="Caring for the Femora circle" title="Moderation" description="Review reports. Remove content that breaks the community guidelines; dismiss reports that don’t." />
      <div className="segmented mb-4 w-fit" role="tablist" aria-label="Report status">
        {['open', 'resolved', 'dismissed'].map((s) => (
          <button key={s} role="tab" aria-selected={status === s} onClick={() => setStatus(s)} className="segmented-item capitalize">{s}</button>
        ))}
      </div>
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && !data.reports.length && <EmptyState icon={ShieldCheck} title={`No ${status} reports`} />}
      <ul className="space-y-3">
        {data?.reports.map((r) => (
          <li key={r.id} className="card">
            <p className="text-xs text-ink-faint">{r.contentType} · reported {timeAgo(r.createdAt)} · <span className="chip">{reasonLabel[r.reason] || r.reason}</span></p>
            {r.content ? (
              <blockquote className="mt-2 border-l-2 border-lavender-200 pl-3 text-sm">
                <strong>{r.content.displayName}:</strong> <span className="whitespace-pre-line break-words">{r.content.text}</span>
                {r.content.moderationStatus === 'removed' && <span className="chip ml-2">removed</span>}
              </blockquote>
            ) : <p className="mt-2 text-sm text-ink-soft">The content no longer exists.</p>}
            {r.details && <p className="mt-2 text-sm text-ink-soft">Reporter note: {r.details}</p>}
            {r.status === 'open' && (
              <div className="mt-3 flex gap-2">
                <button className="btn-danger !py-1.5" onClick={() => act(r.id, 'remove')}>Remove content</button>
                <button className="btn-secondary !py-1.5" onClick={() => act(r.id, 'dismiss')}>Dismiss report</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
