import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { ACTIVITY_OPTIONS, DIET_OPTIONS, EXERCISE_OPTIONS, GOAL_OPTIONS, INTEREST_OPTIONS } from '../../utils/labels';
import { ErrorState, Field } from '../common/ui';
import { getErrorMessage } from '../../services/api';

function Checks({ legend, name, options, register }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <label key={v} className="flex cursor-pointer items-center gap-2 rounded-full border border-ink/20 px-3 py-1.5 text-sm has-[:checked]:border-lavender-500 has-[:checked]:bg-surface-blush">
            <input type="checkbox" value={v} className="accent-lavender-600" {...register(name)} />
            {l}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function PreferencesForm({ wellness, onSubmit }) {
  const [error, setError] = useState('');
  const w = wellness || {};
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      dietary: w.dietary || 'no-preference',
      allergies: (w.allergies || []).join(', '),
      activityLevel: w.activityLevel || '',
      exerciseTypes: w.exerciseTypes || [],
      sleepHoursTypical: w.sleepHoursTypical ?? '',
      sleepDifficulty: !!w.sleepDifficulty,
      goals: w.goals || [],
      interests: w.interests || [],
    },
  });

  const submit = async (v) => {
    setError('');
    try {
      await onSubmit({
        dietary: v.dietary,
        allergies: v.allergies.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15),
        activityLevel: v.activityLevel || null,
        exerciseTypes: [].concat(v.exerciseTypes || []),
        sleepHoursTypical: v.sleepHoursTypical === '' ? null : Number(v.sleepHoursTypical),
        sleepDifficulty: v.sleepDifficulty,
        goals: [].concat(v.goals || []),
        interests: [].concat(v.interests || []),
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-6" aria-label="Lifestyle preferences">
      {error && <ErrorState message={error} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Food preference" htmlFor="dietary">
          <select id="dietary" className="input" {...register('dietary')}>{DIET_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </Field>
        <Field label="Allergies or restrictions (optional)" htmlFor="allergies" hint="Separate with commas, e.g. peanuts, dairy. Used only to hide conflicting suggestions.">
          <input id="allergies" className="input" {...register('allergies')} />
        </Field>
        <Field label="Typical activity level" htmlFor="activityLevel">
          <select id="activityLevel" className="input" {...register('activityLevel')}>
            <option value="">Prefer not to say</option>
            {ACTIVITY_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="Typical hours of sleep (optional)" htmlFor="sleepHoursTypical" error={errors.sleepHoursTypical?.message}>
          <input id="sleepHoursTypical" type="number" step="0.5" className="input" aria-invalid={!!errors.sleepHoursTypical}
            {...register('sleepHoursTypical', { min: { value: 0, message: 'Must be 0 or more' }, max: { value: 24, message: 'Must be 24 or fewer' } })} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-lavender-600" {...register('sleepDifficulty')} />
        I find it hard to keep a regular sleep routine
      </label>
      <Checks legend="Exercise you enjoy" name="exerciseTypes" options={EXERCISE_OPTIONS} register={register} />
      <Checks legend="Wellness goals" name="goals" options={GOAL_OPTIONS} register={register} />
      <Checks legend="Topics you want to learn about" name="interests" options={INTEREST_OPTIONS} register={register} />
      <p className="hint">All fields are optional. Preferences are private and only used to choose which general suggestions and resources we show you.</p>
      <button className="btn-primary" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" size={16} aria-hidden />} Save preferences
      </button>
    </form>
  );
}
