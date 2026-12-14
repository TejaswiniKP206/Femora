import mongoose from 'mongoose';

const userRecSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recommendation: { type: mongoose.Schema.Types.ObjectId, ref: 'Recommendation', required: true },
    recommendationKey: { type: String, required: true },
    reason: { type: String, default: '' },
    status: { type: String, enum: ['saved', 'dismissed'], required: true },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

userRecSchema.index({ user: 1, recommendation: 1 }, { unique: true });

export const UserRecommendation = mongoose.model('UserRecommendation', userRecSchema);
