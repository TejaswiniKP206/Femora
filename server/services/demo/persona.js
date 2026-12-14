/**
 * The fictional demo persona. Everything here is invented sample content and is
 * labelled as such throughout the UI — it is never a real person, patient record
 * or testimonial.
 */
export const DEMO_PERSONA = {
  id: 'demo-ananya-sharma',
  displayName: 'Ananya Sharma',
  email: 'demo.ananya@femora.example',
  age: 25,
  bio: 'Sample account · fictional wellness journey',
  role: 'demo',
  wellness: {
    dietary: 'vegetarian',
    allergies: [],
    activityLevel: 'light',
    exerciseTypes: ['walking', 'yoga'],
    sleepHoursTypical: 6.5,
    sleepDifficulty: true,
    goals: ['sleep', 'stress', 'balanced-nutrition'],
    interests: ['understanding-pcos', 'menstrual-health', 'mental-wellbeing'],
  },
};

/** Other fictional community members used in the seeded conversations. */
export const DEMO_MEMBERS = [
  'Mira K.',
  'Priya N.',
  'Sana R.',
  'Devika M.',
  'Ritu B.',
  'Aisha F.',
  'Nisha P.',
];

export const DEMO_DISCLOSURE =
  'Demo mode: every record, profile, post and comment you see is fictional sample content for a hypothetical person. It is not a real patient record or a testimonial, and nothing here is saved.';
