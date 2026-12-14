import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Activity, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { useAuth } from '../context/AuthContext';
import { ConfirmDialog, EmptyState, ErrorState, Notice, PageHeader, Pagination, Spinner } from '../components/common/ui';
import SymptomForm from '../components/tracking/SymptomForm';
import { SEVERITY_LABELS, SYMPTOM_LABELS } from '../utils/labels';
import { formatDateTime } from '../utils/format';

const LIMIT = 10;

export default function SymptomTracker() {
  const [query] = useSearchParams();
  const toast = useToast();
  const guard = useDemoGuard();
  const { isDemo } = useAuth();
  const [filters, setFilters] = useState({ category: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const params = { page, limit: LIMIT, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
  const { data, meta, loading, error, reload } = useFetch('/symptoms', params);
  const [editing, setEditing] = useState(() => query.get('entry') === 'new' ? 'new' : null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const setFilter = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const save = async (payload) => {
    const { blocked } = await guard(async () => {
      if (editing && editing !== 'new') await api.patch(`/symptoms/${editing.id}`, payload);
      else await api.post('/symptoms', payload);
      toast.success(editing === 'new' ? 'Symptom saved.' : 'Changes saved.');
      setEditing(null);
      reload();
    });
    if (blocked) setEditing(null);
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      const { blocked } = await guard(async () => {
        await api.delete(`/symptoms/${deleting.id}`);
        toast.success('Entry deleted.');
        reload();
      });
      if (blocked) return;
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <>
      <PageHeader
        eyebrow="Your symptom journal"
        title="Symptom Tracker"
        description="Log how you feel. Entries are your own observations on a 1–5 scale, not clinical measurements."
        actions={<button className="btn-primary" onClick={() => (isDemo ? guard(async () => {}) : setEditing('new'))}><Plus size={16} aria-hidden /> Log a symptom</button>}
      />

      {editing && (
        <section className="card mb-6" aria-labelledby="sym-form-title">
          <h2 id="sym-form-title" className="mb-4 font-medium">{editing === 'new' ? 'Log a symptom' : 'Edit entry'}</h2>
          <SymptomForm initial={editing === 'new' ? null : editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </section>
      )}

      <div className="card mb-4 grid gap-3 sm:grid-cols-4" role="search" aria-label="Filter symptoms">
        <div>
          <label htmlFor="f-cat" className="label">Category</label>
          <select id="f-cat" className="input" value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
            <option value="">All categories</option>
            {Object.entries(SYMPTOM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-from" className="label">From</label>
          <input id="f-from" type="date" className="input" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter('from', e.target.value)} />
        </div>
        <div>
          <label htmlFor="f-to" className="label">To</label>
          <input id="f-to" type="date" className="input" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter('to', e.target.value)} />
        </div>
        <div className="flex items-end">
          <button className="btn-secondary w-full" disabled={!hasFilters} onClick={() => { setFilters({ category: '', from: '', to: '' }); setPage(1); }}>Clear filters</button>
        </div>
      </div>

      {loading && !data && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && meta.total === 0 && (
        <EmptyState icon={Activity} title={hasFilters ? 'No entries match these filters' : 'No symptoms logged yet'} action={!hasFilters && <button className="btn-primary" onClick={() => (isDemo ? guard(async () => {}) : setEditing('new'))}>Log your first symptom</button>}>
          {hasFilters ? 'Try widening the date range or choosing a different category.' : 'Logging for a few weeks helps you see your own patterns and gives you something concrete to share with a healthcare professional.'}
        </EmptyState>
      )}

      {data && meta.total > 0 && (
        <>
          <ul className="space-y-2">
            {data.symptoms.map((s) => {
              const name = s.category === 'other' ? s.customName || 'Other' : SYMPTOM_LABELS[s.category];
              return (
                <li key={s.id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
                  <div className="min-w-0">
                    <p className="font-medium">{name} <span className="chip ml-1">{s.severity}/5 · {SEVERITY_LABELS[s.severity]}</span></p>
                    <p className="text-sm text-ink-soft">
                      {formatDateTime(s.recordedAt)}
                      {s.context.sleepQuality ? ` · sleep ${s.context.sleepQuality}/5` : ''}
                      {s.context.stressLevel ? ` · stress ${s.context.stressLevel}/5` : ''}
                    </p>
                    {s.notes && <p className="mt-1 break-words text-sm text-ink-faint">{s.notes}</p>}
                  </div>
                  <div className="flex gap-1">
                    <button className="btn-ghost !p-2" onClick={() => (isDemo ? guard(async () => {}) : setEditing(s))} aria-label={`Edit ${name} entry`}><Pencil size={16} /></button>
                    <button className="btn-ghost !p-2 text-rose-600" onClick={() => (isDemo ? guard(async () => {}) : setDeleting(s))} aria-label={`Delete ${name} entry`}><Trash2 size={16} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} limit={LIMIT} total={meta.total} onChange={setPage} />
          <div className="mt-6"><Notice>Patterns between symptoms and your cycle can be interesting to notice, but they do not show that one causes the other.</Notice></div>
        </>
      )}

      <ConfirmDialog
        open={!!deleting}
        danger
        busy={busy}
        title="Delete this entry?"
        message="This symptom entry will be permanently removed."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
