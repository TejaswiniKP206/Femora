import mongoose from 'mongoose';

const providerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    specialty: { type: String, required: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 600 },
    bookingUrl: {
      type: String,
      required: true,
      validate: { validator: (v) => /^https:\/\//i.test(v), message: 'bookingUrl must be an https URL' },
    },
    verificationStatus: { type: String, enum: ['unverified', 'verified'], default: 'unverified' },
    lastVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
providerSchema.index({ verificationStatus: 1, name: 1 });

export const TelehealthProvider = mongoose.model('TelehealthProvider', providerSchema);
