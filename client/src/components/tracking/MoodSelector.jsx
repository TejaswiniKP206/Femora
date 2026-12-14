import { MOODS } from '../../utils/cyclePhases';
import MoodIllustration from '../illustrations/MoodIllustration';

export default function MoodSelector({ value, onChange, disabled = false }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="label">How did you feel?</legend>
      <div className="grid grid-cols-3 gap-2 min-[420px]:grid-cols-5" role="group" aria-label="Mood">
        {MOODS.map((m) => {
          const selected = value === m.value;
          return (
            <button
              key={m.value}
              type="button"
              aria-pressed={selected}
              aria-label={`${m.label} mood`}
              onClick={() => onChange(selected ? null : m.value)}
              className="picker"
            >
              <MoodIllustration mood={m.value} size={30} />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>
      {value && <p className="mt-2 text-xs text-ink-soft">Selected: {MOODS.find((m) => m.value === value)?.label}</p>}
    </fieldset>
  );
}
