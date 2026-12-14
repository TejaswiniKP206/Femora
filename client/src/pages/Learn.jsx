import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { EmptyState, ErrorState, Notice, PageHeader, Pagination, Spinner } from '../components/common/ui';
import ResourceCard from '../components/common/ResourceCard';

const LIMIT = 12;

export default function Learn() {
  const navigate = useNavigate();
  const toast = useToast();
  const guard = useDemoGuard();
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [saved, setSaved] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => { setQ(input.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [input]);

  const cats = useFetch('/resources/categories');
  const list = useFetch(saved ? null : '/resources', { q: q || undefined, category: category || undefined, page, limit: LIMIT });
  const marks = useFetch(saved ? '/resources/bookmarks' : null);

  const src = saved ? marks : list;
  const resources = src.data?.resources ?? [];

  const toggle = async (r) => {
    const { blocked } = await guard(async () => {});
    if (blocked) return;
    try {
      if (r.bookmarked) await api.delete(`/resources/${r.id}/bookmark`);
      else await api.post(`/resources/${r.id}/bookmark`);
      toast.success(r.bookmarked ? 'Bookmark removed.' : 'Bookmarked.');
      src.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader illustrated eyebrow="Learn at your own pace" title="The wellness library" description="Short overviews that link to reputable sources such as the WHO and the NHS. Always check the source and talk to a professional about your own situation." />
      <div className="card mb-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]" role="search">
        <div>
          <label htmlFor="q" className="label">Search by title or keyword</label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input id="q" type="search" className="input !pl-9" value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. sleep, periods, exercise" />
          </div>
        </div>
        <div>
          <label htmlFor="cat" className="label">Category</label>
          <select id="cat" className="input" value={category} disabled={saved} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All categories</option>
            {cats.data?.categories.map((c) => <option key={c.id} value={c.id}>{c.label} ({c.count})</option>)}
          </select>
        </div>
        <div className="flex items-end">
          <label className="flex items-center gap-2 pb-2.5 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-lavender-600" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> Saved only
          </label>
        </div>
      </div>

      {src.loading && !src.data && <Spinner />}
      {src.error && <ErrorState message={src.error} onRetry={src.reload} />}
      {src.data && !resources.length && (
        <EmptyState icon={BookOpen} title={saved ? 'No saved resources' : 'No resources found'}>
          {saved ? 'Bookmark a resource to find it here later.' : 'Try a different keyword or category.'}
        </EmptyState>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {resources.map((r, i) => <ResourceCard featured={!saved && !q && !category && page === 1 && i === 0} key={r.id} resource={r} onOpen={(x) => navigate(`/app/learn/${x.id}`)} onToggleBookmark={toggle} />)}
      </div>
      {!saved && list.meta && <Pagination page={page} limit={LIMIT} total={list.meta.total} onChange={setPage} />}
      <div className="mt-8"><Notice>Educational content only. Summaries are paraphrased by the project team and have not been clinically reviewed — the linked source is the authority.</Notice></div>
    </>
  );
}
