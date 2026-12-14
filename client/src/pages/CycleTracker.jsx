import { useLocation, useSearchParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { useAuth } from '../context/AuthContext';
import { ConfirmDialog, EmptyState, ErrorState, Notice, PageHeader, Pagination, Spinner, StatTile } from '../components/common/ui';
import CycleForm from '../components/tracking/CycleForm';
import CycleCalendar from '../components/tracking/CycleCalendar';
import CycleTimeline from '../components/tracking/CycleTimeline';
import DailyLogPanel from '../components/tracking/DailyLogPanel';
import FertilityInsightsCard from '../components/tracking/FertilityInsightsCard';
import { CycleLengthChart } from '../components/tracking/Charts';
import { MOOD_META, PHASE_LABELS } from '../utils/cyclePhases';
import { formatDay, todayISO } from '../utils/format';

const LIMIT = 10;

export default function CycleTracker() {
  const toast = useToast();
  const guard = useDemoGuard();
  const { isDemo } = useAuth();
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useFetch('/cycles', { page, limit: LIMIT });
  const all = useFetch('/cycles', { limit: 200 }); // full history for calendar and chart
  const phases = useFetch('/cycles/phases');
  const [viewMonth, setViewMonth] = useState(() => todayISO().slice(0, 7));
  const calendar = useFetch('/cycles/calendar', { month: viewMonth });
  const [params, setParams] = useSearchParams();
  const [selectedDate, setSelectedDate] = useState(null);
  const activeDate = selectedDate ?? (params.get('check-in') === 'today' ? todayISO() : null);
  const { state } = useLocation();
  const [moodDraft, setMoodDraft] = useState(() => Object.hasOwn(MOOD_META, state?.moodDraft) ? state.moodDraft : null);
  const [editing, setEditing] = useState(null); // null | 'new' | cycle
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    reload();
    all.reload();
    phases.reload();
    calendar.reload();
  };

  const save = async (payload) => {
    const { blocked } = await guard(async () => {
      if (editing && editing !== 'new') await api.patch(`/cycles/${editing.id}`, payload);
      else await api.post('/cycles', payload);
      toast.success(editing === 'new' ? 'Period saved.' : 'Changes saved.');
      setEditing(null);
      refresh();
    });
    if (blocked) setEditing(null);
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      const { blocked } = await guard(async () => {
        await api.delete(`/cycles/${deleting.id}`);
        toast.success('Period deleted.');
        refresh();
      });
      if (blocked) return;
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const stats = data?.stats;
  const cycles = all.data?.cycles ?? [];
  const chart = [...cycles].reverse().filter((c) => c.cycleLengthDays !== null).map((c) => ({ startDate: c.startDate, cycleLengthDays: c.cycleLengthDays }));
  const phaseModel = phases.data ?? calendar.data?.phaseModel ?? null;
  const calendarDays = calendar.data?.days ?? null;

  const selectedDayInfo = useMemo(() => {
    if (!activeDate || !calendarDays) return null;
    const inMonth = calendarDays.find((d) => d.date === activeDate);
    if (inMonth) return inMonth;
    // Navigated outside the visible month: build a minimal info object so the
    // panel still opens; the calendar will reload for the new month.
    return { date: activeDate, phase: null, cycleDay: null, status: 'unknown', isRecordedMenstruation: false, isOvulationDay: false, isFertileWindow: false, mood: null, pain: null, moodEntry: null, painEntry: null };
  }, [activeDate, calendarDays]);

  const navigateToDate = (nextDate) => {
    setSelectedDate(nextDate);
    const month = nextDate.slice(0, 7);
    if (month !== viewMonth) setViewMonth(month);
  };

  return (
    <>
      <PageHeader
        eyebrow="Your cycle journal" illustrated
        title="Cycle Tracker"
        description="Your calendar is the centre of your cycle: see all four phases, record daily mood and menstrual pain, and explore estimated insights from your own history."
        actions={
          <button
            className="btn-primary"
            onClick={() => (isDemo ? guard(async () => {}) : setEditing('new'))}
          >
            <Plus size={16} aria-hidden /> Log a period
          </button>
        }
      />

      {editing && (
        <section className="card mb-6" aria-labelledby="cycle-form-title">
          <h2 id="cycle-form-title" className="mb-4 font-medium">{editing === 'new' ? 'Log a period' : 'Edit period'}</h2>
          <CycleForm initial={editing === 'new' ? null : editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </section>
      )}

      {loading && !data && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && (
        <>


          {meta.total === 0 && calendarDays && (
            <div className="mt-6">
              <CycleCalendar
                cycles={cycles}
                estimate={stats.estimate}
                calendarDays={calendarDays}
                selectedDate={activeDate}
                onSelectDate={setSelectedDate}
                onMonthChange={setViewMonth}
                initialMonth={viewMonth}
              />
            </div>
          )}

          {meta.total === 0 ? (
            <EmptyState icon={CalendarDays} title="Start your cycle journal" action={<button className="btn-primary" onClick={() => setEditing('new')}>Log your first period</button>}>
              Once you have recorded two period start dates we can show your first cycle length. Nothing is estimated until there is enough data. You can still open any date on the calendar to record a mood.
            </EmptyState>
          ) : (
            <>
              <div className="grid items-start gap-6 xl:grid-cols-[1.35fr_1fr]">
                <div>
                  {calendar.loading && !calendar.data ? (
                    <Spinner label="Loading calendar…" />
                  ) : calendar.error ? (
                    <ErrorState message={calendar.error} onRetry={calendar.reload} />
                  ) : (
                    <CycleCalendar
                      cycles={cycles}
                      estimate={stats.estimate}
                      calendarDays={calendarDays}
                      selectedDate={activeDate}
                      onSelectDate={setSelectedDate}
                      onMonthChange={setViewMonth}
                      initialMonth={viewMonth}
                    />
                  )}
                  <p className="mt-2 text-xs text-ink-faint">Select any date to record mood and menstrual pain for that day.</p>
                </div>
                <div className="space-y-4">
                  {phases.loading && !phases.data ? (
                    <Spinner label="Loading phases…" />
                  ) : phases.error ? (
                    <ErrorState message={phases.error} onRetry={phases.reload} />
                  ) : (
                    <CycleTimeline phaseModel={phaseModel} />
                  )}
                  <FertilityInsightsCard phaseModel={phaseModel} />
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {stats.observations.length > 0 && (
                  <Notice title="Observations from your records">
                    {stats.observations.map((o) => <p key={o} className="mb-1">{o}</p>)}
                  </Notice>
                )}
                {stats.estimate && (
                  <Notice tone="calm" title="Estimate only">
                    Based on your last {stats.estimate.basedOnCycles} cycles, your next period might start between{' '}
                    <strong>{formatDay(stats.estimate.earliestDate)}</strong> and <strong>{formatDay(stats.estimate.latestDate)}</strong>. {stats.estimate.caveat}
                  </Notice>
                )}
                {chart.length > 0 && (
                  <div className="card">
                    <h2 className="mb-2 font-medium">Recorded cycle lengths</h2>
                    <CycleLengthChart data={chart} />
                  </div>
                )}
              </div>
            </>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Recorded periods" value={stats.recordedPeriods} />
            <StatTile label="Current cycle day" value={phaseModel?.currentCycle?.cycleDay ?? '—'} sub={phaseModel?.currentPhase?.phase ? `${PHASE_LABELS[phaseModel.currentPhase.phase]} phase` : 'needs a recorded period'} />
            <StatTile label="Average cycle" value={stats.averageCycleLengthDays ?? '—'} sub={stats.averageCycleLengthDays ? `days (${stats.measuredCycles} cycles)` : 'not enough data yet'} />
            <StatTile label="Average period" value={stats.averagePeriodDays ?? '—'} sub={stats.averagePeriodDays ? 'days' : 'record end dates to see this'} />
          </div>

          {meta.total > 0 && (
            <section className="mt-8" aria-labelledby="history-title">
              <h2 id="history-title" className="mb-3 font-display text-2xl">History</h2>
              <ul className="space-y-2">
                {data.cycles.map((c) => (
                  <li key={c.id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
                    <div>
                      <p className="font-medium">
                        {formatDay(c.startDate)} {c.endDate ? `– ${formatDay(c.endDate)}` : <span className="chip ml-1">Ongoing / end not recorded</span>}
                      </p>
                      <p className="text-sm text-ink-soft">
                        {c.periodDays ? `${c.periodDays}-day period` : 'Period length unknown'}
                        {c.cycleLengthDays ? ` · ${c.cycleLengthDays}-day cycle` : ''}
                        {c.flow ? ` · ${c.flow} flow` : ''}
                        {c.cramps ? ` · cramps: ${c.cramps}` : ''}
                      </p>
                      {c.notes && <p className="mt-1 text-sm text-ink-faint">{c.notes}</p>}
                    </div>
                    <div className="flex gap-1">
                      <button className="btn-ghost !p-2" onClick={() => (isDemo ? guard(async () => {}) : setEditing(c))} aria-label={`Edit period starting ${formatDay(c.startDate)}`}><Pencil size={16} /></button>
                      <button className="btn-ghost !p-2 text-rose-600" onClick={() => (isDemo ? guard(async () => {}) : setDeleting(c))} aria-label={`Delete period starting ${formatDay(c.startDate)}`}><Trash2 size={16} /></button>
                    </div>
                  </li>
                ))}
              </ul>
              <Pagination page={page} limit={LIMIT} total={meta.total} onChange={setPage} />
            </section>
          )}
        </>
      )}

      {activeDate && (calendar.data || !calendar.loading) && (
        <DailyLogPanel
          date={activeDate}
          dayInfo={selectedDayInfo}
          initialMood={activeDate === todayISO() ? moodDraft : null}
          onMoodSaved={() => setMoodDraft(null)}
          onClose={() => { setSelectedDate(null); setMoodDraft(null); setParams({}, { replace: true }); }}
          onSaved={() => {
            calendar.reload();
            phases.reload();
          }}
          onNavigate={navigateToDate}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        danger
        busy={busy}
        title="Delete this period?"
        message={deleting ? `The period starting ${formatDay(deleting.startDate)} will be permanently removed and cycle lengths will be recalculated. Mood and pain entries you recorded are kept.` : ''}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
