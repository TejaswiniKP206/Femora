import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { Field, ErrorState } from '../common/ui';
import { todayISO } from '../../utils/format';
import { getErrorMessage } from '../../services/api';

const FLOWS = ['spotting', 'light', 'medium', 'heavy'];
const CRAMPS = ['none', 'mild', 'moderate', 'severe'];

export default function CycleForm({ initial, onSubmit, onCancel }) {
  const [error, setError] = useState('');
  const today = todayISO();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      startDate: initial?.startDate ?? '',
      endDate: initial?.endDate ?? '',
      flow: initial?.flow ?? '',
      cramps: initial?.cramps ?? '',
      notes: initial?.notes ?? '',
    },
  });

  const submit = async (v) => {
    setError('');
    try {
      await onSubmit({
        startDate: v.startDate,
        endDate: v.endDate || null,
        flow: v.flow || null,
        cramps: v.cramps || null,
        notes: v.notes || '',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4" aria-label="Period entry">
      {error && <ErrorState message={error} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Period start date" htmlFor="startDate" error={errors.startDate?.message}>
          <input id="startDate" type="date" max={today} className="input" aria-invalid={!!errors.startDate}
            {...register('startDate', {
              required: 'Start date is required',
              validate: (v) => v <= today || 'Start date cannot be in the future',
            })} />
        </Field>
        <Field label="Period end date" htmlFor="endDate" error={errors.endDate?.message} hint="Leave blank if your period is still ongoing.">
          <input id="endDate" type="date" max={today} className="input" aria-invalid={!!errors.endDate}
            {...register('endDate', {
              validate: (v) => {
                if (!v) return true;
                if (v > today) return 'End date cannot be in the future';
                if (watch('startDate') && v < watch('startDate')) return 'End date cannot be before the start date';
                return true;
              },
            })} />
        </Field>
        <Field label="Flow (optional)" htmlFor="flow">
          <select id="flow" className="input" {...register('flow')}>
            <option value="">Not recorded</option>
            {FLOWS.map((f) => <option key={f} value={f}>{f[0].toUpperCase() + f.slice(1)}</option>)}
          </select>
        </Field>
        <Field label="Cramps (optional)" htmlFor="cramps">
          <select id="cramps" className="input" {...register('cramps')}>
            <option value="">Not recorded</option>
            {CRAMPS.map((f) => <option key={f} value={f}>{f[0].toUpperCase() + f.slice(1)}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Notes (optional)" htmlFor="notes" error={errors.notes?.message}>
        <textarea id="notes" rows={3} className="input" {...register('notes', { maxLength: { value: 1000, message: 'Notes can be up to 1000 characters' } })} />
      </Field>
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
        <button className="btn-primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" size={16} aria-hidden />}
          {initial ? 'Save changes' : 'Save period'}
        </button>
      </div>
    </form>
  );
}
