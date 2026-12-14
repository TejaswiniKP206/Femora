import { addDays, iso } from './cycleFixtures.js';

/**
 * Fictional community conversations. Written to sound like ordinary people
 * sharing experiences — varied length, no medical instructions, no claims of
 * treatment — and clearly labelled as sample content in the UI.
 *
 * `daysAgo` places each post on a rolling timeline relative to today.
 */

export const DEMO_POSTS = [
  {
    key: 'irregular-cycles',
    author: 'Mira K.',
    daysAgo: 318,
    tags: ['cycles', 'pcos'],
    likes: 24,
    content:
      'Finally started writing down my period start dates instead of trying to remember them at appointments. Three months in and I can already see my cycles are nowhere near 28 days — more like 34 to 41. Weirdly calming to have it on paper instead of guessing.',
    comments: [
      { author: 'Devika M.', daysAgo: 317, content: 'This is exactly why I started tracking too. My GP actually asked me to bring the dates in, and it made the conversation so much easier.' },
      { author: 'Aisha F.', daysAgo: 316, content: 'Same. I used to leave every appointment trying to remember when things happened. Notes beat memory every time.' },
      { author: 'Mira K.', daysAgo: 315, content: 'Update: brought the list to my appointment and it genuinely helped. No diagnosis yet, but at least the conversation was about facts.' },
    ],
  },
  {
    key: 'breakfast-ideas',
    author: 'Priya N.',
    daysAgo: 289,
    tags: ['nutrition', 'breakfast'],
    likes: 31,
    content:
      'Easy breakfast that actually keeps me going: overnight oats with curd, a spoon of peanut butter and whatever fruit is in the fridge. Takes four minutes the night before and I stop reaching for biscuits at 11am.',
    comments: [
      { author: 'Ritu B.', daysAgo: 288, content: 'Trying this tomorrow. I keep skipping breakfast and then crashing mid-morning, so this might help.' },
      { author: 'Sana R.', daysAgo: 287, content: 'Adding chia seeds works well too if you like the texture. Also freezes fine in a pinch.' },
      { author: 'Priya N.', daysAgo: 286, content: 'Chia is a good shout. I swap the fruit depending on the season — bananas and berries both work.' },
    ],
  },
  {
    key: 'fatigue-days',
    author: 'Sana R.',
    daysAgo: 262,
    tags: ['fatigue', 'energy'],
    likes: 42,
    content:
      'Does anyone else get a wall of tiredness a few days before their period? I planned a workout, got home, sat down and that was it. Not looking for medical advice — just curious whether it is common.',
    comments: [
      { author: 'Nisha P.', daysAgo: 261, content: 'Very common for me in the last week before my period. I started planning lighter things on those days instead of fighting it.' },
      { author: 'Devika M.', daysAgo: 260, content: 'Yes. I try to walk instead of a full session and it makes me feel less like I failed at something.' },
      { author: 'Aisha F.', daysAgo: 259, content: 'Same here. Also worth mentioning to your doctor if it is affecting work or daily life.' },
    ],
  },
  {
    key: 'first-month',
    author: 'Ritu B.',
    daysAgo: 236,
    tags: ['small-wins'],
    likes: 37,
    content:
      'Small win: one full month of logging my mood every day. Some days were rough and I wanted to skip it, but seeing the whole month laid out makes the bad days look less permanent.',
    comments: [
      { author: 'Mira K.', daysAgo: 235, content: 'This is lovely. The pattern is the point — one bad day is not the whole picture.' },
      { author: 'Priya N.', daysAgo: 234, content: 'Congrats! I am on day 19 and already finding it useful.' },
    ],
  },
  {
    key: 'sleep-routine',
    author: 'Devika M.',
    daysAgo: 210,
    tags: ['sleep', 'habits'],
    likes: 28,
    content:
      'Things that helped my sleep, for anyone else who lies awake at 1am: phone out of the bedroom, same time every night, and a proper wind-down instead of scrolling in bed. Took about three weeks before it felt normal.',
    comments: [
      { author: 'Sana R.', daysAgo: 209, content: 'The phone one is the hardest and the most effective. I charge it in the kitchen now.' },
      { author: 'Priya N.', daysAgo: 208, content: 'Do you read instead? I always fall asleep with a book but never with a screen.' },
      { author: 'Devika M.', daysAgo: 207, content: 'Yes, a paper book. Screen goes off at ten.' },
    ],
  },
  {
    key: 'energy-changes',
    author: 'Aisha F.',
    daysAgo: 181,
    tags: ['cycles', 'energy'],
    likes: 33,
    content:
      'Something I noticed from tracking for a while: my energy is genuinely better in the second week of my cycle. I keep scheduling everything for that week now and it is far less exhausting. Anyone else do this?',
    comments: [
      { author: 'Nisha P.', daysAgo: 180, content: 'I do this with work deadlines now. It feels like cheating but it is just useful information.' },
      { author: 'Ritu B.', daysAgo: 179, content: 'Yes! I moved my longer walks to that week and it is so much easier.' },
    ],
  },
  {
    key: 'emotional-side',
    author: 'Nisha P.',
    daysAgo: 152,
    tags: ['wellbeing', 'pcos'],
    likes: 58,
    content:
      'The part nobody warned me about is how much the uncertainty affected my mood. Months of "is it this or that" appointments and I was exhausted before anything was decided. Therapy helped more than I expected. Sharing in case someone else is in that waiting phase.',
    comments: [
      { author: 'Mira K.', daysAgo: 151, content: 'Thank you for saying this. The waiting is its own kind of tiring.' },
      { author: 'Sana R.', daysAgo: 150, content: 'Agreed. It is not only the physical symptoms that take it out of you.' },
      { author: 'Aisha F.', daysAgo: 149, content: 'This helped to read today. Thanks for being open about it.' },
    ],
  },
  {
    key: 'long-gap',
    author: 'Mira K.',
    daysAgo: 126,
    tags: ['cycles', 'pcos'],
    likes: 45,
    content:
      'Very long gap between periods this time — nearly seven weeks and no clear reason. I logged it as a gap rather than guessing a date, because I did not want my averages to be wrong. Does anyone else record gaps instead of backfilling?',
    comments: [
      { author: 'Devika M.', daysAgo: 125, content: 'Gaps for sure. I stopped backfilling dates after realising it made my estimates worse.' },
      { author: 'Nisha P.', daysAgo: 124, content: 'Same. Better honest data than tidy data.' },
      { author: 'Mira K.', daysAgo: 123, content: 'That is exactly what I settled on. Honest over tidy.' },
    ],
  },
  {
    key: 'yoga-movement',
    author: 'Priya N.',
    daysAgo: 98,
    tags: ['movement', 'yoga'],
    likes: 22,
    content:
      '10-minute yoga in the morning has been the only movement I have managed to keep up for more than a fortnight. Not intense, not impressive, but it is happening. Recording it as exercise and counting it.',
    comments: [
      { author: 'Sana R.', daysAgo: 97, content: 'Consistency beats intensity every time. Ten minutes is real.' },
      { author: 'Ritu B.', daysAgo: 96, content: 'Any particular video or routine? I keep starting 30-minute ones and quitting.' },
      { author: 'Priya N.', daysAgo: 95, content: 'Nothing fancy — same short routine every day so I do not have to decide anything in the morning.' },
    ],
  },
  {
    key: 'pain-days',
    author: 'Devika M.',
    daysAgo: 74,
    tags: ['pain', 'cycles'],
    likes: 29,
    content:
      'First day pain was a 7 this time. I have started noting what helps alongside the number — heat, walking slowly, less caffeine — and it is giving me something concrete to bring to my appointment.',
    comments: [
      { author: 'Aisha F.', daysAgo: 73, content: 'Noting what helps is such a good idea. I only ever record the number.' },
      { author: 'Mira K.', daysAgo: 72, content: 'Heat helps me too. I keep a hot water bottle at work now, slightly awkward but worth it.' },
    ],
  },
  {
    key: 'cravings-window',
    author: 'Sana R.',
    daysAgo: 61,
    tags: ['nutrition', 'cycles'],
    likes: 26,
    content:
      'Week before my period I want sugar constantly. I stopped fighting it and started making sure there is fruit and yoghurt in the fridge. Not perfect, but far better than the biscuit tin.',
    comments: [
      { author: 'Priya N.', daysAgo: 60, content: 'The phase before is the hardest for me too. Having something ready in the fridge is the whole trick.' },
      { author: 'Nisha P.', daysAgo: 59, content: 'Frozen grapes are my go-to. Feels like a treat, costs nothing.' },
    ],
  },
  {
    key: 'appointment-notes',
    author: 'Aisha F.',
    daysAgo: 48,
    tags: ['advocacy', 'cycles'],
    likes: 40,
    content:
      'Went to my appointment with three months of cycles, symptoms and mood notes printed out. For the first time I did not leave feeling like I had forgotten half of what I wanted to say. If you are nervous about being dismissed, bring the data.',
    comments: [
      { author: 'Mira K.', daysAgo: 47, content: 'This is the best advice on here. The data changes the conversation.' },
      { author: 'Devika M.', daysAgo: 46, content: 'Doing this next month. Thank you.' },
    ],
  },
  {
    key: 'walking-streak',
    author: 'Ritu B.',
    daysAgo: 35,
    tags: ['movement', 'small-wins'],
    likes: 34,
    content:
      'Thirty days of a twenty-minute walk, no matter the weather. Some days it was slow and grumpy walking, but it happened. I sleep noticeably better in the weeks I keep it up.',
    comments: [
      { author: 'Priya N.', daysAgo: 34, content: 'That is genuinely impressive. Bad-weather walks count double.' },
      { author: 'Sana R.', daysAgo: 33, content: 'The grumpy walks are the ones that matter most.' },
    ],
  },
  {
    key: 'burnout',
    author: 'Nisha P.',
    daysAgo: 24,
    tags: ['wellbeing', 'stress'],
    likes: 47,
    content:
      'Burnt out from work and my body let me know before my brain did — worse sleep, more headaches, low mood for a fortnight. Took two days off and told people at work I was struggling. Still tired but less alone.',
    comments: [
      { author: 'Devika M.', daysAgo: 23, content: 'Saying it out loud is the hardest bit. Glad you got the time.' },
      { author: 'Aisha F.', daysAgo: 22, content: 'Two days off is not a failure, it is maintenance. Looking after yourself is not a luxury.' },
    ],
  },
  {
    key: 'beginner-question',
    author: 'Ritu B.',
    daysAgo: 18,
    tags: ['questions', 'getting-started'],
    likes: 19,
    content:
      'New here and a bit overwhelmed. What did you log first? I am trying to do mood, symptoms, pain and cycles all at once and giving up halfway through the day.',
    comments: [
      { author: 'Mira K.', daysAgo: 17, content: 'Start with period dates only for two months. Everything else can wait.' },
      { author: 'Priya N.', daysAgo: 17, content: 'Mood was easiest for me because it takes ten seconds. Do what you will actually keep doing.' },
      { author: 'Devika M.', daysAgo: 16, content: 'One thing a day is plenty. Anything more is a bonus.' },
      { author: 'Ritu B.', daysAgo: 15, content: 'This is so reassuring, thank you all. Dropping symptoms to twice a week for now.' },
    ],
  },
  {
    key: 'skin-and-cycle',
    author: 'Sana R.',
    daysAgo: 11,
    tags: ['skin', 'cycles'],
    likes: 23,
    content:
      'Jawline breakouts always land about a week before my period, apparently on schedule even when my cycles are not. At least I can predict something.',
    comments: [
      { author: 'Aisha F.', daysAgo: 10, content: 'The one reliable thing about an unreliable cycle.' },
      { author: 'Nisha P.', daysAgo: 9, content: 'Same here. I stopped buying new products every time and it has been cheaper and calmer.' },
    ],
  },
  {
    key: 'one-year',
    author: 'Mira K.',
    daysAgo: 5,
    tags: ['small-wins', 'reflection'],
    likes: 51,
    content:
      'A year of tracking this week. I still have no tidy answer, and my cycles are still irregular, but I understand my own patterns far better than I did. That is worth something.',
    comments: [
      { author: 'Devika M.', daysAgo: 4, content: 'This is the most realistic thing I have read on here. Congrats on a year.' },
      { author: 'Priya N.', daysAgo: 4, content: 'Understanding your own patterns is a huge thing. Well done.' },
      { author: 'Aisha F.', daysAgo: 3, content: 'Saving this for the days I want a tidy answer. Thank you.' },
    ],
  },
];

/**
 * Turn the static template above into dated demo records for a given "today".
 * Comments always fall after their post and never in the future.
 */
export function buildPosts(todayISO) {
  return DEMO_POSTS.map((p) => {
    const createdAt = new Date(`${iso(addDays(new Date(`${todayISO}T00:00:00Z`), -p.daysAgo))}T09:30:00.000Z`);
    return {
      ...p,
      createdAt,
      comments: p.comments.map((c) => ({
        ...c,
        createdAt: new Date(`${iso(addDays(new Date(`${todayISO}T00:00:00Z`), -c.daysAgo))}T11:15:00.000Z`),
      })),
    };
  });
}
