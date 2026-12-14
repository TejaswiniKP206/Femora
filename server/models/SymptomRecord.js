import mongoose from 'mongoose';

export const SYMPTOM_CATEGORIES = [
  'acne-skin',
  'fatigue-energy',
  'mood',
  'hair-growth',
  'hair-thinning',
  'menstrual-discomfort',
  'sleep-quality',
  'cravings-appetite',
  'exercise-activity',
  'other',
];

const symptomSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, enum: SYMPTOM_CATEGORIES, required: true },
    customName: { type: String, maxlength: 60, default: '' },
    // Self-reported scale: 1 (very mild) to 5 (very strong).
    severity: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    recordedAt: { type: Date, required: true },
    notes: { type: String, maxlength: 1000, default: '' },
    context: {
      sleepQuality: { type: Number, min: 1, max: 5, default: null },
      stressLevel: { type: Number, min: 1, max: 5, default: null },
    },
  },
  { timestamps: true }
);

symptomSchema.index({ user: 1, recordedAt: -1 });
symptomSchema.index({ user: 1, category: 1, recordedAt: -1 });

export const SymptomRecord = mongoose.model('SymptomRecord', symptomSchema);
