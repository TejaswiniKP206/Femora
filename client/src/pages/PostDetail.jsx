import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { useAuth } from '../context/AuthContext';
import { Avatar, ConfirmDialog, ErrorState, Field, PageHeader, Spinner } from '../components/common/ui';
import { PostCard, ReportButton, SafetyReminder } from '../components/community/CommunityParts';
import { timeAgo } from '../utils/format';

function Editable({ initial, max, onSave, onCancel, label }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { content: initial } });
  return (
    <form onSubmit={handleSubmit((v) => onSave(v.content))} noValidate className="space-y-2">
      <Field label={label} htmlFor="edit-content" error={errors.content?.message}>
        <textarea id="edit-content" rows={3} className="input" {...register('content', { required: 'Cannot be empty', maxLength: { value: max, message: `At most ${max} characters` } })} />
      </Field>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn-primary" disabled={isSubmitting}>Save</button>
      </div>
    </form>
  );
}

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/community/posts/${id}`);
  const [post, setPost] = useState(null);
  const [editingPost, setEditingPost] = useState(false);
  const [editingComment, setEditingComment] = useState(null);
  const [confirm, setConfirm] = useState(null); // {type:'post'|'comment', id}

  useEffect(() => { if (data) setPost(data.post); }, [data]);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { content: '' } });

  const demoGuard = useDemoGuard();
  const { isDemo } = useAuth();
  const guard = async (fn, ok) => {
    const { blocked } = await demoGuard(async () => {});
    if (blocked) return;
    try { await fn(); if (ok) toast.success(ok); } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const addComment = (v) => guard(async () => { await api.post(`/community/posts/${id}/comments`, { content: v.content }); reset(); reload(); }, 'Comment added.');
  const savePost = (content) => guard(async () => { await api.patch(`/community/posts/${id}`, { content }); setEditingPost(false); reload(); }, 'Post updated.');
  const saveComment = (cid, content) => guard(async () => { await api.patch(`/community/comments/${cid}`, { content }); setEditingComment(null); reload(); }, 'Comment updated.');
  const doDelete = () => guard(async () => {
    if (confirm.type === 'post') { await api.delete(`/community/posts/${id}`); navigate('/app/community'); }
    else { await api.delete(`/community/comments/${confirm.id}`); reload(); }
    setConfirm(null);
  }, confirm?.type === 'post' ? 'Post deleted.' : 'Comment deleted.');

  if (loading && !post) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!post) return null;

  return (
    <div className="max-w-3xl">
      <Link to="/app/community" className="mb-4 inline-flex items-center gap-1 text-sm text-lavender-700 underline"><ArrowLeft size={14} aria-hidden /> Back to community</Link>
      <PageHeader eyebrow="The Femora circle" title="Community conversation" />
      {editingPost ? (
        <div className="card"><Editable label="Edit your post" initial={post.content} max={3000} onSave={savePost} onCancel={() => setEditingPost(false)} /></div>
      ) : (
        <PostCard post={post} onReactions={(_i, r) => setPost({ ...post, ...r })} />
      )}
      {post.isMine && !editingPost && (
        <div className="mt-2 flex gap-2">
          <button className="btn-secondary !py-1.5" onClick={() => setEditingPost(true)}><Pencil size={14} aria-hidden /> Edit</button>
          <button className="btn-secondary !py-1.5 text-rose-700" onClick={() => setConfirm({ type: 'post' })}><Trash2 size={14} aria-hidden /> Delete</button>
        </div>
      )}

      <h2 className="mb-3 mt-8 font-display text-2xl">Comments</h2>
      {isDemo && <p className="mb-3 text-xs text-ink-soft">Replies below are fictional sample content. Commenting is disabled in demo mode.</p>}
      <ul className="space-y-3">
        {data.comments.map((c) => (
          <li key={c.id} className="card !p-4">
            <div className="flex items-center justify-between text-xs text-ink-faint">
              <div className="flex min-w-0 items-center gap-2"><Avatar name={c.displayName} /><div className="break-all"><strong className="block text-sm text-ink">{c.displayName}</strong>{timeAgo(c.createdAt)}{c.edited ? ' · edited' : ''}</div></div>
              {c.isMine ? (
                <span className="flex gap-1">
                  <button className="btn-ghost !p-1.5" onClick={() => setEditingComment(c.id)} aria-label="Edit comment"><Pencil size={14} /></button>
                  <button className="btn-ghost !p-1.5 text-rose-600" onClick={() => setConfirm({ type: 'comment', id: c.id })} aria-label="Delete comment"><Trash2 size={14} /></button>
                </span>
              ) : <ReportButton contentType="comment" contentId={c.id} />}
            </div>
            {editingComment === c.id ? (
              <div className="mt-2"><Editable label="Edit your comment" initial={c.content} max={1500} onSave={(t) => saveComment(c.id, t)} onCancel={() => setEditingComment(null)} /></div>
            ) : <p className="mt-2 whitespace-pre-line break-words text-sm">{c.content}</p>}
          </li>
        ))}
        {!data.comments.length && <li className="text-sm text-ink-soft">No comments yet.</li>}
      </ul>

      <form onSubmit={handleSubmit(addComment)} noValidate className="card mt-4 space-y-3" aria-label="Add a comment">
        <Field label="Add a comment" htmlFor="comment" error={errors.content?.message}>
          <textarea id="comment" rows={2} className="input" {...register('content', { required: 'Write a comment first', maxLength: { value: 1500, message: 'At most 1500 characters' } })} />
        </Field>
        <div className="flex justify-end"><button className="btn-primary" disabled={isSubmitting}>Comment</button></div>
      </form>
      <div className="mt-4"><SafetyReminder /></div>

      <ConfirmDialog open={!!confirm} danger title={`Delete this ${confirm?.type}?`} message="This cannot be undone." confirmLabel="Delete" onConfirm={doDelete} onCancel={() => setConfirm(null)} />
    </div>
  );
}
