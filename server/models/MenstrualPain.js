import mongoose from 'mongoose';

const menstrualPainSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Stored at UTC midnight so one document = one calendar day per user.
    date: { type: Date, required: true },
    // Self-reported intensity: 1 (very mild) to 10 (very severe).
    intensity: { type: Number, required: true, min: 1, max: 10, validate: Number.isInteger },
    notes: { type: String, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

menstrualPainSchema.index({ user: 1, date: 1 }, { unique: true });
menstrualPainSchema.index({ user: 1, date: -1 });

export const MenstrualPain = mongoose.model('MenstrualPain', menstrualPainSchema);
