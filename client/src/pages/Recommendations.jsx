import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { EmptyState, ErrorState, Notice, PageHeader, Spinner } from '../components/common/ui';
import RecommendationCard from '../components/recommendations/RecommendationCard';
import { REC_CATEGORY_LABELS } from '../utils/labels';

export default function Recommendations() {
  const toast = useToast();
  const guard = useDemoGuard();
  const [tab, setTab] = useState('all');
  const [cat, setCat] = useState('');
  const all = useFetch('/recommendations');
  const mine = useFetch('/recommendations/mine');

  const act = async (rec, action) => {
    const { blocked } = await guard(async () => {});
    if (blocked) return;
    try {
      if (action === 'save' && rec.saved) await api.delete(`/recommendations/${rec.id}/state`);
      else await api.post(`/recommendations/${rec.id}/${action}`);
      toast.success(action === 'dismiss' ? 'Hidden. You won’t see this suggestion again.' : rec.saved ? 'Removed from saved.' : 'Saved.');
      all.reload();
      mine.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const src = tab === 'all' ? all : mine;
  const items = (src.data?.recommendations ?? []).filter((r) => !cat || r.category === cat);

  return (
    <>
      <PageHeader
        illustrated eyebrow="Little ways to care for yourself"
        title="Recommendations"
        description="General wellness ideas matched to the preferences you chose, each with the reason it appears."
        actions={<Link to="/app/lifestyle" className="btn-secondary">Update preferences</Link>}
      />
      <div className="mb-4"><Notice>{all.data?.note || 'General educational wellness guidance — not medical advice, a treatment plan, or clinically personalised.'}</Notice></div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Suggestion lists" className="segmented">
          {[['all', 'For you'], ['saved', `Saved${mine.data ? ` (${mine.data.recommendations.length})` : ''}`]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className="segmented-item">{l}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">Category
          <select className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All</option>
            {Object.entries(REC_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>

      {src.loading && !src.data && <Spinner />}
      {src.error && <ErrorState message={src.error} onRetry={src.reload} />}
      {src.data && !items.length && (
        <EmptyState icon={Sparkles} title={tab === 'saved' ? 'Nothing saved yet' : 'No suggestions to show'}>
          {tab === 'saved' ? 'Use the bookmark on a suggestion to keep it here.' : 'Try another category, or update your preferences to broaden what we can match.'}
        </EmptyState>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((r) => (
          <RecommendationCard key={r.id} rec={r} onSave={(x) => act(x, 'save')} onDismiss={tab === 'all' ? (x) => act(x, 'dismiss') : undefined} />
        ))}
      </div>
    </>
  );
}
