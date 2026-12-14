import { makeRng, intBetween, pickWeighted, chance } from './random.js';
import { phaseForKey, owningCycle, addDays, iso } from './cycleFixtures.js';

/**
 * Deterministic daily records (mood, menstrual pain, symptoms) for the demo
 * year. Values are shaped by the cycle phase so the charts show believable,
 * interconnected patterns instead of noise. Everything is seeded: the same
 * inputs always produce the same records.
 */

const MOOD_BY_PHASE = {
  menstruation: [['tired', 26], ['sad', 12], ['calm', 14], ['low-mood', 8], ['irritable', 10], ['neutral', 18], ['anxious', 7], ['stressed', 5]],
  follicular: [['happy', 24], ['energetic', 22], ['calm', 20], ['neutral', 16], ['anxious', 8], ['tired', 6], ['stressed', 4]],
  ovulation: [['happy', 26], ['energetic', 20], ['calm', 20], ['neutral', 14], ['irritable', 8], ['anxious', 6], ['stressed', 6]],
  luteal: [['irritable', 18], ['tired', 18], ['anxious', 16], ['stressed', 13], ['neutral', 14], ['sad', 10], ['low-mood', 6], ['calm', 5]],
};

const MOOD_NOTES = {
  happy: ['Good energy today.', 'Walked home in the evening light.'],
  energetic: ['Did a full yoga session before work.', 'Long walk and felt strong.'],
  calm: ['Slow morning, no rush.', 'Quiet evening with a book.'],
  irritable: ['Snappy by the afternoon — probably hormones.', 'Little things bothered me today.'],
  anxious: ['Mind racing about deadlines.', 'Could not settle before bed.'],
  sad: ['Low afternoon, no clear reason.', 'Tearful for no obvious reason.'],
  stressed: ['Work pressure all day.', 'Too many things at once.'],
  tired: ['Drained — short night.', 'Wiped out by 3pm.'],
  'low-mood': ['Heavy day. Glad I logged it.', 'Flat energy and flat mood.'],
};

const SYMPTOM_LIBRARY = [
  { category: 'fatigue-energy', notes: ['Slept 6 hours.', 'Tired after a long day of meetings.'] },
  { category: 'sleep-quality', notes: ['Woke several times.', 'Late screen time again.'] },
  { category: 'cravings-appetite', notes: ['Wanted something sweet after dinner.', 'Snacked more than planned.'] },
  { category: 'acne-skin', notes: ['Breakout along the jawline.', 'Skin felt irritated after a long day.'] },
  { category: 'menstrual-discomfort', notes: ['Cramping eased after a hot water bottle.'] },
  { category: 'mood', notes: ['Mood swings through the day.'] },
];

const SYMPTOM_BY_PHASE = {
  menstruation: [['menstrual-discomfort', 46], ['fatigue-energy', 26], ['acne-skin', 8], ['sleep-quality', 10]],
  follicular: [['acne-skin', 20], ['fatigue-energy', 22], ['sleep-quality', 16], ['cravings-appetite', 10]],
  ovulation: [['acne-skin', 16], ['fatigue-energy', 16], ['sleep-quality', 12], ['cravings-appetite', 12]],
  luteal: [['cravings-appetite', 24], ['mood', 20], ['acne-skin', 14], ['fatigue-energy', 14], ['sleep-quality', 12]],
};

const PAIN_NOTES = {
  heavy: ['Cramps woke me early.', 'Hot water bottle helped.'],
  mid: ['Manageable with a walk.', 'Worse in the morning.'],
  light: ['Very mild today.'],
};

function* eachDay(fromISO, toISO) {
  for (let d = new Date(`${fromISO}T00:00:00Z`); iso(d) <= toISO; d = addDays(d, 1)) {
    yield iso(d);
  }
}

export function buildDailyRecords({ todayISO, cycles, avgLength }) {
  const rng = makeRng(771206);
  const firstStart = cycles[0].startDate;
  const moods = [];
  const pain = [];
  const symptoms = [];

  for (const date of eachDay(firstStart, todayISO)) {
    const daysAgo = Math.round((Date.parse(`${todayISO}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86_400_000);
    const phase = phaseForKey(cycles, date, avgLength);
    const owner = owningCycle(cycles, date);

    // ---- mood ----
    // Daily in the last 120 days, gradually sparser further back.
    const moodChance = daysAgo <= 120 ? 0.94 : daysAgo <= 240 ? 0.62 : 0.38;
    if (chance(rng, moodChance)) {
      const mood = pickWeighted(rng, MOOD_BY_PHASE[phase] || MOOD_BY_PHASE.follicular);
      const noteOptions = MOOD_NOTES[mood] || [];
      moods.push({
        date,
        mood,
        notes: noteOptions.length && chance(rng, 0.34) ? noteOptions[Math.floor(rng() * noteOptions.length)] : '',
      });
    }

    // ---- menstrual pain (recorded period days only) ----
    if (owner && date >= owner.startDate && date <= owner.endDate) {
      const cycleDay = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${owner.startDate}T00:00:00Z`)) / 86_400_000) + 1;
      if (chance(rng, cycleDay === 1 ? 0.9 : 0.62)) {
        const base = cycleDay === 1 ? intBetween(rng, 5, 8) : cycleDay === 2 ? intBetween(rng, 4, 7) : intBetween(rng, 2, 5);
        const band = base >= 6 ? 'heavy' : base >= 4 ? 'mid' : 'light';
        pain.push({
          date,
          intensity: Math.min(10, Math.max(1, base)),
          notes: chance(rng, 0.35) ? PAIN_NOTES[band][Math.floor(rng() * PAIN_NOTES[band].length)] : '',
        });
      }
    }

    // ---- symptoms ----
    // A few per week, clustered around the period and luteal phase. Occasionally
    // two entries land on the same day (e.g. fatigue plus low sleep quality),
    // which is what a real journal looks like.
    const symptomChance = phase === 'menstruation' ? 0.5 : phase === 'luteal' ? 0.36 : 0.22;
    const entriesToday = chance(rng, symptomChance) ? (chance(rng, 0.14) ? 2 : 1) : 0;
    for (let entry = 0; entry < entriesToday; entry += 1) {
      const category = pickWeighted(rng, SYMPTOM_BY_PHASE[phase] || SYMPTOM_BY_PHASE.follicular);
      const severity = phase === 'menstruation' ? intBetween(rng, 2, 4) : intBetween(rng, 1, 4);
      const lib = SYMPTOM_LIBRARY.find((s) => s.category === category) || SYMPTOM_LIBRARY[0];
      symptoms.push({
        category,
        // Spread entries through the day rather than all at midnight.
        recordedAt: new Date(`${date}T${String(intBetween(rng, 8, 21)).padStart(2, '0')}:${String(intBetween(rng, 0, 59)).padStart(2, '0')}:00.000Z`).toISOString(),
        severity,
        notes: chance(rng, 0.4) ? lib.notes[Math.floor(rng() * lib.notes.length)] : '',
        context: {
          sleepQuality: chance(rng, 0.55) ? intBetween(rng, 1, 5) : null,
          stressLevel: chance(rng, 0.55) ? intBetween(rng, 1, 5) : null,
        },
      });
    }
  }

  return {
    moods: moods.sort((a, b) => a.date.localeCompare(b.date)),
    pain: pain.sort((a, b) => a.date.localeCompare(b.date)),
    symptoms: symptoms.sort((a, b) => a.recordedAt.localeCompare(b.recordedAt)),
  };
}
