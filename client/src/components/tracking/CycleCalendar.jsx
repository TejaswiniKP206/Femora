import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PHASE_COLORS, PHASE_LABELS, MOOD_META, PAIN_SEVERITY } from '../../utils/cyclePhases';
import MoodIllustration from '../illustrations/MoodIllustration';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const addDaysISO = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

function phaseStyle(dayInfo) {
  if (!dayInfo || !dayInfo.phase) return {};
  const color = PHASE_COLORS[dayInfo.phase];
  if (dayInfo.isRecordedMenstruation) {
    // Recorded menstruation: solid fill.
    return { backgroundColor: color, color: '#514343' };
  }
  if (dayInfo.status === 'ongoing') {
    return { backgroundColor: color, color: '#514343' };
  }
  // Current-cycle estimates use a dashed outline; future projections use a dotted, lighter treatment.
  if (dayInfo.isPredicted || dayInfo.status === 'predicted') {
    return { backgroundColor: `${color}33`, border: `1.5px dotted #a99a96`, color: '#514343' };
  }
  return { backgroundColor: `${color}55`, border: `1.5px dashed #a99a96`, color: '#514343' };
}

/**
 * Four-phase menstrual calendar. When `calendarDays` (from GET /cycles/calendar)
 * is provided it renders server-computed phases with mood/pain indicators.
 * Falls back to legacy recorded/estimated sets from `cycles`/`estimate`.
 */
export default function CycleCalendar({
  cycles = [],
  estimate = null,
  calendarDays = null,
  selectedDate = null,
  onSelectDate = null,
  onMonthChange = null,
  initialMonth = null,
}) {
  const now = new Date();
  const [view, setView] = useState(() => {
    if (initialMonth) {
      const [y, m] = initialMonth.split('-').map(Number);
      return { y, m: m - 1 };
    }
    return { y: now.getFullYear(), m: now.getMonth() };
  });

  // Allow the parent (e.g. the daily log panel) to jump the calendar to a month.
  useEffect(() => {
    if (!initialMonth) return;
    const [y, m] = initialMonth.split('-').map(Number);
    setView((prev) => (prev.y === y && prev.m === m - 1 ? prev : { y, m: m - 1 }));
  }, [initialMonth]);

  const recorded = useMemo(() => {
    const set = new Set();
    for (const c of cycles) {
      const end = c.endDate || c.startDate;
      for (let d = c.startDate, i = 0; d <= end && i < 40; d = addDaysISO(d, 1), i += 1) set.add(d);
    }
    return set;
  }, [cycles]);

  const estimated = useMemo(() => {
    const set = new Set();
    if (estimate) for (let d = estimate.earliestDate, i = 0; d <= estimate.latestDate && i < 40; d = addDaysISO(d, 1), i += 1) set.add(d);
    return set;
  }, [estimate]);

  const byDate = useMemo(() => {
    if (!calendarDays) return null;
    return new Map(calendarDays.map((d) => [d.date, d]));
  }, [calendarDays]);

  const first = new Date(Date.UTC(view.y, view.m, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const title = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
  const todayKey = iso(now.getFullYear(), now.getMonth(), now.getDate());

  const move = (delta) => {
    const d = new Date(Date.UTC(view.y, view.m + delta, 1));
    const next = { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    setView(next);
    onMonthChange?.(`${next.y}-${String(next.m + 1).padStart(2, '0')}`);
  };

  const jumpMonth = (evt) => {
    const [y, m] = evt.target.value.split('-').map(Number);
    if (!y || !m) return;
    setView({ y, m: m - 1 });
    onMonthChange?.(`${y}-${String(m).padStart(2, '0')}`);
  };

  const goToday = () => {
    const next = { y: now.getFullYear(), m: now.getMonth() };
    setView(next);
    onMonthChange?.(`${next.y}-${String(next.m + 1).padStart(2, '0')}`);
  };

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button type="button" className="btn-ghost !p-2" onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft size={18} /></button>
        <h2 className="font-display text-lg sm:text-2xl" aria-live="polite">{title}</h2>
        <div className="flex items-center gap-1">
          <label className="sr-only" htmlFor="calendar-jump">Jump to month</label>
          <input
            id="calendar-jump"
            type="month"
            value={`${view.y}-${String(view.m + 1).padStart(2, '0')}`}
            onChange={jumpMonth}
            className="hidden rounded-lg border border-line bg-surface-elevated px-2 py-1 text-xs text-ink-soft sm:block"
          />
          <button type="button" className="btn-ghost !px-2 !py-1 text-xs" onClick={goToday}>Today</button>
          <button type="button" className="btn-ghost !p-2" onClick={() => move(1)} aria-label="Next month"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-ink-faint" aria-hidden>
        {DOW.map((d) => <div key={d}>{d}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1" role="grid" aria-label={`Calendar for ${title}`}>
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} />;
          const key = iso(view.y, view.m, day);
          const info = byDate ? byDate.get(key) : null;
          const isRec = byDate ? !!info?.isRecordedMenstruation : recorded.has(key);
          const isEstLegacy = !byDate && !isRec && estimated.has(key);
          const isToday = key === todayKey;
          const isSelected = selectedDate === key;
          const mood = info?.mood ? MOOD_META[info.mood] : null;
          const pain = info?.pain ?? null;

          const ariaParts = [`${day} ${title}`];
          if (byDate) {
            if (info?.phase) ariaParts.push(`${PHASE_LABELS[info.phase]} phase${info.isPredicted || info.status === 'predicted' ? ' (predicted)' : info.isEstimate ? ' (estimated)' : info.status === 'ongoing' ? ' (ongoing, recorded)' : ' (recorded)'}`);
            if (info?.cycleDay) ariaParts.push(`cycle day ${info.cycleDay}`);
            if (info?.isOvulationDay) ariaParts.push('estimated ovulation day');
            if (info?.isPeriodStart) ariaParts.push(info.isPredicted ? 'predicted period starts' : 'recorded period starts');
            if (info?.isPeriodEnd && !info?.isPeriodStart) ariaParts.push(info.isPredicted ? 'predicted period ends' : 'recorded period ends');
            if (mood) ariaParts.push(`mood: ${mood.label}`);
            if (pain) ariaParts.push(`pain ${pain} of 10, ${PAIN_SEVERITY(pain)}`);
          } else {
            if (isRec) ariaParts.push('recorded period day');
            else if (isEstLegacy) ariaParts.push('estimated window');
          }
          if (isToday) ariaParts.push('today');
          if (isSelected) ariaParts.push('selected');

          const style = byDate ? phaseStyle(info) : {};
          const className = byDate
            ? 'relative grid min-h-10 place-items-center rounded-xl bg-surface-secondary text-sm sm:aspect-[1.2]'
            : `grid min-h-10 place-items-center rounded-xl bg-surface-secondary text-sm sm:aspect-[1.2] ${isRec ? '!bg-rose-100 font-medium text-rose-700' : isEstLegacy ? 'border border-dashed border-rose-500 text-rose-700' : 'text-ink-soft'}`;

          const inner = (
            <>
              <span className={isToday ? 'font-bold underline underline-offset-2' : ''}>{day}</span>
              {info?.isOvulationDay && (
                <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-600" aria-hidden title="Estimated ovulation day" />
              )}
              {info?.isPeriodStart && (
                <span className={`absolute left-1 top-1 h-1.5 w-1.5 rounded-full ${info.isPredicted ? 'border border-dotted border-rose-700' : 'bg-rose-700'}`} aria-hidden title={info.isPredicted ? 'Predicted period starts' : 'Recorded period starts'} />
              )}
              {info?.isPeriodEnd && !info?.isPeriodStart && (
                <span className={`absolute left-1 top-1 h-1.5 w-1.5 rounded-full border ${info.isPredicted ? 'border-dotted' : ''} border-rose-700 bg-surface-elevated`} aria-hidden title={info.isPredicted ? 'Predicted period ends' : 'Recorded period ends'} />
              )}
              {(mood || pain) && (
                <span className="absolute bottom-0.5 left-0 right-0 flex items-center justify-center gap-1 text-[10px] leading-none">
                  {mood && <MoodIllustration mood={info.mood} size={13} />}
                  {pain && (
                    <span className="rounded-full bg-surface-elevated/85 px-1 font-medium text-ink" aria-hidden>
                      {pain}
                    </span>
                  )}
                </span>
              )}
            </>
          );

          const ring = `${isToday ? ' ring-2 ring-lavender-600 ring-offset-1' : ''}${isSelected ? ' ring-2 ring-ink ring-offset-1' : ''}`;

          if (onSelectDate) {
            return (
              <button
                key={key}
                type="button"
                role="gridcell"
                aria-label={ariaParts.join(', ')}
                aria-pressed={isSelected}
                onClick={() => onSelectDate(key)}
                style={style}
                className={`${className}${ring} cursor-pointer transition hover:brightness-95`}
              >
                {inner}
              </button>
            );
          }
          return (
            <div key={key} role="gridcell" aria-label={ariaParts.join(', ')} style={style} className={`${className}${ring}`}>
              {inner}
            </div>
          );
        })}
      </div>
      <CyclePhaseLegend hasServerData={!!byDate} hasEstimate={!!estimate} />
    </div>
  );
}

export function CyclePhaseLegend({ hasServerData = true, hasEstimate = false }) {
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-soft">
        {Object.entries(PHASE_COLORS).map(([key, color]) => (
          <span key={key} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded" style={{ backgroundColor: color }} aria-hidden />
            {PHASE_LABELS[key]}
          </span>
        ))}
      </div>
      <p className="text-xs text-ink-faint">
        Solid fill = recorded period days. Dashed border = estimated phases; dotted, lighter border = predicted future phases. Neither prediction nor estimate is confirmed.
        {hasServerData ? ' A dot marks estimated ovulation; a filled top-left dot marks a recorded period start, an open dot a recorded end; a mood face = mood, number = pain (1–10).' : hasEstimate ? ' Dashed outline = estimated window; dotted outline = future prediction.' : ''}
      </p>
    </div>
  );
}
