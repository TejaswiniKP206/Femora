import { Info } from 'lucide-react';
import { FERTILITY_DISCLAIMER, FERTILITY_INSUFFICIENT_MESSAGE, UNCERTAINTY_LABELS } from '../../utils/cyclePhases';
import { formatDay } from '../../utils/format';

/** Educational fertility insights. Never shows pregnancy probabilities. */
export default function FertilityInsightsCard({ phaseModel }) {
  const fertility = phaseModel?.fertility;
  const currentCycle = phaseModel?.currentCycle;
  const currentPhase = phaseModel?.currentPhase;

  return (
    <section className="card" aria-labelledby="fertility-title">
      <h2 id="fertility-title" className="mb-1 font-medium">Fertility insights (estimated)</h2>
      <p className="mb-4 text-xs text-ink-faint">Educational estimates from your recorded history — not a clinical fertility tool.</p>

      {!fertility?.available ? (
        <div className="flex items-start gap-3 rounded-xl border border-lavender-200 bg-surface-lavender p-3.5 text-sm text-lavender-700">
          <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>{FERTILITY_INSUFFICIENT_MESSAGE}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {phaseModel?.nextPeriod && <div className="rounded-xl bg-surface-lavender p-3">
              <dt className="text-xs text-ink-faint">Next predicted period</dt>
              <dd className="mt-0.5 font-medium">{formatDay(phaseModel.nextPeriod.earliestDate)} – {formatDay(phaseModel.nextPeriod.latestDate)}</dd>
              <dd className="mt-0.5 text-xs text-ink-faint">Expected {formatDay(phaseModel.nextPeriod.startDate)} · estimate</dd>
            </div>}
            <div className="rounded-xl bg-surface-lavender p-3">
              <dt className="text-xs text-ink-faint">Estimated ovulation day</dt>
              <dd className="mt-0.5 font-medium">{formatDay(fertility.ovulationDate)}</dd>
            </div>
            <div className="rounded-xl bg-surface-lavender p-3">
              <dt className="text-xs text-ink-faint">Estimated fertile window</dt>
              <dd className="mt-0.5 font-medium">{formatDay(fertility.fertileWindowStart)} – {formatDay(fertility.fertileWindowEnd)}</dd>
            </div>
            <div className="rounded-xl bg-surface-lavender p-3">
              <dt className="text-xs text-ink-faint">Current cycle day</dt>
              <dd className="mt-0.5 font-medium">{currentCycle?.cycleDay ?? '—'}</dd>
            </div>
            <div className="rounded-xl bg-surface-lavender p-3">
              <dt className="text-xs text-ink-faint">Days until estimated ovulation</dt>
              <dd className="mt-0.5 font-medium">
                {fertility.daysUntilOvulation !== null && fertility.daysUntilOvulation !== undefined
                  ? `${fertility.daysUntilOvulation} day${fertility.daysUntilOvulation === 1 ? '' : 's'}`
                  : fertility.ovulationPassed
                    ? 'Estimated date has passed'
                    : '—'}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-ink-faint">{phaseModel?.nextPeriod?.caveat || 'Predictions are estimates and may vary; they are not confirmed dates.'}</p>
          <FertilityWindowTimeline phaseModel={phaseModel} />

          <div className="text-sm text-ink-soft">
            <p>
              <span className="font-medium text-ink">Prediction confidence:</span> {fertility.confidence ? `${fertility.confidence[0].toUpperCase()}${fertility.confidence.slice(1)}` : UNCERTAINTY_LABELS[fertility.uncertainty] ?? fertility.uncertainty}
              {currentPhase?.phase ? ` · Current phase: ${currentPhase.phase}` : ''}
            </p>
            {fertility.method && <p className="mt-2">{fertility.method}</p>}
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              <li>Conception is generally more likely around ovulation.</li>
              <li>The estimated fertile window is a period when conception may be more likely.</li>
              <li>Calendar calculations cannot confirm ovulation.</li>
              <li>Actual ovulation can occur earlier or later than predicted.</li>
              <li>Pregnancy can occur even when calendar predictions suggest a lower likelihood.</li>
            </ul>
          </div>
        </div>
      )}

      {phaseModel?.predictedPeriods?.length > 0 && (
        <details className="mt-4 rounded-xl border border-line p-3">
          <summary className="cursor-pointer text-sm font-medium text-ink">Upcoming predicted period windows</summary>
          <ul className="mt-2 space-y-1 text-xs text-ink-soft">
            {phaseModel.predictedPeriods.slice(0, 12).map((period) => (
              <li key={period.startDate}>
                Expected {formatDay(period.earliestDate)}–{formatDay(period.latestDate)}
                {' · around '}{formatDay(period.startDate)}
                {period.variabilityDays > 0 ? ` (could vary by ±${period.variabilityDays} days)` : ''}
                {` · ${period.confidence} confidence`}
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="mt-4 border-t border-line pt-3 text-xs text-ink-faint">{FERTILITY_DISCLAIMER}</p>
    </section>
  );
}

/** Visual timeline: outside window / fertile window / ovulation day / today. */
export function FertilityWindowTimeline({ phaseModel }) {
  const fertility = phaseModel?.fertility;
  const currentCycle = phaseModel?.currentCycle;
  if (!fertility?.available || !currentCycle) return null;

  const cycleStart = currentCycle.startDate;
  const nextStart = phaseModel?.nextPeriod?.startDate;
  if (!nextStart) return null;

  const totalDays = Math.max(1, Math.round((Date.parse(nextStart) - Date.parse(cycleStart)) / 86400000));
  const ovulationOffset = Math.round((Date.parse(fertility.ovulationDate) - Date.parse(cycleStart)) / 86400000);
  const fertileStartOffset = Math.max(0, ovulationOffset - 5);
  const fertileWidth = Math.min(6, totalDays - fertileStartOffset);
  const todayOffset = Math.min(totalDays - 1, Math.max(0, currentCycle.cycleDay - 1));

  return (
    <div>
      <div className="relative h-6 w-full overflow-hidden rounded-full border border-ink/15 bg-surface-lavender" role="img" aria-label={`Cycle timeline from ${formatDay(cycleStart)} to ${formatDay(nextStart)}. Estimated fertile window ${formatDay(fertility.fertileWindowStart)} to ${formatDay(fertility.fertileWindowEnd)}, estimated ovulation day ${formatDay(fertility.ovulationDate)}.`}>
        <div
          className="absolute top-0 h-full bg-[#F4CD79]"
          style={{ left: `${(fertileStartOffset / totalDays) * 100}%`, width: `${(fertileWidth / totalDays) * 100}%` }}
        />
        <div className="absolute top-0 h-full w-0.5 bg-amber-700" style={{ left: `${(ovulationOffset / totalDays) * 100}%` }} />
        <div className="absolute top-0 h-full w-0.5 bg-ink" style={{ left: `${(todayOffset / totalDays) * 100}%` }} />
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-surface-lavender ring-1 ring-ink/20" aria-hidden /> Outside estimated fertile window</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#F4CD79]" aria-hidden /> Estimated fertile window</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-0.5 bg-amber-700" aria-hidden /> Estimated ovulation day</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-0.5 bg-ink" aria-hidden /> Today (cycle day {currentCycle.cycleDay})</span>
      </div>
    </div>
  );
}
