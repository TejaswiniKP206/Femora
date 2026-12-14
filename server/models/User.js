import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

export const DIETS = ['no-preference', 'vegetarian', 'vegan', 'non-vegetarian'];
export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'active'];
export const GOALS = ['balanced-nutrition', 'physical-activity', 'sleep', 'stress', 'habits'];
export const INTERESTS = [
  'understanding-pcos',
  'menstrual-health',
  'nutrition',
  'physical-activity',
  'mental-wellbeing',
  'seeking-care',
];
export const EXERCISE_TYPES = ['walking', 'yoga', 'strength', 'cycling', 'swimming', 'dance', 'running', 'home-workouts'];

const wellnessSchema = new mongoose.Schema(
  {
    dietary: { type: String, enum: DIETS, default: 'no-preference' },
    allergies: { type: [String], default: [] },
    activityLevel: { type: String, enum: [...ACTIVITY_LEVELS, null], default: null },
    exerciseTypes: { type: [String], default: [] },
    sleepHoursTypical: { type: Number, min: 0, max: 24, default: null },
    sleepDifficulty: { type: Boolean, default: false },
    goals: { type: [String], default: [] },
    interests: { type: [String], default: [] },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    displayName: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    dateOfBirth: { type: Date, default: null },
    wellness: { type: wellnessSchema, default: () => ({}) },
    role: { type: String, enum: ['user', 'moderator', 'admin'], default: 'user' },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    consent: {
      privacyAcceptedAt: { type: Date, required: true },
      termsAcceptedAt: { type: Date, required: true },
      policyVersion: { type: String, required: true },
    },
    // Incrementing invalidates every outstanding refresh token for this user.
    tokenVersion: { type: Number, default: 0, select: true },
  },
  { timestamps: true }
);

// Cost 12 in real environments; a low cost under test only to keep the suite fast.
userSchema.statics.hashPassword = (plain) => bcrypt.hash(plain, env.isTest ? 4 : 12);

userSchema.methods.verifyPassword = async function verifyPassword(plain) {
  const doc = this.passwordHash ? this : await this.constructor.findById(this._id).select('+passwordHash');
  return bcrypt.compare(plain, doc.passwordHash);
};

/** Safe, client-facing representation — never includes hash, tokenVersion or consent internals. */
userSchema.methods.toPublic = function toPublic() {
  return {
    id: String(this._id),
    displayName: this.displayName,
    email: this.email,
    dateOfBirth: this.dateOfBirth ? this.dateOfBirth.toISOString().slice(0, 10) : null,
    wellness: this.wellness,
    role: this.role,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
