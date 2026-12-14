import { Link } from 'react-router-dom';
import { todayISO } from '../../utils/format';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Trash2, X } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { demoGet } from '../../services/demoApi';
import { useToast } from '../../context/ToastContext';
import { useDemoGuard } from '../../hooks/useDemoGuard';
import { useAuth } from '../../context/AuthContext';
import { ErrorState, Field } from '../common/ui';
import MoodSelector from './MoodSelector';
import PainIntensityMeter from './PainIntensityMeter';
import { PHASE_COLORS, PHASE_DESCRIPTIONS, PHASE_LABELS } from '../../utils/cyclePhases';
import { formatDay } from '../../utils/format';

const shiftDay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

function statusLabel(dayInfo) {
  if (!dayInfo || !dayInfo.phase) return 'Phase unknown';
  if (dayInfo.status === 'recorded') return 'Recorded';
  if (dayInfo.status === 'ongoing') return 'Recorded (ongoing)';
  if (dayInfo.status === 'predicted' || dayInfo.isPredicted) return 'Predicted';
  return 'Estimated';
}

/**
 * Daily logging panel for a selected calendar date.
 * Props: date, dayInfo (calendar day object), onClose, onSaved, onNavigate(date)
 */
export default function DailyLogPanel({ date, dayInfo, initialMood, onClose, onSaved, onMoodSaved, onNavigate }) {
  const toast = useToast();
  const guard = useDemoGuard();
  const { isDemo } = useAuth();
  const panel = useRef(null);
  const [mood, setMood] = useState(initialMood ?? dayInfo?.moodEntry?.mood ?? null);
  const [moodNotes, setMoodNotes] = useState(dayInfo?.moodEntry?.notes ?? '');
  const [pain, setPain] = useState(dayInfo?.painEntry?.intensity ?? null);
  const [painNotes, setPainNotes] = useState(dayInfo?.painEntry?.notes ?? '');
  const [symptoms, setSymptoms] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isMenstruation = !!dayInfo?.isRecordedMenstruation;
  const isFutureDate = date > todayISO();

  useEffect(() => {
    setMood(initialMood ?? dayInfo?.moodEntry?.mood ?? null);
    setMoodNotes(dayInfo?.moodEntry?.notes ?? '');
    setPain(dayInfo?.painEntry?.intensity ?? null);
    setPainNotes(dayInfo?.painEntry?.notes ?? '');
    setError('');
  }, [date, dayInfo, initialMood]);

  useEffect(() => {
    const dialog = panel.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    let cancelled = false;
    // In demo mode the same query is served from the read-only demo fixtures.
    const request = isDemo
      ? demoGet('/symptoms', { from: date, to: date, limit: 20 })
      : api.get('/symptoms', { params: { from: date, to: date, limit: 20 } });
    request
      .then((res) => {
        if (!cancelled) setSymptoms(res.data.data.symptoms ?? []);
      })
      .catch(() => {
        if (!cancelled) setSymptoms([]);
      });
    return () => {
      cancelled = true;
    };
  }, [date, isDemo]);

  const saveMood = async () => {
    if (!mood) {
      toast.error('Choose a mood first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await guard(async () => {
        await api.post('/moods', { date, mood, notes: moodNotes || '' });
        toast.success('Mood saved.');
        onMoodSaved?.();
        onSaved?.();
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const togglePeriodDay = async () => {
    setBusy(true);
    setError('');
    try {
      const { blocked } = await guard(async () => {
        await api.post('/cycles/toggle-day', { date });
        toast.success(isMenstruation ? 'Period day unmarked.' : 'Period day recorded.');
        onSaved?.();
      });
      if (blocked) return;
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const deleteMood = async () => {
    if (!dayInfo?.moodEntry?.id) return;
    setBusy(true);
    setError('');
    try {
      await guard(async () => {
        await api.delete(`/moods/${dayInfo.moodEntry.id}`);
        toast.success('Mood entry deleted.');
        setMood(null);
        setMoodNotes('');
        onSaved?.();
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const savePain = async () => {
    if (!pain) {
      toast.error('Choose a pain intensity first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await guard(async () => {
        await api.post('/pain', { date, intensity: pain, notes: painNotes || '' });
        toast.success('Pain entry saved.');
        onSaved?.();
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const deletePain = async () => {
    if (!dayInfo?.painEntry?.id) return;
    setBusy(true);
    setError('');
    try {
      await guard(async () => {
        await api.delete(`/pain/${dayInfo.painEntry.id}`);
        toast.success('Pain entry deleted.');
        setPain(null);
        setPainNotes('');
        onSaved?.();
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const phaseColor = dayInfo?.phase ? PHASE_COLORS[dayInfo.phase] : '#e7e4ee';

  return (
    <dialog ref={panel} aria-labelledby="daily-log-title"
      className="fixed inset-x-0 bottom-0 top-auto mx-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-surface text-ink shadow-xl backdrop:bg-ink/40 sm:inset-y-0 sm:m-auto sm:rounded-2xl"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h2 id="daily-log-title" className="font-display text-2xl">{formatDay(date)}</h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              {dayInfo?.cycleDay ? `Cycle day ${dayInfo.cycleDay}` : 'Cycle day unknown'}
              {dayInfo?.phase ? ` · ${PHASE_LABELS[dayInfo.phase]} phase` : ' · Phase unknown'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" className="btn-ghost !p-2" onClick={() => onNavigate(shiftDay(date, -1))} aria-label="Previous day"><ChevronLeft size={18} /></button>
            <button type="button" className="btn-ghost !p-2" onClick={() => onNavigate(shiftDay(date, 1))} aria-label="Next day"><ChevronRight size={18} /></button>
            <button autoFocus type="button" className="btn-ghost !p-2" onClick={onClose} aria-label="Close daily log"><X size={18} /></button>
          </div>
        </div>

        <div className="mb-5 flex items-start gap-3 rounded-xl border border-line p-3" style={{ borderLeft: `4px solid ${phaseColor}` }}>
          <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: phaseColor }} aria-hidden />
          <div className="text-sm">
            <p className="font-medium">
              {dayInfo?.phase ? `${PHASE_LABELS[dayInfo.phase]} phase` : 'No phase estimate for this date'}
              <span className="chip ml-2">{statusLabel(dayInfo)}</span>
              {dayInfo?.isOvulationDay && <span className="chip ml-1">Estimated ovulation day</span>}
              {dayInfo?.isFertileWindow && !dayInfo?.isOvulationDay && <span className="chip ml-1">Estimated fertile window</span>}
            </p>
            <p className="mt-1 text-ink-soft">{dayInfo?.isPredicted ? 'Predicted from your previous cycles. This is an estimate and may vary.' : dayInfo?.phase ? PHASE_DESCRIPTIONS[dayInfo.phase] : 'Record a period to see phase estimates. Missing periods are not treated as proof that a period did not occur.'}</p>
          </div>
        </div>

        {error && <div className="mb-4"><ErrorState message={error} /></div>}

        <div className="space-y-6">
          <section aria-label="Period day">
            <button type="button" className={isMenstruation ? 'btn-secondary' : 'btn-primary'} onClick={togglePeriodDay} disabled={busy || isFutureDate || dayInfo?.isLoading} aria-label={isMenstruation ? `Unmark period day ${formatDay(date)}` : `Mark ${formatDay(date)} as a period day`}>
              {dayInfo?.isLoading ? 'Loading date…' : isMenstruation ? 'Unmark period day' : 'Mark as period'}
            </button>
            {isFutureDate && <p className="mt-1 text-xs text-ink-faint">Future dates cannot be recorded as period days.</p>}
          </section>
          <Link to="/app/symptoms" className="btn-secondary">Open symptom journal</Link>
          {isDemo && (
            <p className="rounded-xl bg-surface-lavender p-3 text-xs text-lavender-700">
              Demo mode: this panel shows the sample entry already recorded for this date. Saving is disabled because the
              demo is read-only — nothing here changes a real account.
            </p>
          )}
          <section aria-labelledby="mood-heading">
            <h3 id="mood-heading" className="mb-2 font-display text-xl">Daily mood</h3>
            <MoodSelector value={mood} onChange={setMood} disabled={busy} />
            <div className="mt-3">
              <Field label="Mood notes (optional)" htmlFor="mood-notes">
                <textarea id="mood-notes" rows={2} className="input" maxLength={1000} value={moodNotes} onChange={(e) => setMoodNotes(e.target.value)} placeholder="Anything you want to remember about this day…" />
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={saveMood} disabled={busy || !mood}>
                {busy && <Loader2 className="animate-spin" size={16} aria-hidden />}
                {dayInfo?.moodEntry ? 'Update mood' : 'Save mood'}
              </button>
              {dayInfo?.moodEntry && (
                <button type="button" className="btn-secondary text-rose-600" onClick={deleteMood} disabled={busy}>
                  <Trash2 size={16} aria-hidden /> Delete mood
                </button>
              )}
            </div>
          </section>

          <section aria-labelledby="pain-heading">
            <h3 id="pain-heading" className="mb-2 font-display text-xl">Menstrual pain</h3>
            {isMenstruation ? (
              <>
                <PainIntensityMeter value={pain} onChange={setPain} disabled={busy} />
                <div className="mt-3">
                  <Field label="Pain notes (optional)" htmlFor="pain-notes">
                    <textarea id="pain-notes" rows={2} className="input" maxLength={1000} value={painNotes} onChange={(e) => setPainNotes(e.target.value)} placeholder="What helped, what made it worse…" />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="btn-primary" onClick={savePain} disabled={busy || !pain}>
                    {busy && <Loader2 className="animate-spin" size={16} aria-hidden />}
                    {dayInfo?.painEntry ? 'Update pain' : 'Save pain'}
                  </button>
                  {dayInfo?.painEntry && (
                    <button type="button" className="btn-secondary text-rose-600" onClick={deletePain} disabled={busy}>
                      <Trash2 size={16} aria-hidden /> Delete pain
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="rounded-xl bg-surface-lavender p-3 text-sm text-ink-soft">
                The menstrual pain meter is available on days within a recorded period. This date is not inside a recorded period, so pain cannot be recorded here. Existing pain history is preserved if period dates change.
              </p>
            )}
          </section>

          <section aria-labelledby="sym-heading">
            <h3 id="sym-heading" className="mb-2 font-display text-xl">Symptoms logged this day</h3>
            {symptoms.length ? (
              <ul className="space-y-1 text-sm text-ink-soft">
                {symptoms.map((s) => (
                  <li key={s.id}>
                    <span className="font-medium text-ink">{s.category === 'other' ? s.customName : s.category.replace(/-/g, ' ')}</span> · severity {s.severity}/5
                    {s.notes && <span className="text-ink-faint"> — {s.notes}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-soft">No symptoms recorded for this date. You can log symptoms in the Symptom Tracker.</p>
            )}
          </section>
        </div>
      </div>
    </dialog>
  );
}
