import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, BookOpen, CalendarDays, Droplet, NotebookPen, Smile, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import MoodSelector from '../components/tracking/MoodSelector';
import MoodIllustration from '../components/illustrations/MoodIllustration';
import { ErrorState, PageHeader, Spinner, StatTile } from '../components/common/ui';
import { MOOD_META, PHASE_COLORS, PHASE_DESCRIPTIONS, PHASE_LABELS } from '../utils/cyclePhases';
import { SEVERITY_LABELS, SYMPTOM_LABELS } from '../utils/labels';
import { formatDay, formatDateTime, todayISO } from '../utils/format';

export default function Dashboard() {
  const { user, isDemo } = useAuth();
  const { data, loading, error, reload } = useFetch('/dashboard/summary');
  const today = todayISO();
  const checkIn = '/app/cycles?check-in=today';
  const [draftMood, setDraftMood] = useState(null);
  const phase = data?.phaseModel?.currentPhase;
  const current = data?.phaseModel?.currentCycle;
  const next = data?.phaseModel?.nextPeriod?.startDate ?? data?.cycleStats.estimate?.nextPeriodStartDate;
  const phases = data?.phaseModel?.phases ?? [];
  const recent = data?.recentSymptoms ?? [];
  const mood = MOOD_META[data?.moodStats?.mostFrequentMood];

  return (
    <>
      <PageHeader
        illustrated
        eyebrow={isDemo ? 'Sample wellness journey · demo account' : 'Your personal wellness journal'}
        title={isDemo ? `Hello, ${user.displayName.split(' ')[0]}` : `Hello, ${user.displayName}`}
        description={
          isDemo
            ? 'A fictional 12-month PCOS wellness journey, fully populated so you can explore every part of Femora. Everything is sample content and nothing is saved.'
            : 'Let’s check in with how you’re feeling today. This is a little space for you and your wellbeing.'
        }
      />
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      <div className="grid items-start gap-5 xl:grid-cols-[1.2fr_1fr]">
        <section className="card" aria-labelledby="home-cycle">
          <p className="eyebrow mb-3 flex items-center gap-2"><CalendarDays size={15} aria-hidden /> The cycle journal</p>
          <h2 id="home-cycle" className="font-display text-3xl">{current ? `Cycle day ${current.cycleDay}` : 'Get to know your cycle'}</h2>
          {phase?.phase ? (
            <>
              <p className="my-3"><span className="chip !text-ink" style={{ backgroundColor: PHASE_COLORS[phase.phase] }}>{PHASE_LABELS[phase.phase]} · {phase.phase === 'menstruation' ? 'Recorded' : 'Estimated'}</span></p>
              <p className="text-sm text-ink-soft">{PHASE_DESCRIPTIONS[phase.phase]}</p>
            </>
          ) : data && <p className="mt-3 text-sm text-ink-soft">{current ? 'There isn’t enough history to show today’s phase.' : 'Nothing to show yet. Record a period start to begin seeing your cycle here.'}</p>}
          <ol className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Cycle phases in order">
            {Object.entries(PHASE_LABELS).map(([key, label]) => <li key={key} aria-current={key === phase?.phase ? 'step' : undefined} className="text-xs text-ink-soft">
              <span className={`mb-2 block h-2 rounded-full ${key === phase?.phase ? 'ring-1 ring-ink ring-offset-2' : ''}`} style={{ backgroundColor: PHASE_COLORS[key] }} />
              <span className={key === phase?.phase ? 'font-bold text-ink' : ''}>{label}</span>
              {phases.find((p) => p.key === key)?.durationDays ? <span className="mt-1 block">{phases.find((p) => p.key === key).durationDays} days</span> : null}
            </li>)}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            {next && <p className="text-sm text-ink-soft">Next expected period <strong className="block text-ink">{formatDay(next)}</strong></p>}
            <Link to="/app/cycles" className="btn-primary">Open cycle calendar <ArrowRight size={16} aria-hidden /></Link>
          </div>
        </section>
        <section className="card" aria-labelledby="home-checkin">
          <p className="eyebrow mb-3">Daily check-in · {formatDay(today)}</p>
          <h2 id="home-checkin" className="journal-title">How are you feeling today?</h2>
          <p className="mt-2 text-sm text-ink-soft">No right or wrong answers. Make a note of what feels worth remembering.</p>
          <div className="mt-4"><MoodSelector value={draftMood} onChange={setDraftMood} /></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link className="btn-secondary" to={checkIn} state={draftMood ? { moodDraft: draftMood } : undefined}><Smile size={17} aria-hidden /> {draftMood ? 'Continue check-in' : 'Open mood journal'}</Link>
            <Link className="btn-secondary" to={checkIn}><NotebookPen size={17} aria-hidden /> Add a note</Link>
            <Link className="btn-secondary" to="/app/symptoms?entry=new"><Activity size={17} aria-hidden /> Log a symptom</Link>
            {phase?.phase === 'menstruation' && <Link className="btn-secondary" to={checkIn}><Droplet size={17} aria-hidden /> Record pain</Link>}
          </div>
        </section>
      </div>
      {data?.history && (
        <section className="mt-8" aria-labelledby="home-history">
          <p className="eyebrow mb-2">Your last 12 months</p>
          <h2 id="home-history" className="journal-title mb-4">A year of tracking, at a glance</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Periods recorded" value={data.history.cyclesRecorded} sub={`since ${formatDay(data.history.firstRecordedDate)}`} />
            <StatTile label="Cycle variability" value={data.cycleStats.variationDays ?? '—'} sub={`days (${data.cycleStats.shortestCycleDays}–${data.cycleStats.longestCycleDays} day cycles)`} />
            <StatTile label="Mood check-ins" value={data.history.moodEntries} sub="days recorded" />
            <StatTile label="Symptoms logged" value={data.history.symptomEntries} sub={`${data.history.painEntries} pain entries`} />
          </div>
        </section>
      )}

      {data && <section className="mt-8" aria-labelledby="home-reflect">
        <p className="eyebrow mb-2">From your records</p>
        <h2 id="home-reflect" className="journal-title mb-4">A moment to reflect</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card-sage">
            <h3 className="font-display text-xl">Recent symptoms</h3>
            {recent.length ? <ul className="mt-2 divide-y divide-line">{recent.slice(0, 3).map((x) => <li key={x.id} className="py-2 text-sm">
              {x.category === 'other' ? x.customName : SYMPTOM_LABELS[x.category]} <span className="chip">{SEVERITY_LABELS[x.severity]}</span>
              <p className="text-xs text-ink-soft">{formatDateTime(x.recordedAt)}</p>
            </li>)}</ul> : <p className="mt-2 text-sm text-ink-soft">No recent symptoms</p>}
          </div>
          <div className="card-lavender">
            <h3 className="font-display text-xl">Your mood patterns</h3>
            <p className="mt-2 text-sm text-ink-soft">{mood ? <span className="inline-flex items-center gap-1.5">Most often recorded in the last 90 days: <MoodIllustration mood={data?.moodStats?.mostFrequentMood} size={22} /> <strong>{mood.label}</strong>.</span> : 'Your mood patterns will take shape as you check in.'}</p>
            <Link to="/app/insights" className="btn-ghost mt-2 !px-0"><Sparkles size={16} aria-hidden /> Explore your patterns <ArrowRight size={15} aria-hidden /></Link>
          </div>
        </div>
        {data.resources[0] && <Link to={`/app/learn/${data.resources[0].id}`} className="card mt-4 flex items-center gap-4 hover:border-lavender-500">
          <BookOpen size={22} className="shrink-0 text-lavender-700" aria-hidden />
          <span><span className="eyebrow block">Worth reading</span><span className="font-display text-lg">{data.resources[0].title}</span></span>
        </Link>}
      </section>}
    </>
  );
}
