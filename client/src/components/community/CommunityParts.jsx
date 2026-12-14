import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, Hand, Heart, Lightbulb, MessageCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useDemoGuard } from '../../hooks/useDemoGuard';
import { Avatar, Notice } from '../common/ui';
import { REPORT_REASONS } from '../../utils/labels';
import { timeAgo } from '../../utils/format';

export function Guidelines() {
  return (
    <details className="card mb-4 !p-4 text-sm">
      <summary className="cursor-pointer font-medium">Community guidelines</summary>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-ink-soft">
        <li>Be kind. No harassment, discrimination or personal attacks.</li>
        <li>No spam or advertising.</li>
        <li>Never share another person’s private information, and think carefully before sharing your own.</li>
        <li>Posts are personal experiences, <strong>not medical advice</strong>. Please speak to a qualified healthcare professional about diagnosis and treatment, and don’t change medication because of something you read here.</li>
        <li>If you or someone else may be in danger, contact local emergency services or a crisis line.</li>
        <li>You can report any post or comment. Moderators may remove content that breaks these guidelines.</li>
      </ul>
    </details>
  );
}

export const SafetyReminder = () => (
  <Notice>Peer experiences are not verified medical advice. Consult a qualified healthcare professional for diagnosis and treatment.</Notice>
);

const REACTIONS = [
  ['support', 'Support', Heart],
  ['hug', 'Hug', Hand],
  ['helpful', 'Helpful', Lightbulb],
];

export function ReactionBar({ postId, counts, mine, onChange }) {
  const toast = useToast();
  const guard = useDemoGuard();
  const toggle = async (type) => {
    const { blocked } = await guard(async () => {});
    if (blocked) return;
    try {
      const res = await api.post(`/community/posts/${postId}/reactions`, { type });
      onChange(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Reactions">
      {REACTIONS.map(([type, label, Icon]) => (
        <button key={type} onClick={() => toggle(type)} aria-pressed={mine.includes(type)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${mine.includes(type) ? 'border-rose-500 bg-surface-blush text-rose-700' : 'border-line text-ink-soft hover:bg-surface-lavender'}`}>
          <Icon size={14} aria-hidden /> {label} <span aria-label={`${counts[type]} reactions`}>{counts[type]}</span>
        </button>
      ))}
    </div>
  );
}

export function ReportButton({ contentType, contentId }) {
  const toast = useToast();
  const guard = useDemoGuard();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    const { blocked } = await guard(async () => {});
    if (blocked) { setOpen(false); return; }
    setBusy(true);
    try {
      await api.post('/community/reports', { contentType, contentId, reason, details });
      toast.success('Thank you. A moderator will review your report.');
      setOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button className="btn-ghost !px-2 !py-1 text-xs" onClick={() => setOpen(true)}><Flag size={13} aria-hidden /> Report</button>
      {open && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/40 p-4" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="rep-title" className="dialog-surface w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h2 id="rep-title" className="font-display text-xl">Report {contentType}</h2>
            <label htmlFor="rep-reason" className="label mt-4">Reason</label>
            <select id="rep-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REPORT_REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {reason === 'self-harm' && (
              <div className="mt-3"><Notice tone="warn">If someone is in immediate danger, please contact your local emergency services. Reporting here does not alert emergency services.</Notice></div>
            )}
            <label htmlFor="rep-details" className="label mt-4">Details (optional)</label>
            <textarea id="rep-details" rows={3} maxLength={500} className="input" value={details} onChange={(e) => setDetails(e.target.value)} />
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={send} disabled={busy}>Send report</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function PostCard({ post, onReactions }) {
  return (
    <article className="card">
      <header className="flex items-center justify-between gap-2 text-xs text-ink-faint">
        <div className="flex min-w-0 items-center gap-3"><Avatar name={post.displayName} /><div className="break-all"><strong className="block text-sm text-ink">{post.displayName}</strong>{timeAgo(post.createdAt)}{post.edited ? ' · edited' : ''}</div></div>
        {!post.isMine && <ReportButton contentType="post" contentId={post.id} />}
      </header>
      <p className="mt-2 whitespace-pre-line break-words text-sm">{post.content}</p>
      {post.tags.length > 0 && <p className="mt-2 flex flex-wrap gap-1">{post.tags.map((t) => <span key={t} className="chip">#{t}</span>)}</p>}
      <footer className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <ReactionBar postId={post.id} counts={post.reactionCounts} mine={post.myReactions} onChange={(r) => onReactions(post.id, r)} />
        <Link to={`/app/community/${post.id}`} className="inline-flex items-center gap-1 text-sm text-lavender-700 underline">
          <MessageCircle size={14} aria-hidden /> {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
        </Link>
      </footer>
    </article>
  );
}
