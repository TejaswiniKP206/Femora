import mongoose from 'mongoose';

export const RESOURCE_CATEGORIES = [
  { id: 'understanding-pcos', label: 'Understanding PCOS' },
  { id: 'menstrual-health', label: 'Menstrual health' },
  { id: 'nutrition', label: 'Nutrition and general wellness' },
  { id: 'physical-activity', label: 'Physical activity' },
  { id: 'mental-wellbeing', label: 'Mental well-being' },
  { id: 'faq', label: 'Frequently asked questions' },
  { id: 'seeking-care', label: 'When to seek professional medical care' },
];

const resourceSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true, maxlength: 160 },
    summary: { type: String, required: true, maxlength: 500 },
    // Plain-text overview written for this app; the authoritative content is at sourceUrl.
    content: { type: String, default: '' },
    sourceUrl: { type: String, required: true },
    sourceName: { type: String, required: true },
    category: { type: String, enum: RESOURCE_CATEGORIES.map((c) => c.id), required: true },
    tags: { type: [String], default: [] },
    publishedDate: { type: Date, default: null },
    reviewDate: { type: Date, required: true },
  },
  { timestamps: true }
);

resourceSchema.index({ title: 'text', summary: 'text', tags: 'text' });
resourceSchema.index({ category: 1, title: 1 });

export const EducationalResource = mongoose.model('EducationalResource', resourceSchema);
