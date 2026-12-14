import { addDays, toDay, todayUTC } from '../../utils/dates.js';
import { withCycleLengths, computeStats } from '../cycleService.js';
import { matchAll } from '../recommendationEngine.js';
import { buildCycleHistory, averageCycleLength } from './cycleFixtures.js';
import { buildDailyRecords } from './dailyFixtures.js';
import { buildPosts } from './communityFixtures.js';
import { DEMO_PERSONA, DEMO_MEMBERS, DEMO_DISCLOSURE } from './persona.js';
import { recommendations } from '../../data/recommendations.js';
import { resources } from '../../data/resources.js';

/**
 * Deterministic, read-only demo dataset.
 *
 * Architecture notes
 * ------------------
 * - Nothing here touches the database. The demo has no user document, no
 *   session, and no persisted records, so it cannot collide with, read or
 *   modify real accounts.
 * - Every value is derived from seeded fixtures anchored to "today", so the
 *   rolling 12-month window stays valid in future months while remaining
 *   identical between requests (see the `*Fixtures` modules).
 * - Analytics are *not* stored: `withCycleLengths`, `computeStats`,
 *   `computePhaseModel`, `moodAnalytics`, `painAnalytics` and
 *   `symptomAnalytics` are the same functions that power the authenticated
 *   endpoints, so every chart is a derivation of the underlying records.
 */

const DAY_MS = 86_400_000;
const isoDaysAgo = (todayISO, n) => toDay(addDays(new Date(`${todayISO}T00:00:00Z`), -n));

/** Normalise a fixture record into the API shapes the controllers serialise. */
function toCycleRow(c, id) {
  return {
    _id: id,
    startDate: c.startDate,
    endDate: c.endDate,
    periodDays: c.periodDays,
    flow: c.flow,
    cramps: c.cramps,
    notes: c.notes || '',
    createdAt: new Date(`${c.startDate}T09:00:00.000Z`).toISOString(),
  };
}

function moodRow(m, index) {
  return {
    id: `demo-mood-${index}`,
    date: m.date,
    mood: m.mood,
    notes: m.notes || '',
    createdAt: new Date(`${m.date}T20:00:00.000Z`).toISOString(),
    updatedAt: new Date(`${m.date}T20:00:00.000Z`).toISOString(),
    // Kept as a Date for the aggregation helpers, which call toDay().
    _date: new Date(`${m.date}T00:00:00.000Z`),
  };
}

/**
 * Build the whole demo dataset for a reference day (defaults to today, UTC).
 * Cached per reference day because callers hit it on every request.
 */
let cache = { day: null, data: null };

export function getDemoDataset(todayISO = toDay(todayUTC())) {
  if (cache.day === todayISO && cache.data) return cache.data;

  const { cycles: rawCycles } = buildCycleHistory(todayISO);
  const avgLength = averageCycleLength(rawCycles);

  // Cycle rows carry stable ids and are serialised exactly like real records.
  const cycleRows = rawCycles.map((c) => toCycleRow(c, `demo-cycle-${c.index}`));
  const cyclesAsc = withCycleLengths(
    [...cycleRows]
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .map((c) => ({ ...c, startDate: new Date(`${c.startDate}T00:00:00.000Z`), endDate: c.endDate ? new Date(`${c.endDate}T00:00:00.000Z`) : null }))
  );

  const daily = buildDailyRecords({ todayISO, cycles: rawCycles, avgLength });
  const moods = daily.moods.map(moodRow);
  const pains = daily.pain.map((p, i) => ({
    id: `demo-pain-${i}`,
    date: p.date,
    intensity: p.intensity,
    notes: p.notes || '',
    createdAt: new Date(`${p.date}T10:00:00.000Z`).toISOString(),
    updatedAt: new Date(`${p.date}T10:00:00.000Z`).toISOString(),
    _date: new Date(`${p.date}T00:00:00.000Z`),
  }));
  const symptoms = daily.symptoms.map((s, i) => ({
    id: `demo-symptom-${i}`,
    category: s.category,
    customName: '',
    severity: s.severity,
    recordedAt: s.recordedAt,
    notes: s.notes || '',
    context: { sleepQuality: s.context?.sleepQuality ?? null, stressLevel: s.context?.stressLevel ?? null },
    _at: new Date(s.recordedAt),
  }));

  const posts = buildPosts(todayISO);
  const stats = computeStats(cyclesAsc);

  const dataset = {
    today: todayISO,
    profile: buildProfile(todayISO),
    disclosure: DEMO_DISCLOSURE,
    // Raw records (already in API shape)
    cycleRows,
    cyclesAsc,
    moods,
    pains,
    symptoms,
    posts,
    stats,
    recommendations: buildRecommendationItems(),
    resources: buildResourceItems(),
    telehealth: buildProviders(todayISO),
    members: DEMO_MEMBERS,
  };

  cache = { day: todayISO, data: dataset };
  return dataset;
}

function buildProfile(todayISO) {
  const birthYear = Number(todayISO.slice(0, 4)) - DEMO_PERSONA.age;
  return {
    id: DEMO_PERSONA.id,
    displayName: DEMO_PERSONA.displayName,
    email: DEMO_PERSONA.email,
    dateOfBirth: `${birthYear}-04-18`,
    age: DEMO_PERSONA.age,
    wellness: DEMO_PERSONA.wellness,
    role: 'user',
    accountType: 'Demo Account',
    isDemo: true,
    bio: DEMO_PERSONA.bio,
    joinedAt: `${Number(todayISO.slice(0, 4)) - 1}-11-02`,
    context: [
      'Hypothetical user managing PCOS-related symptoms since 2024.',
      'Tracks cycles, mood, symptoms and menstrual pain to prepare for appointments.',
    ],
  };
}

/**
 * Recommendations come from the curated `server/data/recommendations.js`
 * library through the real rule engine, using the demo persona's preferences —
 * nothing is invented here.
 */
function buildRecommendationItems() {
  const withIds = recommendations.map((r, i) => ({ ...r, _id: `demo-rec-${i}` }));
  return matchAll(withIds, DEMO_PERSONA.wellness);
}

function buildResourceItems() {
  return resources.map((r, i) => ({
    id: `demo-resource-${i}`,
    slug: r.slug,
    title: r.title,
    summary: r.summary,
    content: r.content,
    category: r.category,
    tags: r.tags,
    sourceName: r.sourceName,
    sourceUrl: r.sourceUrl,
    publishedDate: r.publishedDate ? toDay(r.publishedDate) : null,
    reviewDate: r.reviewDate ? toDay(r.reviewDate) : null,
    bookmarked: false,
  }));
}

/**
 * Sample provider cards. Clearly marked as illustrative: the demo must not
 * imply a real, verified partner service.
 */
function buildProviders(todayISO) {
  const verified = isoDaysAgo(todayISO, 21);
  return {
    configured: true,
    sampleData: true,
    providers: [
      {
        id: 'demo-provider-1',
        name: 'Sample Women’s Health Clinic',
        specialty: 'Gynaecology · Illustrative listing',
        description:
          'Illustrative directory entry for demo purposes. In a live installation this card only appears after an administrator has verified a real provider and its booking link.',
        bookingUrl: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome',
        lastVerifiedAt: verified,
      },
      {
        id: 'demo-provider-2',
        name: 'Sample Nutrition & Lifestyle Service',
        specialty: 'General nutrition support · Illustrative listing',
        description:
          'Illustrative directory entry for demo purposes, showing how an external telehealth card is displayed. No appointment is booked through Femora.',
        bookingUrl: 'https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/',
        lastVerifiedAt: verified,
      },
    ],
    notice:
      'Demo content: these are illustrative cards, not real or verified providers. Femora never books appointments or provides consultations.',
  };
}

/** Look up a demo post plus its comments in the API shape used by PostDetail. */
export function demoPostById(dataset, id) {
  const post = dataset.posts.find((p) => `demo-post-${p.key}` === id);
  if (!post) return null;
  return {
    post: serializeDemoPost(post, dataset),
    comments: post.comments.map((c, i) => serializeDemoComment(c, `${id}-comment-${i}`)),
  };
}

export function serializeDemoPost(post, dataset) {
  const reactionTotal = 4 + (post.key.length % 5);
  return {
    id: `demo-post-${post.key}`,
    displayName: post.author,
    content: post.content,
    tags: post.tags,
    createdAt: post.createdAt.toISOString(),
    edited: false,
    isMine: false,
    commentCount: post.comments.length,
    reactionCounts: {
      support: Math.round(post.likes * 0.5),
      hug: Math.round(post.likes * 0.2),
      helpful: Math.round(post.likes * 0.3),
    },
    myReactions: [],
    demoLikes: post.likes + reactionTotal,
  };
}

export function serializeDemoComment(comment, id) {
  return {
    id,
    displayName: comment.author,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    edited: false,
    isMine: false,
  };
}

export { DAY_MS };
