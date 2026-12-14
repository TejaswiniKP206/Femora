/**
 * Rule-based, explainable matching. No machine learning.
 *
 * A recommendation carries `criteria`. It matches a user when:
 *   - criteria.always is true, OR
 *   - at least one specified criterion matches the user's saved preferences.
 * Each matched criterion contributes a human-readable reason, so the UI can show
 * exactly why the suggestion appeared. Allergy and diet-compatibility rules only
 * ever EXCLUDE suggestions.
 */

const ALLERGEN_SYNONYMS = {
  nuts: ['nut', 'peanut', 'almond', 'cashew', 'walnut', 'hazelnut', 'pistachio'],
  dairy: ['dairy', 'milk', 'lactose', 'cheese', 'yogurt', 'yoghurt'],
  gluten: ['gluten', 'wheat', 'celiac', 'coeliac'],
  soy: ['soy', 'soya', 'tofu'],
  egg: ['egg'],
  fish: ['fish'],
  shellfish: ['shellfish', 'shrimp', 'prawn', 'crab', 'lobster'],
  sesame: ['sesame'],
};

const GOAL_LABELS = {
  'balanced-nutrition': 'balanced nutrition',
  'physical-activity': 'physical activity',
  sleep: 'better sleep routines',
  stress: 'stress management',
  habits: 'sustainable daily habits',
};
const INTEREST_LABELS = {
  'understanding-pcos': 'understanding PCOS',
  'menstrual-health': 'menstrual health',
  nutrition: 'nutrition',
  'physical-activity': 'physical activity',
  'mental-wellbeing': 'mental well-being',
  'seeking-care': 'knowing when to seek care',
};

export function userAllergenTags(allergies = []) {
  const text = allergies.map((a) => a.toLowerCase());
  return Object.entries(ALLERGEN_SYNONYMS)
    .filter(([tag, words]) => text.some((t) => t.includes(tag) || words.some((w) => t.includes(w))))
    .map(([tag]) => tag);
}

export function matchRecommendation(rec, prefs = {}) {
  const c = rec.criteria || {};
  const dietary = prefs.dietary || 'no-preference';

  // ----- exclusions -----
  const blocked = userAllergenTags(prefs.allergies);
  if ((rec.allergenTags || []).some((t) => blocked.includes(t))) return null;
  if (
    (dietary === 'vegetarian' || dietary === 'vegan') &&
    rec.dietCompatibility?.length &&
    !rec.dietCompatibility.includes(dietary)
  ) {
    return null;
  }

  // ----- inclusion -----
  const reasons = [];
  if (c.diet?.length && c.diet.includes(dietary)) {
    reasons.push(`You chose a ${dietary} food preference.`);
  }
  if (c.activityLevel?.length && prefs.activityLevel && c.activityLevel.includes(prefs.activityLevel)) {
    reasons.push(`You described your usual activity level as ${prefs.activityLevel}.`);
  }
  const goals = (c.goals || []).filter((g) => (prefs.goals || []).includes(g));
  if (goals.length) reasons.push(`You selected the goal: ${goals.map((g) => GOAL_LABELS[g] || g).join(', ')}.`);
  if (c.sleepDifficulty && prefs.sleepDifficulty) reasons.push('You said you find it hard to keep a sleep routine.');
  const interests = (c.interests || []).filter((i) => (prefs.interests || []).includes(i));
  if (interests.length) reasons.push(`You are interested in ${interests.map((i) => INTEREST_LABELS[i] || i).join(', ')}.`);

  if (reasons.length) return { reasons, score: reasons.length };
  if (c.always) return { reasons: ['General guidance offered to everyone.'], score: 0 };
  return null;
}

/** Returns recommendations sorted by relevance, each with an explanation. */
export function matchAll(recommendations, prefs) {
  return recommendations
    .map((rec) => ({ rec, match: matchRecommendation(rec, prefs) }))
    .filter((x) => x.match)
    .sort((a, b) => b.match.score - a.match.score || a.rec.title.localeCompare(b.rec.title))
    .map(({ rec, match }) => ({
      id: String(rec._id),
      key: rec.key,
      category: rec.category,
      title: rec.title,
      description: rec.description,
      reason: match.reasons.join(' '),
      reasons: match.reasons,
      source: rec.source,
      reviewDate: rec.reviewDate,
      disclaimer: rec.disclaimer,
    }));
}
