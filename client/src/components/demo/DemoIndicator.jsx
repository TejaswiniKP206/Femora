import { useNavigate } from 'react-router-dom';
import { Info, RotateCcw, Sparkles, X } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

/**
 * Subtle, persistent demo indicator. A small pill rather than a full-width
 * banner, plus a one-time explanatory card that can be dismissed.
 */
export default function DemoIndicator() {
  const demo = useDemo();
  const { isDemo } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  if (!isDemo) return null;

  const reset = async () => {
    try {
      await demo.resetDemo();
      toast.success('Demo restored to its original seeded state.');
    } catch {
      toast.error('Could not reset the demo. Please try again.');
    }
  };

  const leave = async () => {
    await demo.endDemo();
    navigate('/login', { replace: true });
  };

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="demo-pill">
            <Sparkles size={13} aria-hidden /> Exploring Femora · Demo Account
          </span>
          <span className="text-xs text-ink-soft">
            Read-only · {demo.dataset?.cyclesRecorded ?? 11} cycles and{' '}
            {demo.dataset?.monthsCovered ?? 12} months of sample records
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button className="btn-ghost !px-2 !py-1 text-xs" onClick={reset} type="button">
            <RotateCcw size={13} aria-hidden /> Reset demo
          </button>
          <button className="btn-ghost !px-2 !py-1 text-xs" onClick={leave} type="button">
            <X size={13} aria-hidden /> Exit demo
          </button>
        </div>
      </div>

      {demo.notice && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-100 bg-surface-blush p-3 text-xs text-rose-700">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
          <span className="flex-1">{demo.notice}</span>
          <button onClick={demo.dismissNotice} aria-label="Dismiss notice" className="shrink-0">
            <X size={13} />
          </button>
        </div>
      )}

      <p className="rounded-xl border border-line bg-surface-secondary px-3 py-2 text-xs text-ink-soft">
        You’re viewing a fictional sample wellness account. Changes are temporary and nothing is saved to a real record.
      </p>
    </div>
  );
}
