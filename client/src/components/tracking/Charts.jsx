import { Bar, BarChart, Cell, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CATEGORY_COLORS, SYMPTOM_LABELS } from '../../utils/labels';
import { formatShortDay } from '../../utils/format';
import { MOOD_COLORS, MOOD_META, PHASE_COLORS, PHASE_LABELS } from '../../utils/cyclePhases';

const axis = { fontSize: 12, fill: '#695a57' };
const grid = 'rgba(115, 91, 86, 0.12)';
const tooltipStyle = { backgroundColor: '#FFFEFC', border: '1px solid rgba(115, 91, 86, 0.12)', borderRadius: 14, color: '#514343', fontSize: 12, whiteSpace: 'normal' };

export function CycleLengthChart({ data }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Line chart of recorded cycle lengths in days">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
          <XAxis axisLine={false} tickLine={false} dataKey="startDate" tickFormatter={formatShortDay} tick={axis} minTickGap={24} />
          <YAxis axisLine={false} tickLine={false} tick={axis} allowDecimals={false} domain={[0, (max) => Math.max(40, max + 5)]} label={{ value: 'Days', angle: -90, position: 'insideLeft', style: axis, offset: 18 }} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={formatShortDay} formatter={(v) => [`${v} days`, 'Cycle length']} />
          <Line isAnimationActive={false} type="monotone" dataKey="cycleLengthDays" stroke="#80678e" strokeWidth={2} dot={{ r: 3 }} name="Cycle length" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PeriodLengthChart({ data }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Bar chart of period duration in days">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
          <XAxis axisLine={false} tickLine={false} dataKey="startDate" tickFormatter={formatShortDay} tick={axis} minTickGap={24} />
          <YAxis axisLine={false} tickLine={false} tick={axis} allowDecimals={false} domain={[0, (max) => Math.max(7, max + 1)]} label={{ value: 'Days', angle: -90, position: 'insideLeft', style: axis, offset: 18 }} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={formatShortDay} formatter={(v) => [`${v} days`, 'Period duration']} />
          <Bar isAnimationActive={false} dataKey="periodDays" fill="#D99BAF" radius={[8, 8, 0, 0]} name="Period duration" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SymptomFrequencyChart({ data }) {
  const rows = data.map((d) => ({ ...d, label: SYMPTOM_LABELS[d.category] || d.category }));
  return (
    <div className="w-full" style={{ height: Math.max(180, rows.length * 38 + 40) }} role="img" aria-label="Bar chart of how many times each symptom was logged">
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" horizontal={false} />
          <XAxis axisLine={false} tickLine={false} type="number" tick={axis} allowDecimals={false} label={{ value: 'Entries logged', position: 'insideBottom', offset: -2, style: axis }} />
          <YAxis axisLine={false} tickLine={false} type="category" dataKey="label" tick={axis} width={100} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v, _n, p) => [`${v} (avg. severity ${p.payload.averageSeverity}/5)`, 'Entries']} />
          <Bar isAnimationActive={false} dataKey="count" fill="#9ab49c" radius={[0, 8, 8, 0]} name="Entries" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Weekly average severity per category, with recorded period starts as reference lines. */
export function SeverityTrendChart({ rows, categories, periodStarts = [] }) {
  const weekOf = (d) => {
    const t = new Date(`${d}T00:00:00Z`);
    t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
    return t.toISOString().slice(0, 10);
  };
  const weeks = new Set(rows.map((r) => r.weekStart));
  return (
    <div className="h-72 w-full" role="img" aria-label="Line chart of weekly average symptom severity, with recorded period start dates marked">
      <ResponsiveContainer>
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
          <XAxis axisLine={false} tickLine={false} dataKey="weekStart" tickFormatter={formatShortDay} tick={axis} minTickGap={24} />
          <YAxis axisLine={false} tickLine={false} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={axis} label={{ value: 'Avg. severity (1–5)', angle: -90, position: 'insideLeft', style: axis, offset: 22 }} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => `Week of ${formatShortDay(l)}`} />
          <Legend formatter={(v) => SYMPTOM_LABELS[v] || v} wrapperStyle={{ fontSize: 12 }} />
          {categories.map((c) => (
            <Line isAnimationActive={false} key={c} type="monotone" dataKey={c} name={c} stroke={CATEGORY_COLORS[c] || '#756663'} strokeWidth={2} dot={{ r: 3 }} connectNulls />
          ))}
          {[...new Set(periodStarts.map(weekOf))].filter((w) => weeks.has(w)).map((w) => (
            <ReferenceLine key={w} x={w} stroke="#a4657d" strokeDasharray="4 4" />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MoodDistributionChart({ data }) {
  const rows = (data || []).map((d) => ({ ...d, label: MOOD_META[d.mood]?.label ?? d.mood }));
  if (!rows.length) return <p className="text-sm text-ink-soft">No moods recorded in this range.</p>;
  return (
    <div className="w-full" style={{ height: Math.max(180, rows.length * 38 + 40) }} role="img" aria-label="Bar chart of mood frequency">
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" horizontal={false} />
          <XAxis axisLine={false} tickLine={false} type="number" tick={axis} allowDecimals={false} label={{ value: 'Days recorded', position: 'insideBottom', offset: -2, style: axis }} />
          <YAxis axisLine={false} tickLine={false} type="category" dataKey="label" tick={axis} width={100} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} day${v === 1 ? '' : 's'}`, 'Recorded']} />
          <Bar isAnimationActive={false} dataKey="count" radius={[0, 8, 8, 0]} name="Days recorded">
            {rows.map((r) => (
              <Cell key={r.mood} fill={MOOD_COLORS[r.mood] || '#756663'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MoodByPhaseChart({ phaseDistribution }) {
  const rows = (phaseDistribution || [])
    .filter((p) => p.phase !== 'unknown' && p.total > 0)
    .map((p) => {
      const row = { phase: PHASE_LABELS[p.phase] || p.phase, fill: PHASE_COLORS[p.phase] };
      for (const d of p.distribution || []) row[d.mood] = d.count;
      return row;
    });
  if (!rows.length) return <p className="text-sm text-ink-soft">No mood records with a known phase in this range.</p>;
  const moods = [...new Set(rows.flatMap((r) => Object.keys(r).filter((k) => MOOD_META[k])))];
  return (
    <div className="h-64 w-full" role="img" aria-label="Stacked bar chart of mood distribution by cycle phase">
      <ResponsiveContainer>
        <BarChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
          <XAxis axisLine={false} tickLine={false} dataKey="phase" tick={axis} />
          <YAxis axisLine={false} tickLine={false} tick={axis} allowDecimals={false} label={{ value: 'Days recorded', angle: -90, position: 'insideLeft', style: axis, offset: 18 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend formatter={(v) => MOOD_META[v]?.label || v} wrapperStyle={{ fontSize: 12 }} />
          {moods.map((m) => (
            <Bar isAnimationActive={false} key={m} dataKey={m} stackId="mood" fill={MOOD_COLORS[m] || '#756663'} name={m} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PainTrendChart({ data }) {
  if (!data?.length) return <p className="text-sm text-ink-soft">No pain recorded in this range.</p>;
  return (
    <div className="h-64 w-full" role="img" aria-label="Line chart of menstrual pain intensity over time">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
          <XAxis axisLine={false} tickLine={false} dataKey="date" tickFormatter={formatShortDay} tick={axis} minTickGap={24} />
          <YAxis axisLine={false} tickLine={false} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={axis} label={{ value: 'Pain (1–10)', angle: -90, position: 'insideLeft', style: axis, offset: 22 }} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={formatShortDay} formatter={(v) => [`${v} / 10`, 'Pain intensity']} />
          <Line isAnimationActive={false} type="monotone" dataKey="intensity" stroke="#a4657d" strokeWidth={2} dot={{ r: 3 }} name="Pain intensity" connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PainPerCycleChart({ data }) {
  const rows = (data || []).map((d) => ({ ...d, label: d.cycleStartDate ? formatShortDay(d.cycleStartDate) : 'Outside period' }));
  if (!rows.length) return <p className="text-sm text-ink-soft">No pain recorded in this range.</p>;
  return (
    <div className="h-56 w-full" role="img" aria-label="Bar chart of average menstrual pain per recorded cycle">
      <ResponsiveContainer>
        <BarChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
          <XAxis axisLine={false} tickLine={false} dataKey="label" tick={axis} minTickGap={16} />
          <YAxis axisLine={false} tickLine={false} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={axis} label={{ value: 'Avg. pain (1–10)', angle: -90, position: 'insideLeft', style: axis, offset: 22 }} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v, _n, p) => [`Avg ${v} / 10 (max ${p.payload.max}, ${p.payload.count} day${p.payload.count === 1 ? '' : 's'})`, 'Average pain']} />
          <Bar isAnimationActive={false} dataKey="average" fill="#D99BAF" radius={[8, 8, 0, 0]} name="Average pain" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Monthly mood trend: one line per mood, plotted from the same mood records the
 * distribution chart uses (server-computed `monthly` buckets, no invented data).
 */
export function MonthlyMoodTrendChart({ data }) {
  const rows = (data || []).map((m) => {
    const row = { month: m.month, label: new Date(`${m.month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }), total: m.total };
    for (const d of m.distribution || []) row[d.mood] = d.count;
    return row;
  });
  if (rows.length < 2) return <p className="text-sm text-ink-soft">Monthly trends appear once you have recorded moods across more than one month.</p>;
  const moods = [...new Set(rows.flatMap((r) => Object.keys(r).filter((k) => MOOD_META[k])))];
  return (
    <div className="h-72 w-full" role="img" aria-label="Line chart of monthly mood counts">
      <ResponsiveContainer>
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke={grid} strokeDasharray="2 4" vertical={false} />
          <XAxis axisLine={false} tickLine={false} dataKey="label" tick={axis} />
          <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={axis} label={{ value: 'Days recorded', angle: -90, position: 'insideLeft', style: axis, offset: 18 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend formatter={(v) => MOOD_META[v]?.label || v} wrapperStyle={{ fontSize: 12 }} />
          {moods.map((m) => (
            <Line isAnimationActive={false} key={m} type="monotone" dataKey={m} name={m} stroke={MOOD_COLORS[m] || '#756663'} strokeWidth={2} dot={{ r: 2.5 }} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
