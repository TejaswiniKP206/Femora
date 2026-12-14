// Educational library. Each entry is a short overview written for this app that points to an authoritative
// source page. The linked source is the authority; summaries are paraphrased, deliberately general, and
// have not been reviewed by a clinician. reviewDate = date the link/wording was last checked by a developer.

const REVIEW = new Date('2026-10-27');

const NHS = 'NHS';
const WHO = 'World Health Organization';

export const resources = [
  {
    slug: 'who-pcos-fact-sheet',
    title: 'Polycystic ovary syndrome — WHO fact sheet',
    summary: 'WHO’s overview of PCOS: what it is, how common it is, and why timely recognition and support matter.',
    content:
      'The World Health Organization describes polycystic ovary syndrome (PCOS) as a common hormonal condition affecting people of reproductive age. Features can include irregular periods, signs of higher androgen levels (such as acne or excess hair growth), and ovarian changes, but people experience it differently. Reported prevalence varies between populations and depends on the diagnostic criteria used.\n\nPCOS can affect physical and emotional well-being, so care often involves both health-system support and self-management. Diagnosis must be made by a qualified health professional. Read the full fact sheet at the source for the authoritative detail.',
    sourceName: WHO,
    sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome',
    category: 'understanding-pcos',
    tags: ['pcos', 'overview', 'who', 'prevalence'],
  },
  {
    slug: 'nhs-pcos-overview',
    title: 'Polycystic ovary syndrome (PCOS) — NHS overview',
    summary: 'A plain-language NHS guide to PCOS, including symptoms, diagnosis, treatment and living with the condition.',
    content:
      'The NHS describes PCOS as a common condition that affects how the ovaries work. The main features are irregular periods, higher levels of "male" hormones that may cause signs such as excess hair or acne, and ovaries that may contain many fluid-filled sacs. Many people with PCOS do not have all of these.\n\nThe NHS pages cover symptoms, how a GP diagnoses PCOS, treatment options, and lifestyle information. Decisions about testing and treatment belong with your healthcare professional.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/',
    category: 'understanding-pcos',
    tags: ['pcos', 'overview', 'nhs', 'diagnosis', 'treatment'],
  },
  {
    slug: 'nhs-pcos-symptoms',
    title: 'PCOS symptoms — NHS',
    summary: 'The symptoms the NHS lists for PCOS and when it is a good idea to see a GP.',
    content:
      'The NHS lists symptoms such as irregular or absent periods, difficulty getting pregnant, excessive hair growth, thinning hair or hair loss from the head, weight gain and oily skin or acne. Symptoms vary and many have other possible causes.\n\nIf you are experiencing symptoms that worry you, the NHS suggests speaking to a GP. Logging what you notice in this app can help you describe it.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/symptoms/',
    category: 'seeking-care',
    tags: ['symptoms', 'gp', 'nhs', 'when to seek help'],
  },
  {
    slug: 'nhs-pcos-diagnosis',
    title: 'How PCOS is diagnosed — NHS',
    summary: 'What to expect when you see a doctor about possible PCOS, and what tests may be used.',
    content:
      'The NHS explains that a GP can diagnose PCOS after discussing symptoms and, where appropriate, arranging blood tests and sometimes an ultrasound scan. Other conditions with similar features may need to be considered.\n\nThis app cannot diagnose PCOS. Bringing a record of your periods and symptoms to an appointment can make the conversation easier.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/diagnosis/',
    category: 'seeking-care',
    tags: ['diagnosis', 'tests', 'gp', 'nhs'],
  },
  {
    slug: 'nhs-periods',
    title: 'Periods — NHS',
    summary: 'General information about periods: what is typical, how cycles vary, and when to get advice.',
    content:
      'The NHS explains that the length of the menstrual cycle varies between people and over time, and that periods can change with age, stress, illness and other factors. It also lists signs for which you should seek medical advice, such as very heavy bleeding or periods that suddenly change.\n\nTracking the dates of your periods helps you see your own pattern. Cycle estimates are not exact.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/conditions/periods/',
    category: 'menstrual-health',
    tags: ['periods', 'cycle', 'menstrual health', 'nhs'],
  },
  {
    slug: 'nhs-eatwell-guide',
    title: 'The Eatwell Guide — NHS',
    summary: 'NHS guidance on the balance of foods that make up a healthy, varied diet.',
    content:
      'The Eatwell Guide shows the proportions of different food groups that make up a balanced diet, including fruit and vegetables, starchy carbohydrates, protein sources, dairy or alternatives, and limited amounts of foods high in fat, salt and sugar.\n\nIt is general population guidance. If you have PCOS, diabetes, allergies or other needs, a doctor or registered dietitian can advise on an approach that is right for you.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/',
    category: 'nutrition',
    tags: ['diet', 'nutrition', 'balanced', 'nhs'],
  },
  {
    slug: 'who-healthy-diet',
    title: 'Healthy diet — WHO fact sheet',
    summary: 'WHO’s overview of what a healthy diet looks like across the life course.',
    content:
      'WHO describes a healthy diet as one that includes a variety of fruit, vegetables, legumes, nuts and wholegrains, and that limits free sugars, salt and certain fats. It stresses that a healthy diet protects against several long-term conditions.\n\nThe fact sheet is general advice and not a treatment plan.',
    sourceName: WHO,
    sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet',
    category: 'nutrition',
    tags: ['diet', 'nutrition', 'who'],
  },
  {
    slug: 'who-physical-activity',
    title: 'Physical activity — WHO fact sheet',
    summary: 'WHO guidance on how much activity is recommended for adults, and the benefits of moving more.',
    content:
      'WHO notes that regular physical activity benefits physical and mental health, and gives recommended weekly amounts of moderate and vigorous activity for adults along with muscle-strengthening activities. It also says that some activity is better than none.\n\nIf you have a health condition or have not been active for some time, speak to a healthcare professional before increasing activity.',
    sourceName: WHO,
    sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity',
    category: 'physical-activity',
    tags: ['exercise', 'activity', 'who'],
  },
  {
    slug: 'nhs-activity-adults',
    title: 'Physical activity guidelines for adults — NHS',
    summary: 'UK guidance on weekly activity for adults aged 19 to 64, including how to build up.',
    content:
      'The NHS page summarises UK Chief Medical Officers’ guidelines on aerobic and strength activity for adults and gives examples of moderate and vigorous activities. It encourages reducing long periods of sitting and building up gradually.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/live-well/exercise/exercise-guidelines/physical-activity-guidelines-for-adults-aged-19-to-64/',
    category: 'physical-activity',
    tags: ['exercise', 'guidelines', 'nhs'],
  },
  {
    slug: 'nhs-sleep',
    title: 'How to fall asleep faster and sleep better — NHS',
    summary: 'Practical sleep-hygiene tips from the NHS Every Mind Matters programme.',
    content:
      'NHS Every Mind Matters offers tips including keeping regular sleep times, creating a restful environment, winding down before bed, and avoiding caffeine late in the day. If sleep problems continue, the page suggests seeking advice from a health professional.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/',
    category: 'mental-wellbeing',
    tags: ['sleep', 'rest', 'nhs', 'routine'],
  },
  {
    slug: 'nhs-every-mind-matters',
    title: 'Every Mind Matters — NHS',
    summary: 'Free NHS tools and tips for looking after your mental health, including stress and anxiety support.',
    content:
      'Every Mind Matters is an NHS programme with practical advice on stress, low mood, anxiety and sleep, including a personalised "mind plan" quiz. It also signposts where to get urgent help. Living with a long-term condition like PCOS can affect mental well-being, and support is available.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/every-mind-matters/',
    category: 'mental-wellbeing',
    tags: ['stress', 'anxiety', 'mood', 'nhs'],
  },
  {
    slug: 'nhs-pcos-treatment',
    title: 'PCOS treatment and when to see a GP — NHS',
    summary: 'Overview of treatment approaches your doctor may discuss, and why individual advice matters.',
    content:
      'The NHS explains that there is no cure for PCOS, but treatments can help manage symptoms and are chosen with a healthcare professional based on your symptoms and goals, including lifestyle support and medicines where appropriate.\n\nThis app does not recommend any treatment. Talk to your doctor before starting or changing any medicine or supplement.',
    sourceName: NHS,
    sourceUrl: 'https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/treatment/',
    category: 'faq',
    tags: ['treatment', 'faq', 'doctor', 'nhs'],
  },
].map((r) => ({ publishedDate: null, ...r, reviewDate: REVIEW }));
