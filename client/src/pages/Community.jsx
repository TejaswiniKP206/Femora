import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Search, Users } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { EmptyState, ErrorState, Field, PageHeader, Pagination, Spinner } from '../components/common/ui';
import { Guidelines, PostCard, SafetyReminder } from '../components/community/CommunityParts';

const LIMIT = 10;

export default function Community() {
  const { user, isDemo } = useAuth();
  const toast = useToast();
  const guard = useDemoGuard();
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1);
  const feed = useFetch('/community/posts', { q: q || undefined, mine: mine ? 'true' : undefined, page, limit: LIMIT });
  const [posts, setPosts] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setQ(input.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [input]);
  useEffect(() => { if (feed.data) setPosts(feed.data.posts); }, [feed.data]);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { content: '', displayName: '', tags: '' } });

  const create = async (v) => {
    const { blocked } = await guard(async () => {});
    if (blocked) return;
    try {
      await api.post('/community/posts', {
        content: v.content,
        ...(v.displayName.trim() && { displayName: v.displayName.trim() }),
        tags: v.tags.split(/[,\s]+/).filter(Boolean).slice(0, 5),
      });
      toast.success('Posted.');
      reset();
      setPage(1);
      feed.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onReactions = (id, r) => setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, reactionCounts: r.reactionCounts, myReactions: r.myReactions } : p)));

  return (
    <>
      <PageHeader eyebrow="The Femora circle" title="Community" description="A text-only space for peer support. Share experiences, not medical advice." />
      <Guidelines />
      <div className="mb-4"><SafetyReminder /></div>

      {isDemo && (
        <div className="card-lavender mb-4 !p-4">
          <h2 className="journal-title">Sample community content</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Every author, post and reply below is fictional sample content created for this demo. These are not real people,
            testimonials or patient accounts, and posting is disabled while you explore.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(create)} noValidate className="card-secondary mb-6 space-y-3" aria-label="New post">
        <h2 className="journal-title">Share with the circle</h2>
        {isDemo && <p className="text-xs text-ink-soft">Posting is disabled in demo mode — the demo is read-only.</p>}
        <Field label="Share something" htmlFor="content" error={errors.content?.message}>
          <textarea id="content" rows={3} className="input" placeholder="What’s on your mind? Please don’t share other people’s private information." aria-invalid={!!errors.content}
            {...register('content', { required: 'Write something to post', minLength: { value: 3, message: 'Posts need at least 3 characters' }, maxLength: { value: 3000, message: 'Posts can be up to 3000 characters' } })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Post as" htmlFor="displayName" hint={`Leave blank to use “${user.displayName}”, or enter a pseudonym.`}>
            <input id="displayName" className="input" maxLength={40} {...register('displayName', { minLength: { value: 2, message: 'At least 2 characters' } })} />
          </Field>
          <Field label="Tags (optional)" htmlFor="tags" hint="Up to 5, separated by commas or spaces.">
            <input id="tags" className="input" placeholder="sleep, nutrition" {...register('tags')} />
          </Field>
        </div>
        <div className="flex justify-end"><button className="btn-primary" disabled={isSubmitting}>Post</button></div>
      </form>

      <div className="card mb-4 flex flex-wrap items-end gap-3" role="search">
        <div className="min-w-[200px] flex-1">
          <label htmlFor="cq" className="label">Search discussions</label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input id="cq" type="search" className="input !pl-9" value={input} onChange={(e) => setInput(e.target.value)} />
          </div>
        </div>
        <label className="flex items-center gap-2 pb-2.5 text-sm"><input type="checkbox" className="h-4 w-4 accent-lavender-600" checked={mine} onChange={(e) => { setMine(e.target.checked); setPage(1); }} /> My posts only</label>
      </div>

      {feed.loading && !posts && <Spinner />}
      {feed.error && <ErrorState message={feed.error} onRetry={feed.reload} />}
      {posts && !posts.length && <EmptyState icon={Users} title="No posts yet">{q || mine ? 'Nothing matches your search.' : 'Be the first to share something supportive.'}</EmptyState>}
      <div className="space-y-3">{posts?.map((p) => <PostCard key={p.id} post={p} onReactions={onReactions} />)}</div>
      {feed.meta && <Pagination page={page} limit={LIMIT} total={feed.meta.total} onChange={setPage} />}
    </>
  );
}
