import { PHASE_COLORS, PHASE_LABELS } from '../../utils/cyclePhases';
import { formatDay } from '../../utils/format';

function statusText(p) {
  if (p.status === 'recorded') return 'Recorded';
  if (p.status === 'ongoing') return 'Recorded · ongoing';
  if (p.status === 'estimated') return 'Estimated';
  if (p.status === 'predicted') return 'Predicted';
  return 'Unavailable';
}

/** Four-phase timeline for the current cycle, generated from the phase model. */
export default function CycleTimeline({ phaseModel }) {
  const phases = phaseModel?.phases ?? [];
  const currentKey = phaseModel?.currentPhase?.phase ?? null;
  if (!phases.length) {
    return (
      <div className="card">
        <h2 className="mb-2 journal-title">Current cycle phases</h2>
        <p className="text-sm text-ink-soft">Mark your first period day from the calendar to begin seeing estimated phases and future predictions.</p>
      </div>
    );
  }
  return (
    <div className="card">
      <h2 className="mb-1 journal-title">Current cycle phases</h2>
      <p className="mb-4 text-xs text-ink-faint">Durations are calculated from dates — never assumed. Estimated phases and predicted dates are estimates, not confirmed dates.</p>
      <ol className="space-y-3">
        {phases.map((p, i) => {
          const isCurrent = p.key === currentKey;
          const color = PHASE_COLORS[p.key] || p.color;
          return (
            <li
              key={p.key}
              className={`flex items-start gap-3 rounded-xl border p-3 ${isCurrent ? 'border-ink/25 bg-surface-elevated shadow-sm' : 'border-line-subtle bg-surface-secondary'}`}
              style={{ borderLeft: `4px solid ${color}` }}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-ink" style={{ backgroundColor: color }} aria-hidden>
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {PHASE_LABELS[p.key]}
                  <span className="chip">{statusText(p)}</span>
                  {isCurrent && <span className="chip bg-surface-blush !text-rose-700 ring-1 ring-rose-100">Current</span>}
                </p>
                {p.startDate && p.endDate ? (
                  <p className="mt-0.5 text-sm text-ink-soft">
                    {formatDay(p.startDate)} – {formatDay(p.endDate)}
                    {p.durationDays !== null && p.durationDays !== undefined ? ` · ${p.durationDays} day${p.durationDays === 1 ? '' : 's'}` : ''}
                    {p.cycleDayStart && p.cycleDayEnd ? ` · Cycle days ${p.cycleDayStart}–${p.cycleDayEnd}` : ''}
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-ink-soft">
                    {p.durationDays !== null && p.durationDays !== undefined ? `${p.durationDays} days` : 'Dates unavailable'}
                  </p>
                )}
                {p.ovulationDate && <p className="mt-0.5 text-xs text-ink-faint">Estimated ovulation day: {formatDay(p.ovulationDate)}</p>}
                {p.note && <p className="mt-0.5 text-xs text-ink-faint">{p.note}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {phaseModel?.nextPeriod && (
        <p className="mt-3 rounded-xl bg-surface-lavender p-3 text-xs text-ink-soft">
          Next period estimate: <strong>{formatDay(phaseModel.nextPeriod.startDate)}</strong> (expected window {formatDay(phaseModel.nextPeriod.earliestDate)}–{formatDay(phaseModel.nextPeriod.latestDate)}). Confidence: {phaseModel.nextPeriod.confidence === 'low' ? 'low' : phaseModel.nextPeriod.confidence ?? phaseModel.uncertainty}. These dates may vary.
        </p>
      )}
      {phaseModel?.currentCycle?.isOverdue && (
        <p className="mt-3 rounded-xl bg-surface-blush p-3 text-xs text-rose-700">
          Your estimated next period has passed. If your period has started, mark its days on the calendar so estimates can update. Missing entries are not proof a period did not occur.
        </p>
      )}
    </div>
  );
}
