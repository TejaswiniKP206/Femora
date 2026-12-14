import mongoose from 'mongoose';

export const MOODS = [
  'happy',
  'energetic',
  'calm',
  'neutral',
  'anxious',
  'irritable',
  'sad',
  'stressed',
  'tired',
  'low-mood',
];

const dailyMoodSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Stored at UTC midnight so one document = one calendar day per user.
    date: { type: Date, required: true },
    mood: { type: String, enum: MOODS, required: true },
    notes: { type: String, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

dailyMoodSchema.index({ user: 1, date: 1 }, { unique: true });
dailyMoodSchema.index({ user: 1, date: -1 });

export const DailyMood = mongoose.model('DailyMood', dailyMoodSchema);
