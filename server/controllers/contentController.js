import { Recommendation } from '../models/Recommendation.js';
import { UserRecommendation } from '../models/UserRecommendation.js';
import { EducationalResource, RESOURCE_CATEGORIES } from '../models/EducationalResource.js';
import { Bookmark } from '../models/Bookmark.js';
import { TelehealthProvider } from '../models/TelehealthProvider.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/AppError.js';
import { escapeRegex } from '../utils/sanitize.js';
import { parseDay, toDay } from '../utils/dates.js';
import { matchAll } from '../services/recommendationEngine.js';

const GENERAL_NOTE =
  'These are general educational wellness suggestions based on the preferences you chose. They are not medical advice, not a treatment plan, and are not clinically personalised.';

// ---------------- recommendations ----------------
export const listRecommendations = asyncHandler(async (req, res) => {
  const [recs, states] = await Promise.all([
    Recommendation.find({ active: true }),
    UserRecommendation.find({ user: req.user._id }),
  ]);
  const state = new Map(states.map((s) => [String(s.recommendation), s.status]));
  const items = matchAll(recs, req.user.wellness)
    .filter((r) => state.get(r.id) !== 'dismissed')
    .map((r) => ({ ...r, saved: state.get(r.id) === 'saved' }));
  res.json({ success: true, data: { recommendations: items, note: GENERAL_NOTE, dismissedCount: [...state.values()].filter((v) => v === 'dismissed').length } });
});

export const myRecommendations = asyncHandler(async (req, res) => {
  const saved = await UserRecommendation.find({ user: req.user._id, status: 'saved' })
    .populate('recommendation')
    .sort({ updatedAt: -1 });
  res.json({
    success: true,
    data: {
      recommendations: saved
        .filter((s) => s.recommendation?.active)
        .map((s) => ({
          id: String(s.recommendation._id),
          category: s.recommendation.category,
          title: s.recommendation.title,
          description: s.recommendation.description,
          reason: s.reason,
          source: s.recommendation.source,
          reviewDate: s.recommendation.reviewDate,
          disclaimer: s.recommendation.disclaimer,
          saved: true,
        })),
      note: GENERAL_NOTE,
    },
  });
});

const setStatus = (status) =>
  asyncHandler(async (req, res) => {
    const rec = await Recommendation.findOne({ _id: req.valid.params.id, active: true });
    if (!rec) throw notFound('Recommendation not found.');
    const match = matchAll([rec], req.user.wellness)[0];
    await UserRecommendation.findOneAndUpdate(
      { user: req.user._id, recommendation: rec._id },
      { $set: { status, recommendationKey: rec.key, reason: match?.reason ?? 'Saved from the recommendations library.' } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ success: true, data: { id: String(rec._id), status } });
  });

export const saveRecommendation = setStatus('saved');
export const dismissRecommendation = setStatus('dismissed');

export const clearRecommendationState = asyncHandler(async (req, res) => {
  await UserRecommendation.deleteOne({ user: req.user._id, recommendation: req.valid.params.id });
  res.json({ success: true, data: { id: req.valid.params.id, status: null } });
});

// ---------------- resources ----------------
const serializeResource = (r, bookmarked, full = false) => ({
  id: String(r._id),
  slug: r.slug,
  title: r.title,
  summary: r.summary,
  ...(full && { content: r.content }),
  category: r.category,
  tags: r.tags,
  sourceName: r.sourceName,
  sourceUrl: r.sourceUrl,
  publishedDate: toDay(r.publishedDate),
  reviewDate: toDay(r.reviewDate),
  bookmarked,
});

async function bookmarkedSet(user, ids) {
  if (!user) return new Set();
  const rows = await Bookmark.find({ user: user._id, resource: { $in: ids } });
  return new Set(rows.map((b) => String(b.resource)));
}

export const listResources = asyncHandler(async (req, res) => {
  const { q, category, page, limit } = req.valid.query;
  const filter = {};
  if (category) filter.category = category;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { summary: rx }, { tags: rx }];
  }
  const [rows, total] = await Promise.all([
    EducationalResource.find(filter).sort({ category: 1, title: 1 }).skip((page - 1) * limit).limit(limit),
    EducationalResource.countDocuments(filter),
  ]);
  const marked = await bookmarkedSet(req.user, rows.map((r) => r._id));
  res.json({
    success: true,
    data: { resources: rows.map((r) => serializeResource(r, marked.has(String(r._id)))) },
    meta: { page, limit, total },
  });
});

export const resourceCategories = asyncHandler(async (_req, res) => {
  const counts = await EducationalResource.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [c._id, c.count]));
  res.json({ success: true, data: { categories: RESOURCE_CATEGORIES.map((c) => ({ ...c, count: map.get(c.id) || 0 })) } });
});

export const getResource = asyncHandler(async (req, res) => {
  const r = await EducationalResource.findById(req.valid.params.id);
  if (!r) throw notFound('Resource not found.');
  const marked = await bookmarkedSet(req.user, [r._id]);
  res.json({ success: true, data: { resource: serializeResource(r, marked.has(String(r._id)), true) } });
});

export const myBookmarks = asyncHandler(async (req, res) => {
  const rows = await Bookmark.find({ user: req.user._id }).populate('resource').sort({ createdAt: -1 });
  res.json({
    success: true,
    data: { resources: rows.filter((b) => b.resource).map((b) => serializeResource(b.resource, true)) },
  });
});

export const addBookmark = asyncHandler(async (req, res) => {
  const r = await EducationalResource.exists({ _id: req.valid.params.id });
  if (!r) throw notFound('Resource not found.');
  await Bookmark.updateOne({ user: req.user._id, resource: req.valid.params.id }, {}, { upsert: true });
  res.status(201).json({ success: true, data: { bookmarked: true } });
});

export const removeBookmark = asyncHandler(async (req, res) => {
  await Bookmark.deleteOne({ user: req.user._id, resource: req.valid.params.id });
  res.json({ success: true, data: { bookmarked: false } });
});

// ---------------- telehealth ----------------
export const listProviders = asyncHandler(async (_req, res) => {
  const rows = await TelehealthProvider.find({ verificationStatus: 'verified' }).sort({ name: 1 });
  res.json({
    success: true,
    data: {
      configured: rows.length > 0,
      providers: rows.map((p) => ({
        id: String(p._id),
        name: p.name,
        specialty: p.specialty,
        description: p.description,
        bookingUrl: p.bookingUrl,
        lastVerifiedAt: toDay(p.lastVerifiedAt),
      })),
      notice:
        'Providers listed here are external services that are not operated by Femora. Booking and consultations happen on the provider’s own site.',
    },
  });
});

export const createProvider = asyncHandler(async (req, res) => {
  const b = req.valid.body;
  const verified = b.verificationStatus === 'verified';
  const p = await TelehealthProvider.create({
    ...b,
    lastVerifiedAt: verified ? (b.lastVerifiedAt ? parseDay(b.lastVerifiedAt) : new Date()) : null,
  });
  res.status(201).json({ success: true, data: { id: String(p._id) } });
});

export const deleteProvider = asyncHandler(async (req, res) => {
  const r = await TelehealthProvider.deleteOne({ _id: req.valid.params.id });
  if (!r.deletedCount) throw notFound('Provider not found.');
  res.json({ success: true, data: { message: 'Provider removed.' } });
});
