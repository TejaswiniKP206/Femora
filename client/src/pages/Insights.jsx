import { formatDay } from '../utils/format';
import { useState } from 'react';
import { LineChart as LineIcon } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { EmptyState, ErrorState, Notice, PageHeader, Spinner, StatTile } from '../components/common/ui';
import { CycleLengthChart, MonthlyMoodTrendChart, MoodByPhaseChart, MoodDistributionChart, PainPerCycleChart, PainTrendChart, PeriodLengthChart, SeverityTrendChart, SymptomFrequencyChart } from '../components/tracking/Charts';
import { SYMPTOM_LABELS } from '../utils/labels';
import { MOOD_META } from '../utils/cyclePhases';
import MoodIllustration from '../components/illustrations/MoodIllustration';

const CYCLE_RANGES = [[3, '3 months'], [6, '6 months'], [12, '12 months'], [24, '2 years']];
const SYMPTOM_RANGES = [[30, '30 days'], [90, '90 days'], [180, '6 months'], [365, '1 year']];
const MOOD_RANGES = [[30, '30 days'], [90, '90 days'], [180, '6 months'], [365, '1 year']];

export default function Insights() {
  const [months, setMonths] = useState(12);
  const [days, setDays] = useState(90);
  const [moodDays, setMoodDays] = useState(90);
  const cycles = useFetch('/insights/cycles', { months });
  const symptoms = useFetch('/insights/symptoms', { days });
  const moods = useFetch('/insights/moods', { days: moodDays });
  const pain = useFetch('/insights/pain', { days: 365 });
  const [selected, setSelected] = useState(null);

  const sd = symptoms.data;
  const cats = sd ? sd.frequency.map((f) => f.category) : [];
  const shown = selected ?? cats.slice(0, 3);

  const toggle = (c) => setSelected(shown.includes(c) ? shown.filter((x) => x !== c) : [...shown, c]);

  return (
    <>
      <PageHeader illustrated eyebrow="Insights & trends" title="Your Body, Your Patterns" description="Little by little, your daily check-ins help you understand your cycle, moods and wellness patterns." />

      <section aria-labelledby="ic" className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="ic" className="font-display text-2xl">Your cycle at a glance</h2>
          <label className="flex items-center gap-2 text-sm">Range
            <select className="input !w-auto" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              {CYCLE_RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        {cycles.loading && <Spinner />}
        {cycles.error && <ErrorState message={cycles.error} onRetry={cycles.reload} />}
        {cycles.data && (cycles.data.cycles.length === 0 ? (
          <EmptyState icon={LineIcon} title="No periods recorded in this range">Try a longer range, or log a period in the Cycle Tracker.</EmptyState>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatTile label="Average cycle" value={cycles.data.stats.averageCycleLengthDays ?? '—'} sub="days (all history)" />
              <StatTile label="Shortest" value={cycles.data.stats.shortestCycleDays ?? '—'} />
              <StatTile label="Longest" value={cycles.data.stats.longestCycleDays ?? '—'} />
              <StatTile label="Cycle variability" value={cycles.data.stats.variationDays ?? '—'} sub="days between shortest and longest" />
            </div>
            {cycles.data.stats.observations.length > 0 && <Notice tone="calm" title="Something we’ve noticed">{cycles.data.stats.observations.map((o) => <p key={o} className="mb-1">{o}</p>)}</Notice>}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="journal-chart">
                <h3 className="mb-2 font-display text-lg">Menstrual cycle patterns</h3>
                {cycles.data.lengthSeries.length ? <CycleLengthChart data={cycles.data.lengthSeries} /> : <p className="text-sm text-ink-soft">Needs two or more recorded period starts.</p>}
              </div>
              <div className="journal-chart">
                <h3 className="mb-2 font-display text-lg">Period duration</h3>
                {cycles.data.periodSeries.length ? <PeriodLengthChart data={cycles.data.periodSeries} /> : <p className="text-sm text-ink-soft">Record end dates to see how long your periods last.</p>}
              </div>
            </div>
          </div>
        ))}
      </section>

      <section aria-labelledby="im" className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="im" className="font-display text-2xl">Your mood patterns</h2>
          <label className="flex items-center gap-2 text-sm">Range
            <select className="input !w-auto" value={moodDays} onChange={(e) => setMoodDays(Number(e.target.value))}>
              {MOOD_RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        {moods.loading && <Spinner />}
        {moods.error && <ErrorState message={moods.error} onRetry={moods.reload} />}
        {moods.data && (moods.data.totalEntries === 0 ? (
          <EmptyState icon={LineIcon} title="No moods recorded in this range">Open any date on the cycle calendar to record how you felt.</EmptyState>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatTile label="Days recorded" value={moods.data.totalEntries} />
              <StatTile label="Most frequent mood" value={moods.data.mostFrequentMood ? (
                <span className="inline-flex items-center gap-2">
                  <MoodIllustration mood={moods.data.mostFrequentMood} size={26} />
                  {MOOD_META[moods.data.mostFrequentMood]?.label ?? moods.data.mostFrequentMood}
                </span>
              ) : '—'} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="journal-chart">
                <h3 className="mb-2 font-display text-lg">Mood distribution</h3>
                <MoodDistributionChart data={moods.data.distribution} />
              </div>
              <div className="journal-chart">
                <h3 className="mb-2 font-display text-lg">Mood by cycle phase</h3>
                <MoodByPhaseChart phaseDistribution={moods.data.phaseDistribution} />
                <p className="mt-2 text-xs text-ink-faint">Phases beyond menstruation are estimated when history is sufficient. Days without a mood record are not counted.</p>
              </div>
            </div>
            <div className="journal-chart">
              <h3 className="mb-2 font-display text-lg">Mood through the months</h3>
              <MonthlyMoodTrendChart data={moods.data.monthly} />
              <p className="mt-2 text-xs text-ink-faint">Each line counts the days you recorded that mood in each month.</p>
            </div>
            <Notice>{moods.data.note}</Notice>
          </div>
        ))}
      </section>

      <section aria-labelledby="ip" className="mb-10">
        <h2 id="ip" className="mb-3 font-display text-2xl">Menstrual pain patterns</h2>
        {pain.loading && <Spinner />}
        {pain.error && <ErrorState message={pain.error} onRetry={pain.reload} />}
        {pain.data && (pain.data.totalEntries === 0 ? (
          <EmptyState icon={LineIcon} title="No pain recorded yet">Record pain on days within a recorded period using the cycle calendar.</EmptyState>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatTile label="Days recorded" value={pain.data.totalEntries} />
              <StatTile label="Average pain" value={pain.data.averageIntensity ?? '—'} sub="out of 10 (recorded days only)" />
              <StatTile label="Highest pain" value={pain.data.maxIntensity ?? '—'} sub="out of 10" />
              <StatTile label="Lowest pain" value={pain.data.minIntensity ?? '—'} sub="out of 10" />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="journal-chart">
                <h3 className="mb-2 font-display text-lg">Pain intensity over time</h3>
                <PainTrendChart data={pain.data.trend} />
              </div>
              <div className="journal-chart">
                <h3 className="mb-2 font-display text-lg">Average pain per recorded cycle</h3>
                <PainPerCycleChart data={pain.data.perCycle} />
              </div>
            </div>
            <Notice>{pain.data.note}</Notice>
          </div>
        ))}
      </section>

      <section aria-labelledby="is">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="is" className="font-display text-2xl">Self-reported symptoms</h2>
          <label className="flex items-center gap-2 text-sm">Range
            <select className="input !w-auto" value={days} onChange={(e) => { setDays(Number(e.target.value)); setSelected(null); }}>
              {SYMPTOM_RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        {symptoms.loading && <Spinner />}
        {symptoms.error && <ErrorState message={symptoms.error} onRetry={symptoms.reload} />}
        {sd && (sd.totalEntries === 0 ? (
          <EmptyState icon={LineIcon} title="No symptoms logged in this range">Log symptoms in the Symptom Tracker to see frequency and severity trends.</EmptyState>
        ) : (
          <div className="space-y-4">
            <div className="journal-chart">
              <h3 className="mb-2 font-display text-lg">How often each symptom was logged</h3>
              <SymptomFrequencyChart data={sd.frequency} />
            </div>
            <div className="journal-chart">
              <h3 className="mb-1 font-medium">Weekly average severity</h3>
              <p className="mb-3 text-xs text-ink-faint">Dashed vertical lines mark weeks in which you recorded a period start.</p>
              <fieldset className="mb-3 flex flex-wrap gap-2">
                <legend className="sr-only">Symptoms to plot</legend>
                {cats.map((c) => (
                  <label key={c} className={`cursor-pointer rounded-full border px-3 focus-within:ring-2 focus-within:ring-lavender-500 py-1 text-xs ${shown.includes(c) ? 'border-lavender-500 bg-surface-blush text-lavender-700' : 'border-line text-ink-soft'}`}>
                    <input type="checkbox" className="sr-only" checked={shown.includes(c)} onChange={() => toggle(c)} />
                    {SYMPTOM_LABELS[c]}
                  </label>
                ))}
              </fieldset>
              <SeverityTrendChart rows={sd.weeklySeverity} categories={shown} periodStarts={sd.periodStarts} />
            </div>
            <Notice>{sd.note} Many things — sleep, stress, illness, changes in routine — can affect how you feel.</Notice>
          </div>
        ))}
      </section>
      {!!cycles.data?.cycles.length && <section className="mt-10" aria-labelledby="cycle-months">
        <h2 id="cycle-months" className="journal-title mb-4">Your cycle through the months</h2>
        <ul className="flex flex-wrap gap-2" aria-label="Recorded period start dates">
          {cycles.data.cycles.map((cycle) => <li key={cycle.startDate} className="chip !px-3 !py-2">{formatDay(cycle.startDate)}</li>)}
        </ul>
      </section>}
    </>
  );
}
