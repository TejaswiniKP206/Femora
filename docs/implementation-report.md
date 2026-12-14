# Femora — Implementation report

**Scope:** global surface-colour consistency, a complete read-only demo journey, and a
custom 2D illustration set replacing Unicode emoji.

**Branch:** `arena/b6df68cf-femora` (from `906172b` "ui improvements") · **PR:** #4
**Change size:** 64 files, +3250 / −217 lines (two commits, plus this report).

Everything below describes work that was actually written and executed in this
repository. Where something could not be verified in this environment it is stated
explicitly in §11 and §12 rather than claimed.

---

## 1. Files and components modified

### 1.1 New server modules (demo data layer)

| File | Lines | Responsibility |
|---|---|---|
| `server/services/demo/random.js` | 42 | Deterministic PRNG (`mulberry32`), `intBetween`, `chance`, `pick`, `pickWeighted`, stable `demo-*` id helper. Reads no clock and no `Math.random`. |
| `server/services/demo/persona.js` | 37 | Fictional persona (`Ananya Sharma`, 25, `demo.ananya@femora.example`), the seven fictional community members and the demo disclosure string. |
| `server/services/demo/cycleFixtures.js` | 119 | 11 period records over a rolling 12 months, irregular PCOS-shaped lengths, flow/cramp/notes metadata. |
| `server/services/demo/dailyFixtures.js` | 126 | Mood, pain and symptom records shaped by cycle phase; pain only inside recorded periods. |
| `server/services/demo/communityFixtures.js` | 261 | 17 fictional posts with tags, likes and 44 threaded comments across 7 authors. |
| `server/services/demo/demoDataset.js` | 249 | Assembles the dataset per reference day, normalises to API shapes and derives every analytic through the production services. |
| `server/controllers/demoController.js` | 393 | 21 read-only handlers, pagination, serialisers mirroring the real controllers. |
| `server/routes/demo.js` | 70 | `/api/demo` router, `router.param('id')` fixture-id guard, catch-all mutation rejector. |

### 1.2 Modified server files

- `server/app.js` — mounts `/api/demo` behind the existing rate limiter and CSRF
  middleware, **before** the authenticated `/api` router.
- `server/services/dailyService.js` — extracted `moodAnalytics(rows, model, range)` and
  `painAnalytics(rows, rowsAsc, range)` as pure functions; `moodInsights`/`painInsights`
  now load rows then call them. Behaviour of the authenticated endpoints is unchanged.
- `server/services/insightsService.js` — extracted `symptomAnalytics(rows, rowsAsc, range)`
  the same way.
- `server/validators/index.js` — `demoQueryDefaults` (allow-list of demo query keys) so a
  `?user=`/`?userId=`-style parameter cannot be forwarded into a fixture lookup.
- `server/tests/demo.test.js` (new, 19 tests), `server/tests/demo-isolation.test.js`
  (new, 5 tests), `server/tests/auth.test.js` (unchanged after the isolation cases were
  moved out into their own DB-optional file).

### 1.3 New client modules

| File | Lines | Responsibility |
|---|---|---|
| `client/src/context/DemoContext.jsx` | 121 | Demo session state in `sessionStorage`, `startDemo`/`resetDemo`/`endDemo`, `isDemoSessionActive()`, dismissal state for the notice. |
| `client/src/services/demoApi.js` | 41 | Axios instance and `demoGet`; every URL is prefixed with `/demo` so there is no code path from demo traffic to a production endpoint. |
| `client/src/hooks/useDemoGuard.js` | 27 | Single mutation guard: blocks the action and explains read-only mode when a demo is active. |
| `client/src/components/demo/DemoIndicator.jsx` | 69 | Pill "Exploring Femora · Demo Account", dataset depth line, Reset / Exit, disclosure paragraph. |
| `client/src/components/illustrations/MoodIllustration.jsx` | 167 | Ten inline-SVG mood faces plus `MoodGlyph`. |
| `client/src/test/demo.test.jsx` (6 tests), `client/src/test/demo-pages.test.jsx` (14 tests), `client/src/test/fixtures/demoApi.json` | — | Demo behaviour + fixture-driven page rendering. |

### 1.4 Modified client files (45)

- **Design system:** `tailwind.config.js`, `src/index.css`.
- **Context/hooks/services:** `AuthContext.jsx`, `ToastContext.jsx` (`info` toast),
  `useFetch.js` (routes to `demoGet` while a demo is active), `services/api.js`
  (relative `/api` base URL), `main.jsx` (`DemoProvider` above `AuthProvider`).
- **Layouts:** `AppLayout.jsx`, `PublicLayout.jsx`.
- **Components:** `common/ui.jsx` (dialog surface, empty state, notice tones),
  `common/ResourceCard.jsx`, `common/ProtectedRoute.jsx` (demo-aware), `community/CommunityParts.jsx`,
  `recommendations/PreferencesForm.jsx`, `recommendations/RecommendationCard.jsx`,
  `tracking/Charts.jsx` (+ `MonthlyMoodTrendChart`), `tracking/CycleCalendar.jsx`,
  `tracking/CycleTimeline.jsx`, `tracking/DailyLogPanel.jsx`,
  `tracking/FertilityInsightsCard.jsx`, `tracking/MoodSelector.jsx`,
  `tracking/PainIntensityMeter.jsx`.
- **Pages (14):** `AuthPages`, `Landing`, `Dashboard`, `CycleTracker`, `SymptomTracker`,
  `Insights`, `Lifestyle`, `Recommendations`, `Learn`, `Community`, `PostDetail`,
  `Telehealth`, `Profile`, `Moderation`.
- **Utilities/build/tests:** `utils/cyclePhases.js` (emoji field removed, labels only),
  `vite.config.js` (`host: 0.0.0.0`, `allowedHosts`, `/api` proxy), `test/app.test.jsx`.
- **Docs:** `README.md` (Design system + Explore Demo), `docs/api-documentation.md`
  (demo endpoint table), `docs/mood-illustrations.png` (illustration sheet).

---

## 2. Design-system changes

### 2.1 Tokens

`client/tailwind.config.js` now exposes a single palette; `client/src/index.css` mirrors it
as CSS custom properties so component classes and one-off styles read the same values.

| Token | Value | Role |
|---|---|---|
| `canvas` / `warm` | `#FFF7F0` | application background, warm sections |
| `cream` | `#FFF4EC` | sidebar/drawer chrome, editorial headers |
| `surface` (primary card) | `#FFF9F4` | main cards |
| `surface-secondary` | `#FFF4EC` | nested panels, chart containers, secondary cards |
| `surface-elevated` | `#FFFEFC` | inputs, modals, elevation only |
| `surface-blush` | `#FCECEF` | selected states, demo pill, wellness highlights |
| `surface-lavender` | `#F2EDF9` | contextual secondary information |
| `surface-peach` | `#FFF0E5` | contextual secondary information |
| `surface-sage` | `#EFF5EC` | positive wellness indicators |
| `line` / `line-subtle` | `rgba(115,91,86,.12)` / `.07` | borders |
| `ink` / `ink-soft` / `ink-muted` / `ink-accent` | `#514343` / `#887A78` / `#A99A96` / `#80678E` | type |

### 2.2 Reusable surface components

Instead of per-page styles, every surface now comes from one of:

`.card` · `.card-secondary` · `.card-elevated` · `.card-blush` · `.card-lavender` ·
`.card-peach` · `.card-sage` · `.panel` · `.panel-lift` · `.dialog-surface` ·
`.surface-blush/-lavender/-peach/-sage` · `.segmented` / `.segmented-item` · `.picker` ·
`.demo-pill` · `.btn-demo`,

with `.metric:nth-child(4n…)` cycling through the contextual pastels so stat rows keep a
deliberate hierarchy (cream → lavender → peach → sage) rather than one flat tone.

`EmptyState`, `Notice` (info/warn/calm tones) and `ConfirmDialog` were rewritten onto the
same tokens, so an empty state, a warning and a modal can no longer drift apart.

---

## 3. Card-background audit results

Method: `git grep` for `bg-white`, `#fff`, `#FFFFFF` and the legacy `bg-paper` utility across
`client/src` **before and after**, plus a manual read of every surface class in the tree.
Base commit: 8 files / 17 literal-white-or-legacy occurrences; final tree: **0**.

| Location | Before | After |
|---|---|---|
| `components/common/ui.jsx` — confirm dialog | `bg-white` | `.dialog-surface` (`surface` + `line`) |
| `components/community/CommunityParts.jsx` — report modal | `bg-white` | `.dialog-surface` |
| `components/tracking/Charts.jsx` — Recharts tooltip | `#fffefc` + `#eee1da` | `#FFFEFC` + `line` token, single `tooltipStyle` applied to every `<Tooltip>` |
| `components/tracking/CycleCalendar.jsx` — period-end dot, day-count badge, empty day cell | `bg-white`, `bg-white/80`, `bg-paper` | `surface-elevated` / `surface` via tokens |
| `components/tracking/CycleTimeline.jsx` — current row | `bg-white` | `card` + `surface-elevated` |
| `components/tracking/PainIntensityMeter.jsx` — unselected scale buttons | `bg-white` | `surface-secondary`, lavender on hover |
| `components/tracking/DailyLogPanel.jsx` — drawer body | `bg-paper` | `surface` |
| `layouts/AppLayout.jsx`, `layouts/PublicLayout.jsx` — skip links, footer | `bg-white` | `surface-elevated`, footer `bg-cream` |
| `pages/Recommendations.jsx` — tab list | `bg-white` | `.segmented` (`surface-secondary`) |
| `index.css` — `.card`, `.btn-secondary`, `.input` | `bg-paper` | `--surface-primary` / `--surface-elevated` |

Audited and confirmed already-tokenised (no change needed beyond the shared classes):
Overview, Cycle Tracker, Symptom Tracker, Insights, Diet & Lifestyle, Learn, Community,
Post Detail, Telehealth, Profile & Settings, Login/Register, Moderation, Landing, public
pages, notifications/toasts, loading skeletons and every empty state.

Intentional exceptions, all non-white by design: `text-white` on primary/danger buttons
(contrast on `lavender-600`/`rose-600`), the `botanical.svg` decorative art, and the
`surface-elevated` `#FFFEFC` used only for elevation (inputs, dialogs).

---

## 4. Illustration changes

- `client/src/components/illustrations/MoodIllustration.jsx` defines **ten** faces —
  happy, energetic, calm, neutral, anxious, irritable, sad, stressed, tired, low-mood —
  on one shared 48 × 48 canvas with a single `viewBox`, one 1.2 px outline at 22 % opacity,
  a soft cheek blush and one contextual accent shape per mood. Palette per mood is pastel
  and drawn from the same family as the surface tokens.
- One component, two entry points: `MoodIllustration` (picker/stat sizes, 24–40 px) and
  `MoodGlyph` (13 px in the calendar grid and dense lists). Every instance is inline SVG,
  so it stays crisp and themeable with no raster assets and no icon font.
- Used in the mood selector (30 px), the cycle-calendar day cells (13 px glyph), the
  Overview check-in and "most frequent mood" tile, and the Insights most-frequent-mood
  tile. Charts keep their categorical colour scale and text labels for legibility at
  legend size, with the illustrations shown alongside the mood names in the UI.
- Accessibility: decorative instances are `aria-hidden`; labelled instances get
  `role="img"` + `aria-label` ("Calm mood" etc.). The picker remains a real radio group.
  Verified programme­matically: rendering all ten pages in demo mode produced **zero**
  unlabelled `svg[role="img"]` and zero emoji code points in the DOM.
- `MOODS` in `utils/cyclePhases.js` is now label-only; the emoji field was deleted, so a
  component cannot fall back to a glyph character. Chart legends and axes show the plain
  mood labels (`MOOD_META`), which also removes the previous emoji-in-string rendering.
- `docs/mood-illustrations.png` is a rendered sheet of all ten faces (produced by
  bundling the component with esbuild and rasterising with `@resvg/resvg-js`) and was
  reviewed visually for stylistic cohesion.

Lucide icons remain where they are genuinely iconographic (navigation, buttons, status);
no Unicode pictographs remain anywhere in `client/src` or `server`.

---

## 5. Demo architecture

```
client  ──useFetch──▶ demoGet()  ──▶ /api/demo/… ──▶ demoRoutes ──▶ demoController
                                                          │
                                                          ▼
                                              services/demo/demoDataset.js
                                    (cycleFixtures · dailyFixtures · communityFixtures
                                     · persona · random seed 20260214 / 771206)
                                                          │
                                                          ▼
                              cycleService.withCycleLengths / computeStats / computePhaseModel
                              dailyService.moodAnalytics · painAnalytics
                              insightsService.symptomAnalytics
                              recommendationEngine.matchAll · data/recommendations.js
```

Design decisions:

- **Same services as production.** The demo does not re-implement analytics. The three
  aggregation functions were extracted from their endpoint wrappers into pure functions,
  and the authenticated endpoints were rewired to call exactly the same functions. A demo
  chart and a real chart are therefore the same code path over different rows.
- **Fixtures, not a document.** The demo has no user document, no session record and no
  write path server-side. `GET /api/demo/session` is stateless: it just describes the
  fixture set.
- **No database usage.** `server/tests/demo.test.js` asserts
  `mongoose.connection.readyState === 0` while serving the full API surface, and the demo
  isolation suite runs with MongoDB unreachable.
- **Rolling, not fixed.** The dataset is generated for the current UTC day (cached per
  day) and every record is expressed relative to it, so the 12-month window never goes
  stale. A test generates the dataset for a reference day in **2027-06-15** and asserts the
  window still ends at that day.
- **Optional, read-only mirror.** The 21 `GET` routes mirror the authenticated API's
  contract (`{ success, data }`, pagination, serialisers), which is what allows the same
  page components to render the demo without a single demo-specific view.

---

## 6. Demo session

- **Entry.** Login page offers a secondary **Explore Demo** action with the copy
  "Curious about Femora? Explore a sample wellness journey without creating an account."
  plus "Demo mode uses a fictional profile and 12 months of sample records. Read-only —
  nothing is saved." The landing page carries the same action. Registration is never
  required and is never bypassed; the register flow is untouched.
- **State.** `femora.demo.session` in `sessionStorage` (survives refresh, dies with the
  tab). It stores only the start timestamp, the fictional user descriptor, the dataset
  depth and the disclosure — never credentials.
- **Auth separation.** `AuthContext` exposes `user = {...demo.user, isDemo: true}` with
  `isDemo` and the real `realUser` preserved; `ProtectedRoute` admits a demo visitor to
  `/app` but never grants a role-restricted route (it redirects to `/app`). Signing in or
  registering first **exits** the demo, so a real session and a demo session can never be
  mixed in one tab; exiting a demo never logs out a real account and never calls `/auth/logout`.
- **Indicator.** A subtle pill "Exploring Femora · Demo Account" with the depth line
  ("Read-only · 11 cycles and 12 months of sample records"), **Reset demo** and
  **Exit demo**, plus the persistent sentence "You're viewing a fictional sample wellness
  account. Changes are temporary and nothing is saved to a real record."
- **Read-only.** `useDemoGuard()` wraps every page-level write (cycle save/delete, mood,
  pain, symptom, lifestyle preferences, recommendation save/dismiss, bookmarks, community
  reactions/reports/comments/posts, profile edits) and shows the read-only toast instead of
  calling the API. Server-side, any non-`GET` demo route returns `400 DEMO_READ_ONLY`.
- **Reset.** Restores the seeded state by discarding client state and re-reading the
  immutable fixtures; it never touches auth.
- **Same app.** Demo uses the real routes (`/app`, `/app/cycles`, …), the real `AppLayout`,
  the same charts, calendar and empty states — there is no separate demo dashboard.

---

## 7. Records by category (as generated for 2026-12-09)

| Category | Volume | Notes |
|---|---|---|
| Persona | 1 | Ananya Sharma, 25, vegetarian, light activity (walking, yoga), ~6.5 h sleep, goals sleep/stress/balanced nutrition. |
| Cycles / periods | 11 records, 10 measured lengths | 2025-11-29 → 2026-12-01, lengths 35, 41, 37, 33, 52, 34, 27, 35, 39, 34 days; avg 36.7 d, range 27–52, variation 25 d, 4/10 outside 21–35 d. |
| Period details | 11 | Per-record `periodDays`, flow (light/medium/heavy), cramps, notes; mean period length 4.9 d. |
| Phases | 4 per cycle | Menstruation (recorded), follicular/ovulation/luteal (estimated). Ovulation and the fertile window are always labelled as estimates and derived by `phaseService`. |
| Mood entries | 237 across 14 calendar months | All ten mood types: calm 35, neutral 33, energetic 30, happy 29, tired 29, stressed 25, irritable 25, anxious 15, sad 12, low-mood 4. |
| Pain entries | 40 days, intensities 2–8 | Only inside recorded periods (e.g. 5, 5, 2, 1, 6, 3, 3, 4, 3, 3, 5 days per period). Most days in the year have no pain record — missing days are never treated as zero. |
| Symptom entries | 117 across 104 days | Six categories: fatigue-energy 29, sleep-quality 28, cravings-appetite 25, menstrual-discomfort 17, acne-skin 15, mood 3; severities 1–4 on the app's 1–5 scale. |
| Recommendations | 20 | Derived by `matchAll` from the 23-entry curated library using the persona's saved preferences; categories sleep 4, nutrition 6, stress 3, physical-activity 3, habits 2, education 2. |
| Learn resources | 12 | The full curated library, 7 categories. |
| Telehealth | 2 illustrative cards | Explicitly marked as illustrative listings, linking to an external reference — not a booking simulation. |
| Community | 17 posts, 44 comments, 7 authors | Mirrors §8. |

Determinism: two independent builds of the dataset for the same reference day are
byte-identical (asserted in `server/tests/demo.test.js`), and the cycle lengths recomputed
by `withCycleLengths` match the fixture values.

---

## 8. Community seed content

- 17 posts published 5 → 318 days ago, so the feed looks lived-in rather than created
  today. 19 distinct tags across cycles, PCOS, nutrition, fatigue, sleep, pain, movement,
  skin, stress, advocacy, small wins, questions and reflection.
- 7 fictional authors (Mira K., Priya N., Sana R., Devika M., Ritu B., Aisha F., Nisha P.)
  with 2–3 posts each, so authorship is consistent rather than a post per stranger.
- 44 comments, threaded onto posts, each with its own author, timestamp and a plausible
  reply; **every** post has at least one comment.
- Tone is peer-support and explicitly non-diagnostic — no one is described as cured, no
  treatment or dosage advice, no pregnancy outcomes. Sample lines cover recording cycle
  start dates, sleep routines, movement, appointments and small wins.
- Disclosed as fictional in three places: the demo pill/notice, the Community page notice
  ("Every post and comment is fictional sample content … not a testimonial"), and the
  `DEMO_DISCLOSURE` string returned with every response. `isMine` is `false` on all posts,
  so a demo visitor cannot be shown as the author.

---

## 9. Analytics validation

Every figure shown in demo mode is computed from the fixtures at request time:

| Surface | Derivation |
|---|---|
| Overview tiles (periods recorded, average/shortest/longest cycle, variation) | `withCycleLengths` + `computeStats` over the 11 records → 11 / 36.7 / 27 / 52 / 25 |
| Current cycle + cycle day | `computePhaseModel` (next-start − 14 d ovulation, fertile window ovulation − 5 … ovulation) |
| Cycle Tracker charts | `lengthSeries` / `periodSeries` from the same lengths; no fixture contains a hardcoded series |
| Calendar | `calendarDayData` shape built from cycles + mood/pain/symptom rows for the month |
| Insights · cycles | `cycleInsights` over 3/6/12/24-month windows |
| Insights · moods | `moodAnalytics` → distribution, phase distribution, monthly buckets |
| Insights · pain | `painAnalytics` → trend, per-cycle averages, max |
| Insights · symptoms | `symptomAnalytics` → frequency, weekly severity, period-start markers |
| Recommendations | `matchAll` against the saved persona preferences |

Validation performed: the demo test suite asserts that the summary's `cyclesRecorded`,
average, shortest and longest values equal values recomputed from the fixtures (not
constants), that the phase model marks menstruation `recorded`/`ongoing` and the other
three `estimated`, and that no response body contains `probability`, `percent` or `%`.
The dataset lives entirely in fixtures; nothing calls `Math.random` or `Date.now()` for a
value (only for the "today" anchor), so the numbers are reproducible.

Honest-empty-state rules are preserved: the mood, pain and symptom aggregations count only
recorded days and say so in their `note` fields; the cycle charts fall back to their existing
"needs two or more recorded period starts" copy when a series is empty.

---

## 10. Data isolation and security

- **No credentials in the browser.** The demo client only ever calls `/api/demo/*` on the
  same origin; there is no demo key, token or privileged account. `demoApi` hard-codes the
  `/demo` prefix, and `useFetch` only switches transport while a demo session is active.
- **No cross-user access.** Demo handlers take no `userId`; `demoQueryDefaults` drops any
  query key that is not on the allow-list, so `?userId=`/`?user=` cannot reach a lookup.
  `router.param('id')` rejects anything that is not a `demo-resource-*` / `demo-post-*`
  fixture id, so a real ObjectId cannot be used to probe the demo router.
- **No writes.** `router.all('*')` rejects every non-matching route and method with
  `400 DEMO_READ_ONLY`; tests exercise `POST /cycles`, `PATCH`, `DELETE` and assert the
  rejection plus an unchanged dataset.
- **No secrets leak.** Tests assert response payloads never match
  `passwordHash|tokenVersion|jwt|secret`, and the persona uses a reserved
  `@femora.example` address.
- **Auth untouched.** Login, registration, password reset, refresh and logout code paths
  were not modified apart from the demo-exit hook described in §6. Demo routes never set
  `access_token`/`refresh_token` cookies (asserted), and `/api/dashboard/summary` still
  returns `401` for a demo visitor — i.e. demo traffic cannot pass a production
  authentication check.
- **CSRF/rate limits.** Demo is mounted behind the existing `apiLimiter` and
  `csrfProtection`, so it inherits the same `X-Requested-With` and origin rules as the rest
  of the API.

---

## 11. Regression testing

Executed in this workspace:

| Suite | Command | Result |
|---|---|---|
| Client (all) | `cd client && npx vitest run` | **35 passed** (3 files) |
| · `test/app.test.jsx` (pre-existing auth/tracking/community behaviour) | — | 15 passed, unchanged test count from base |
| · `test/demo.test.jsx` | — | 6 passed |
| · `test/demo-pages.test.jsx` | — | 14 passed |
| Server · demo | `cd server && npx vitest run tests/demo.test.js tests/demo-isolation.test.js` | **22 passed, 2 skipped** |
| Server · isolation | — | 3 passed unconditionally (no auth cookies on demo routes, public session routes with no identity, production route still `401`); 2 cases need a real account and `ctx.skip()` when Mongo is unreachable |

New coverage highlights:

- Demo dataset: determinism for a fixed day, rolling window against 2027-06-15,
  ~12 months of chronological non-overlapping cycles with matching lengths, plausible
  irregularity (spread ≥ 15 days, no 28-day uniformity), no fabricated period for missed
  dates, populated moods/pain/symptoms, 15–20 posts with threaded comments,
  recommendations via the real rule engine, same cycle-length derivation as production.
- Demo API: no authentication required, persona/dataset depth, populated calendar with
  phases + moods + pain, recorded-vs-estimated labelling, analytics derived from records,
  populated content/community/telehealth, read-only rejection with no persistence, ignored
  targeting query params, no secrets, posts non-interactive.
- Client: entry from login, protected-route redirect when there is no session, session
  restore from `sessionStorage`, unrestorable session cleared, reset never touching auth,
  ten distinct SVGs with no emoji, and a fixture-driven render of every page
  (Overview, Cycle Tracker, Symptom Tracker, Insights, Lifestyle, Recommendations, Learn,
  Community, Telehealth, Profile) plus write-blocking, the calendar month jump, the
  "never uses the authenticated client during a demo" assertion and the indicator's
  Reset/Exit controls. Test fixtures are captured from the real demo endpoints
  (`client/src/test/fixtures/demoApi.json`), so the pages are rendered against real
  payload shapes rather than hand-written mocks.

Responsive behaviour: the demo indicator wraps (`flex-wrap`), the calendar gained a
month-jump control that is hidden on small screens, and all surfaces inherit the existing
`sm:` breakpoints. Not verified visually in a real browser (see §12) — verified through the
jsdom renders and the production CSS build.

Not run here: the Mongo-backed legacy suites (`auth`, `community`, `tracking`,
`cycle-tracking`, `phases`, `recommendations`). They fail at `beforeAll` because no MongoDB
is reachable in this sandbox (no `mongod`, `mongosh` or docker, and the
`mongodb-memory-server` download is blocked). No assertion in those files was changed, so
this is an environment limitation rather than a regression.

---

## 12. Production build status

- `cd client && npx vite build` → **success, exit 0** (last run after the final source
  edits; `dist/` removed afterwards so no build output is committed).
  - `dist/assets/index-*.js` 311.65 kB (gzip 104.51 kB)
  - `dist/assets/Charts-*.js` 403.81 kB (gzip 110.64 kB) — Recharts remains in its own
    lazily-loaded chunk
  - `dist/assets/index-*.css` 41.84 kB (gzip 8.59 kB)
  - `MoodIllustration`, `MoodSelector`, `useDemoGuard` and each page land in their own
    small lazy chunks (0.3–33 kB); no new monolithic bundle.
- No build warnings beyond the pre-existing chunk-size note for the charts chunk.
- `vite.config.js` binds `0.0.0.0`, allows the preview host and proxies `/api` to the
  Express server, so the app runs behind the platform preview without the browser ever
  calling `localhost`.
- Console cleanliness: the client test run reports no React key/prop warnings, no act()
  warnings from our components and no unhandled rejections. The only console output is
  React Router's v7 future-flag notices, which come from the router configuration used
  before this work.

### Not verified in this environment

No headless browser could be installed (`npx playwright install chromium` fails) and no
MongoDB is available, so: no real-browser screenshot/Lighthouse pass, and the legacy
Mongo-backed suites could not execute. Everything else above was run here.
