# Femora

**A PCOS self-management and community support web application.** Femora brings cycle and symptom tracking, educational resources, general wellness suggestions, and peer support into one place.

> **Health disclaimer:** Femora is for information, education, and self-management only. It does not diagnose PCOS, prescribe treatment, or replace a qualified healthcare professional. Cycle estimates are uncertain and must not be used to determine fertility or contraception. If you are concerned about your health, seek professional advice; in an emergency, contact local emergency services.

## The problem

Polycystic ovary syndrome (PCOS) is a common hormonal condition that can affect people of reproductive age. Its presentation varies: people may experience irregular periods, acne, excess hair growth, thinning hair, or other concerns, and not everyone has the same symptoms. These symptoms can also have other causes; diagnosis requires assessment by a healthcare professional. Prevalence estimates vary by population and diagnostic criteria. See the [World Health Organization's PCOS fact sheet](https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome/) for more information.

Managing these experiences can involve tracking changes over time, remembering details for appointments, finding reliable explanations, and seeking support. Those activities are often spread across separate trackers, notes, websites, and forums. Information online can be difficult to evaluate, and peer experiences are not a substitute for individualized care.

Femora is a student-built web project that aims to make these activities easier to navigate together. It is useful whether or not a person has a PCOS diagnosis: users can record their own observations, view summaries, explore source-linked information, and participate in a community. It is not a clinical tool or a replacement for a care team.

## What Femora offers

| Area | What users can do |
|---|---|
| **Account and profile** | Register and sign in; update profile and wellness preferences, change password, or delete the account and linked data. |
| **Cycle tracking** | Add, edit, and delete period records, including ongoing periods; view a four-phase interactive calendar (menstruation, follicular, ovulation, luteal) with recorded vs estimated dates, measured cycle lengths, and clearly labelled estimates when sufficient history exists. |
| **Daily mood** | Record one primary mood per day (10 moods, each with a custom 2D illustration) from any calendar date, edit or delete it, and see mood patterns and per-cycle-phase distribution from actual records. |
| **Menstrual pain** | Record pain intensity 1–10 on days within a recorded period (severity bands very mild to very severe), edit or delete it, and see average/max and per-cycle comparisons. |
| **Fertility insights** | See an estimated ovulation day and fertile window derived from your recorded history only when enough data exists — labelled as estimates with uncertainty and a disclaimer. Never a pregnancy probability, never a contraceptive recommendation. |
| **Symptom tracking** | Log a category, severity from 1–5, notes, and optional sleep or stress context; filter and edit past entries. |
| **Dashboard and insights** | See summaries and charts based on recorded data, with empty states rather than invented values. |
| **Wellness suggestions** | Receive rule-based suggestions matched to saved preferences, with explanations and source links; save or dismiss them. |
| **Education** | Search and filter project-written overviews linked to sources such as WHO and NHS, and bookmark resources. |
| **Community** | Share posts and comments under a chosen display name, react, and report content; moderators can review reports. |
| **Telehealth directory** | Browse external providers when configured. Femora does not book appointments or provide consultations. The directory is empty by default. |

## Design system

All surfaces come from one centralised token set so no page drifts back to a plain white card:

| Token | Value | Used for |
|---|---|---|
| `canvas` / `warm` | `#FFF7F0` | application background, warm sections |
| `cream` | `#FFF4EC` | sidebar chrome, editorial headers, selected pickers |
| `surface` (primary card) | `#FFF9F4` | main information cards |
| `surface-secondary` | `#FFF4EC` | nested panels, secondary cards, chart containers |
| `surface-elevated` | `#FFFEFC` | inputs, modals, near-white elevation only |
| `surface-blush` | `#FCECEF` | selected states, demo indicator, wellness highlights |
| `surface-lavender` / `surface-peach` | `#F2EDF9` / `#FFF0E5` | contextual secondary information |
| `surface-sage` | `#EFF5EC` | positive wellness indicators |
| `line` / `line-subtle` | `rgba(115,91,86,.12)` / `.07` | borders |
| `ink` / `ink-soft` / `ink-muted` / `ink-accent` | `#514343` / `#887A78` / `#A99A96` / `#80678E` | type |

Component classes (`.card`, `.card-sage`, `.panel`, `.input`, `.segmented`, `.dialog-surface`, `.picker`, `.demo-pill`) live in `client/src/index.css`; Tailwind tokens live in `client/tailwind.config.js`. Mood visuals are ten hand-built flat SVGs in `client/src/components/illustrations/MoodIllustration.jsx` — no Unicode emoji are used anywhere in the UI.

See [`docs/implementation-report.md`](docs/implementation-report.md) for the full surface audit, demo architecture and test results, and [`docs/mood-illustrations.png`](docs/mood-illustrations.png) for the illustration sheet.

## Explore Demo

The login page (and the landing page) offer **Explore Demo**. It opens a fully populated fictional account — Ananya Sharma, 25, a hypothetical PCOS journey with a rolling 12-month history — with no registration, email or password.

- Data comes from a dedicated read-only demo layer (`server/services/demo/*`, `server/routes/demo.js`): seeded fixtures generated in memory from "today", never written to MongoDB and never mixed with real accounts.
- The demo session is kept in `sessionStorage`, separate from the HTTP-only auth cookies, so demo and authenticated states cannot be confused. Refreshing preserves it; **Exit demo** and **Reset demo** only clear demo state and leave any real session untouched.
- Every page renders through the same components and API contract (`/api/demo/*` mirrors `/api/*`), so charts, the calendar and summaries are derived from the same records by the same services.
- Writes are blocked in the client and rejected on the server (`400 DEMO_READ_ONLY`); role-restricted routes are never granted to a demo visitor.

## How the project works

1. **Record:** A signed-in user enters period dates and symptoms. Entries are self-reported, so summaries depend on what has actually been recorded.
2. **Understand:** The API calculates cycle lengths from consecutive recorded period start dates. With at least three measured cycles, it shows the four phases, a rough next-period window, an estimated ovulation day, and an estimated fertile window, using a rolling average of up to the six most recent measured cycles. Missing entries and irregular cycles can make these estimates misleading; they never confirm ovulation, never indicate a diagnosis, and never include a pregnancy probability. Femora does not assume a 28-day cycle, and it withholds estimates entirely when there is not enough history.
3. **Explore:** The recommendation engine applies predefined rules to saved preferences such as diet, activity, goals, sleep, and interests. Diet and allergy tags can exclude suggestions. These are general wellness ideas, **not machine learning, personalized medical advice, or treatment**.
4. **Learn and connect:** Seeded educational summaries link to external sources. Community posts represent individual experiences and may be inaccurate. Reporting and moderator review help manage content but cannot eliminate harmful information.

The project includes no clinical dataset or trained model. Curated resources and suggestions live in `server/data/`; their summaries have not been clinically reviewed. A review date records a developer's source check, not clinical approval. Users should consult the linked source and their healthcare professional when making health decisions.

## Architecture and technology

```mermaid
flowchart LR
  B[React browser app] -- JSON and HTTP-only cookies --> A[Express REST API]
  A --> M[(MongoDB)]
  B -. external links .-> S[Educational sources and telehealth sites]
```

- **Frontend:** React, Vite, React Router, Tailwind CSS, Recharts, Axios, and React Hook Form.
- **Backend:** Node.js, Express, Mongoose, and Zod validation.
- **Database:** MongoDB for accounts, user records, reference content, and community data.
- **Authentication:** bcrypt password hashes and short-lived JWT access and refresh tokens in HTTP-only cookies.
- **Tests:** Vitest and React Testing Library for the client; Vitest and Supertest for the server.

The client calls the API; routes and middleware handle authentication and validation, controllers handle HTTP requests, and services implement business logic. See [architecture](docs/architecture.md) and the [API reference](docs/api-documentation.md) for details.

```text
Femora/
├── client/               React application
│   ├── public/           Static assets
│   └── src/              Pages, components, contexts, API client, and tests
├── server/
│   ├── config/           Environment validation and database connection
│   ├── controllers/      HTTP handlers
│   ├── data/             Curated recommendations and resources
│   ├── middleware/       Authentication, validation, CSRF, and rate limits
│   ├── models/            MongoDB schemas
│   ├── routes/            API routes
│   ├── scripts/           Seed and role-management scripts
│   ├── services/          Tracking, insights, recommendations, and deletion logic
│   └── tests/             API and service tests
└── docs/                  Architecture and API documentation
```

## Getting started

### Prerequisites

- Node.js 18 or later and npm.
- A running MongoDB instance, local or hosted (for example, MongoDB Atlas).
- Two different random secrets, each at least 32 characters long. Generate each separately with:

  ```sh
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

### 1. Clone and configure the API

```sh
git clone https://github.com/Harithdn/Femora.git
cd Femora/server
npm ci
cp .env.example .env
```

On Windows Command Prompt, use `copy .env.example .env` instead of `cp`. Edit `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, and `JWT_REFRESH_SECRET`. The example database name `pcos_care` is retained for compatibility with existing installations; changing the database name points to a different database and does not migrate data. Ensure MongoDB is running and reachable, then run:

```sh
npm run seed  # upserts curated recommendations and educational resources
npm run dev   # API: http://localhost:5000
```

Seeding can be repeated to update the reference content. It does not configure telehealth providers or create sample users.

### 2. Configure and start the client

In a second terminal, from the repository root:

```sh
cd client
npm ci
cp .env.example .env  # Windows Command Prompt: copy .env.example .env
npm run dev           # app: http://localhost:5173
```

Open the client URL, create an account, and start recording. The default client API URL is `http://localhost:5000/api`; change it if the API runs elsewhere. If the browser origin differs from the default, add it to `CLIENT_URL` in the server environment and restart the server.

### Environment variables

| Location | Variable | Purpose |
|---|---|---|
| Server | `NODE_ENV` | `development`, `test`, or `production`. |
| Server | `PORT` | API port; defaults to `5000`. |
| Server | `MONGODB_URI` | MongoDB connection string. |
| Server | `JWT_SECRET`, `JWT_REFRESH_SECRET` | Different secrets of at least 32 characters each. |
| Server | `CLIENT_URL` | Allowed browser origin(s), comma-separated, without trailing slashes. |
| Server | `COOKIE_SAMESITE` | Optional `lax`, `strict`, or `none`; defaults to `lax` in development and `none` in production. |
| Client | `VITE_API_URL` | API base URL, including `/api`. |

See [`server/.env.example`](server/.env.example) and [`client/.env.example`](client/.env.example). Never commit real `.env` files, credentials, or health records.

### Moderation roles

After a user has registered, an operator can assign a role from the `server` directory:

```sh
npm run set-role -- user@example.com moderator
# Alternative roles: admin or user
```

Provider management is available through the admin API, not an admin UI. Only verified provider entries appear in the directory. The [API reference](docs/api-documentation.md) describes the endpoints.

## API and security

The API is rooted at `/api` and covers authentication, users, cycles, symptoms, insights, recommendations, resources, community, moderation, and telehealth. See the [full endpoint reference](docs/api-documentation.md) for requests, permissions, and responses. For compatibility, state-changing requests still require the legacy `X-Requested-With: pcos-care-web` header; the client sends it automatically.

Femora uses password hashing, HTTP-only cookies, refresh-token revocation, CSRF and origin checks, restricted CORS, validation, rate limits, and ownership checks for private records. Community responses omit author IDs and email addresses, but a pseudonym does not guarantee anonymity: users can identify themselves through what they post. Account deletion removes associated data, including the user's posts and their associated comments and reactions.

These measures reduce risk but do not guarantee security or compliance with health-data laws. A real deployment needs appropriate security, privacy, legal, and operational review, including a plan for backups and retention.

## Testing

Run the client tests and production build from the repository root:

```sh
cd client
npm ci
npm test
npm run build
```

In another terminal, from the repository root, run the server suite against a reachable MongoDB instance:

```sh
cd server
npm ci
npm test
```

**The server tests drop and clear their database.** By default they use `mongodb://127.0.0.1:27017/pcos_care_test`. To use a different test database, set `MONGODB_URI_TEST` before running the tests; it must be a dedicated disposable database, never development or production data. Tests use synthetic fixtures. The suites cover authentication, tracking, recommendations, community flows, the four-phase engine (`tests/phases.test.js`, pure unit tests that need no database), and the mood/pain/phase APIs (`tests/cycle-tracking.test.js`). There are currently no end-to-end browser tests or automated accessibility audit.

## Limitations and future work

- Records and summaries are only as complete and accurate as user input. Estimates can be unreliable, particularly with irregular cycles.
- Suggestions are curated and rule-based; neither they nor community content are clinical advice. Educational summaries need ongoing source maintenance and clinical review.
- There is no email verification, password reset, data export, wearable integration, native mobile app, or clinical-system integration.
- Telehealth is limited to external links, with no configured provider by default, integrated scheduling, or video consultation.
- Proposed improvements include stronger privacy and moderation tools, accessibility and usability evaluation, multilingual content, exportable reports, and carefully evaluated integrations. These are not currently available.

## Deployment

A possible deployment is MongoDB Atlas, an Express web service on Render, and the Vite client on Vercel. Configure the server environment variables and allowed client origin, seed reference content once, set the client `VITE_API_URL` to the public API URL (including `/api`), and verify registration, login, and refresh. `client/vercel.json` includes a single-page-app rewrite. Cross-site cookies require appropriate `SameSite` and `Secure` settings; browsers may block third-party cookies, so a shared parent domain can be more reliable. Deployment requires additional security and privacy review and should not be assumed production-ready.

## Contributing

Open an issue or pull request explaining the change. Run the relevant tests and client build, document behavior changes, and use synthetic data only. Do not commit secrets or real health data.

## License

No license has been selected; all rights are reserved until one is added.
