import { Recommendation } from '../models/Recommendation.js';
import { EducationalResource } from '../models/EducationalResource.js';
import { recommendations } from '../data/recommendations.js';
import { resources } from '../data/resources.js';

/** Idempotent upsert of curated reference content (not user data). */
export async function seedReferenceContent() {
  await Recommendation.bulkWrite(
    recommendations.map((r) => ({ updateOne: { filter: { key: r.key }, update: { $set: r }, upsert: true } }))
  );
  await EducationalResource.bulkWrite(
    resources.map((r) => ({ updateOne: { filter: { slug: r.slug }, update: { $set: r }, upsert: true } }))
  );
  return { recommendations: recommendations.length, resources: resources.length };
}
