import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { Field, ErrorState } from '../common/ui';
import { SYMPTOM_LABELS, SEVERITY_LABELS } from '../../utils/labels';
import { nowLocalInput } from '../../utils/format';
import { getErrorMessage } from '../../services/api';

const ratingOptions = (labels) => [1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} — {labels[n]}</option>);
const QUALITY = { 1: 'Very poor', 2: 'Poor', 3: 'Okay', 4: 'Good', 5: 'Very good' };
const STRESS = { 1: 'Very low', 2: 'Low', 3: 'Moderate', 4: 'High', 5: 'Very high' };

export default function SymptomForm({ initial, onSubmit, onCancel }) {
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      category: initial?.category ?? 'fatigue-energy',
      customName: initial?.customName ?? '',
      severity: String(initial?.severity ?? 3),
      recordedAt: initial ? nowLocalInput(new Date(initial.recordedAt)) : nowLocalInput(),
      notes: initial?.notes ?? '',
      sleepQuality: initial?.context?.sleepQuality ? String(initial.context.sleepQuality) : '',
      stressLevel: initial?.context?.stressLevel ? String(initial.context.stressLevel) : '',
    },
  });
  const category = watch('category');

  const submit = async (v) => {
    setError('');
    try {
      await onSubmit({
        category: v.category,
        customName: v.category === 'other' ? v.customName.trim() : '',
        severity: Number(v.severity),
        recordedAt: new Date(v.recordedAt).toISOString(),
        notes: v.notes || '',
        context: {
          sleepQuality: v.sleepQuality ? Number(v.sleepQuality) : null,
          stressLevel: v.stressLevel ? Number(v.stressLevel) : null,
        },
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4" aria-label="Symptom entry">
      {error && <ErrorState message={error} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="sm:col-span-2">
          <legend className="label">Category</legend>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
            {Object.entries(SYMPTOM_LABELS).map(([key, label]) => <label key={key} className="picker">
              <input type="radio" value={key} className="sr-only" {...register('category')} />{label}
            </label>)}
          </div>
        </fieldset>
        {category === 'other' && (
          <Field label="Name this symptom" htmlFor="customName" error={errors.customName?.message}>
            <input id="customName" className="input" maxLength={60} aria-invalid={!!errors.customName}
              {...register('customName', { validate: (v) => v.trim().length > 0 || 'Name your symptom when choosing "Other"' })} />
          </Field>
        )}
        <fieldset className="sm:col-span-2">
          <legend className="label">How strong was it? (self-reported, 1–5)</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {[1, 2, 3, 4, 5].map((n) => <label className="picker" key={n}>
              <input type="radio" className="sr-only" value={n} {...register('severity', { required: 'Choose a severity' })} />
              <span className="font-display text-lg">{n}</span>{SEVERITY_LABELS[n]}
            </label>)}
          </div>
          {errors.severity && <p role="alert" className="field-error">{errors.severity.message}</p>}
        </fieldset>
        <Field label="Date and time" htmlFor="recordedAt" error={errors.recordedAt?.message}>
          <input id="recordedAt" type="datetime-local" max={nowLocalInput()} className="input" aria-invalid={!!errors.recordedAt}
            {...register('recordedAt', {
              required: 'Date and time are required',
              validate: (v) => new Date(v) <= new Date(Date.now() + 5 * 60000) || 'Date and time cannot be in the future',
            })} />
        </Field>
        <Field label="Sleep quality (optional)" htmlFor="sleepQuality">
          <select id="sleepQuality" className="input" {...register('sleepQuality')}>
            <option value="">Not recorded</option>
            {ratingOptions(QUALITY)}
          </select>
        </Field>
        <Field label="Stress level (optional)" htmlFor="stressLevel">
          <select id="stressLevel" className="input" {...register('stressLevel')}>
            <option value="">Not recorded</option>
            {ratingOptions(STRESS)}
          </select>
        </Field>
      </div>
      <Field label="Notes (optional)" htmlFor="sym-notes" error={errors.notes?.message}>
        <textarea id="sym-notes" rows={3} className="input" {...register('notes', { maxLength: { value: 1000, message: 'Notes can be up to 1000 characters' } })} />
      </Field>
      <p className="hint">These are your own observations, not clinical measurements.</p>
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
        <button className="btn-primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" size={16} aria-hidden />}
          {initial ? 'Save changes' : 'Save symptom'}
        </button>
      </div>
    </form>
  );
}
