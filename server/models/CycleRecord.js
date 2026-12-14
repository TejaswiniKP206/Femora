import mongoose from 'mongoose';

export const FLOWS = ['spotting', 'light', 'medium', 'heavy'];
export const CRAMPS = ['none', 'mild', 'moderate', 'severe'];

const cycleSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    flow: { type: String, enum: [...FLOWS, null], default: null },
    cramps: { type: String, enum: [...CRAMPS, null], default: null },
    notes: { type: String, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

cycleSchema.index({ user: 1, startDate: -1 });
cycleSchema.index({ user: 1, startDate: 1 }, { unique: true });

export const CycleRecord = mongoose.model('CycleRecord', cycleSchema);
