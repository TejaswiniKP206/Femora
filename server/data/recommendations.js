// Curated, rule-based wellness guidance. General educational content only — no diets for treating PCOS,
// no fasting, supplements or medication advice. Each item cites an organisation page it is consistent with.
// reviewDate = date a developer last checked the wording against the cited page. These have NOT been
// reviewed by a clinician; see README "Limitations".

const WHO_DIET = {
  organization: 'World Health Organization',
  title: 'Healthy diet — fact sheet',
  url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet',
};
const NHS_EATWELL = {
  organization: 'NHS',
  title: 'The Eatwell Guide',
  url: 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/',
};
const WHO_PA = {
  organization: 'World Health Organization',
  title: 'Physical activity — fact sheet',
  url: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity',
};
const NHS_PA = {
  organization: 'NHS',
  title: 'Physical activity guidelines for adults aged 19 to 64',
  url: 'https://www.nhs.uk/live-well/exercise/exercise-guidelines/physical-activity-guidelines-for-adults-aged-19-to-64/',
};
const NHS_SLEEP = {
  organization: 'NHS',
  title: 'How to fall asleep faster and sleep better',
  url: 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/',
};
const NHS_EMM = {
  organization: 'NHS',
  title: 'Every Mind Matters',
  url: 'https://www.nhs.uk/every-mind-matters/',
};
const NHS_PCOS = {
  organization: 'NHS',
  title: 'Polycystic ovary syndrome (PCOS)',
  url: 'https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/',
};

const REVIEW = new Date('2026-10-27');

export const recommendations = [
  // ----- nutrition -----
  {
    key: 'nutrition-balanced-plate',
    category: 'nutrition',
    title: 'Build meals around a variety of foods',
    description:
      'Aim for a mix of vegetables and fruit, wholegrain or higher-fibre starchy foods, and protein sources at most meals. Variety matters more than any single "perfect" food, and there is no need to cut out whole food groups.',
    criteria: { always: true, goals: ['balanced-nutrition'], interests: ['nutrition'] },
    source: NHS_EATWELL,
  },
  {
    key: 'nutrition-veg-protein',
    category: 'nutrition',
    title: 'Vegetarian protein ideas',
    description:
      'Beans, lentils, chickpeas, tofu or tempeh, eggs and dairy (if you eat them) can all contribute protein. Examples: lentil and vegetable curry with brown rice, chickpea salad with seeds, or a vegetable and bean chilli.',
    criteria: { diet: ['vegetarian'] },
    dietCompatibility: ['vegetarian'],
    allergenTags: [],
    source: WHO_DIET,
  },
  {
    key: 'nutrition-vegan-protein',
    category: 'nutrition',
    title: 'Plant-based meal ideas',
    description:
      'Combine legumes, whole grains, vegetables, nuts and seeds across the day. Examples: tofu stir-fry with vegetables and rice, bean and vegetable soup with wholegrain bread, or oat porridge topped with fruit. A healthcare professional or registered dietitian can advise on any nutrients that need extra attention in a vegan diet.',
    criteria: { diet: ['vegan'] },
    dietCompatibility: ['vegan'],
    allergenTags: [],
    source: WHO_DIET,
  },
  {
    key: 'nutrition-fibre',
    category: 'nutrition',
    title: 'Include fibre-rich foods through the day',
    description:
      'Wholegrain breads and cereals, oats, pulses, vegetables and fruit are good fibre sources. Increase gradually and drink water alongside to help your digestion adjust.',
    criteria: { goals: ['balanced-nutrition'], interests: ['nutrition'] },
    allergenTags: ['gluten'],
    source: WHO_DIET,
  },
  {
    key: 'nutrition-regular-meals',
    category: 'nutrition',
    title: 'Notice your regular eating pattern',
    description:
      'Many people find that planning meals and snacks in advance makes balanced choices easier. If you notice strong cravings, a short note in your symptom log (Cravings and appetite) can help you spot patterns to discuss with a professional if you wish. This is not about restriction.',
    criteria: { goals: ['balanced-nutrition', 'habits'] },
    source: NHS_EATWELL,
  },
  {
    key: 'nutrition-hydration',
    category: 'nutrition',
    title: 'Keep water easily available',
    description: 'Keeping a water bottle nearby is a simple way to stay hydrated. Water, and unsweetened drinks, are generally good everyday choices.',
    criteria: { always: true },
    source: NHS_EATWELL,
  },
  {
    key: 'nutrition-nuts-seeds',
    category: 'nutrition',
    title: 'Add nuts and seeds as a snack or topping',
    description: 'A small handful of unsalted nuts or seeds can be a snack or a topping for porridge, yoghurt or salads. Skip this if it conflicts with an allergy or intolerance.',
    criteria: { goals: ['balanced-nutrition'] },
    allergenTags: ['nuts', 'sesame'],
    source: NHS_EATWELL,
  },
  // ----- physical activity -----
  {
    key: 'activity-gentle-start',
    category: 'physical-activity',
    title: 'Start with short, gentle movement',
    description:
      'If you are mostly seated during the day, begin with 5–10 minute walks or light stretching and build up slowly at your own pace. Any movement counts, and it is fine to take rest days.',
    criteria: { activityLevel: ['sedentary'], goals: ['physical-activity'] },
    source: NHS_PA,
  },
  {
    key: 'activity-break-sitting',
    category: 'physical-activity',
    title: 'Break up long periods of sitting',
    description: 'Standing up, stretching or walking for a couple of minutes every hour or so can reduce long unbroken sitting time.',
    criteria: { activityLevel: ['sedentary', 'light'] },
    source: WHO_PA,
  },
  {
    key: 'activity-general-guidelines',
    category: 'physical-activity',
    title: 'General activity guidelines for adults',
    description:
      'Public-health guidance for adults suggests building up towards regular moderate activity across the week plus muscle-strengthening activities on a couple of days. Check with a healthcare professional first if you have a health condition or have been inactive for a long time.',
    criteria: { activityLevel: ['light', 'moderate'], goals: ['physical-activity'], interests: ['physical-activity'] },
    source: NHS_PA,
  },
  {
    key: 'activity-strength',
    category: 'physical-activity',
    title: 'Try simple strength exercises',
    description: 'Bodyweight exercises such as sit-to-stands, wall push-ups or resistance-band work two days a week are accessible ways to build strength.',
    criteria: { activityLevel: ['moderate', 'active'], goals: ['physical-activity'] },
    source: NHS_PA,
  },
  {
    key: 'activity-enjoyable',
    category: 'physical-activity',
    title: 'Choose movement you enjoy',
    description: 'Walking, dancing, yoga, swimming or cycling all count. Activity you look forward to is easier to keep up than something you dread.',
    criteria: { always: true },
    source: WHO_PA,
  },
  // ----- sleep -----
  {
    key: 'sleep-routine',
    category: 'sleep',
    title: 'Keep a regular sleep and wake time',
    description: 'Going to bed and waking at similar times, including at weekends, helps many people sleep more consistently.',
    criteria: { sleepDifficulty: true, goals: ['sleep'] },
    source: NHS_SLEEP,
  },
  {
    key: 'sleep-wind-down',
    category: 'sleep',
    title: 'Create a wind-down routine',
    description: 'A calming 30–60 minute routine before bed — dimmed lights, a warm shower, reading or gentle stretching, with screens put away — can help you switch off.',
    criteria: { sleepDifficulty: true, goals: ['sleep'] },
    source: NHS_SLEEP,
  },
  {
    key: 'sleep-environment',
    category: 'sleep',
    title: 'Make the bedroom comfortable for sleep',
    description: 'A cool, dark and quiet room and a comfortable bed support sleep. Try to limit caffeine later in the day.',
    criteria: { sleepDifficulty: true, goals: ['sleep'] },
    source: NHS_SLEEP,
  },
  {
    key: 'sleep-see-professional',
    category: 'sleep',
    title: 'If sleep problems persist',
    description: 'If you regularly struggle to sleep or feel unusually tired despite sleeping, speak to a GP or other healthcare professional. Your sleep notes in this app can help you describe what you are noticing.',
    criteria: { sleepDifficulty: true },
    source: NHS_SLEEP,
  },
  // ----- stress -----
  {
    key: 'stress-breathing',
    category: 'stress',
    title: 'Try a slow-breathing break',
    description: 'Sit comfortably, breathe in slowly through your nose and out gently through your mouth for a few minutes. Stop if you feel dizzy.',
    criteria: { goals: ['stress'], interests: ['mental-wellbeing'] },
    source: NHS_EMM,
  },
  {
    key: 'stress-movement-nature',
    category: 'stress',
    title: 'Use movement or time outdoors to unwind',
    description: 'A short walk, stretching or yoga session, or some time outside can help some people feel calmer.',
    criteria: { goals: ['stress'] },
    source: NHS_EMM,
  },
  {
    key: 'stress-talk',
    category: 'stress',
    title: 'Talk to someone you trust',
    description: 'Sharing how you feel with a friend, family member, peer-support group or professional can help. If low mood or anxiety is affecting daily life, please contact a healthcare professional.',
    criteria: { goals: ['stress'], interests: ['mental-wellbeing'] },
    source: NHS_EMM,
  },
  // ----- habits -----
  {
    key: 'habits-small-steps',
    category: 'habits',
    title: 'Pick one small habit at a time',
    description: 'Choose a single change — a daily walk, a glass of water with breakfast, a bedtime alarm — and attach it to something you already do. Small steps are easier to sustain.',
    criteria: { always: true, goals: ['habits'] },
    source: NHS_EMM,
  },
  {
    key: 'habits-logging',
    category: 'habits',
    title: 'Keep a short daily log',
    description: 'Logging periods and symptoms for a few weeks gives you a clearer picture to share with a healthcare professional. You decide what to record and can delete entries at any time.',
    criteria: { always: true },
    source: NHS_PCOS,
  },
  // ----- education -----
  {
    key: 'edu-understanding',
    category: 'education',
    title: 'Read about PCOS from trusted sources',
    description: 'Start with the WHO and NHS overviews of PCOS in the Learn section to understand what is known and when to seek care.',
    criteria: { interests: ['understanding-pcos'], always: true },
    source: NHS_PCOS,
  },
  {
    key: 'edu-seeking-care',
    category: 'education',
    title: 'Know when to speak to a professional',
    description: 'Irregular or absent periods, symptoms that worry you, or difficulty getting pregnant are all reasons to talk to a GP or doctor. Only a qualified professional can diagnose a condition.',
    criteria: { interests: ['seeking-care', 'menstrual-health'] },
    source: NHS_PCOS,
  },
].map((r) => ({
  disclaimer: 'General educational wellness guidance. Not medical advice or a treatment plan.',
  dietCompatibility: [],
  allergenTags: [],
  ...r,
  reviewDate: REVIEW,
}));
