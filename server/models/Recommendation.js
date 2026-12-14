import mongoose from 'mongoose';

export const REC_CATEGORIES = ['nutrition', 'physical-activity', 'sleep', 'stress', 'habits', 'education'];

const recommendationSchema = new mongoose.Schema(
  {
    // Stable identifier used by seed data so reseeding is idempotent.
    key: { type: String, required: true, unique: true },
    category: { type: String, enum: REC_CATEGORIES, required: true },
    title: { type: String, required: true, maxlength: 140 },
    description: { type: String, required: true, maxlength: 1200 },
    criteria: {
      always: { type: Boolean, default: false },
      diet: { type: [String], default: [] },
      activityLevel: { type: [String], default: [] },
      goals: { type: [String], default: [] },
      sleepDifficulty: { type: Boolean, default: false },
      interests: { type: [String], default: [] },
    },
    // Diets this suggestion is compatible with. Empty = compatible with all.
    dietCompatibility: { type: [String], default: [] },
    // Allergen tags the suggestion mentions, used to exclude it for users with that restriction.
    allergenTags: { type: [String], default: [] },
    source: {
      organization: { type: String, required: true },
      title: { type: String, required: true },
      url: { type: String, required: true },
    },
    reviewDate: { type: Date, required: true },
    disclaimer: {
      type: String,
      default: 'General educational wellness guidance. Not medical advice; speak to a qualified professional about your needs.',
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

recommendationSchema.index({ active: 1, category: 1 });

export const Recommendation = mongoose.model('Recommendation', recommendationSchema);
