# Architecture

```mermaid
flowchart LR
  B[Browser: React + Vite SPA] -- "HTTPS, JSON, HTTP-only cookies" --> A[Express REST API]
  A --> M[(MongoDB / Atlas)]
  B -. "plain links" .-> T[External telehealth sites]
  B -. "plain links" .-> S[WHO / NHS source pages]
```

## Layers

| Layer | Location | Responsibility |
|---|---|---|
| Routes | `server/routes` | URL → middleware chain → controller |
| Middleware | `server/middleware` | auth, role checks, zod validation, CSRF header/origin check, rate limits, error handler |
| Controllers | `server/controllers` | HTTP in/out only |
| Services | `server/services` | business logic: cycle lengths/stats, insights, rule engine, cascade deletion, seeding |
| Models | `server/models` | Mongoose schemas, indexes, validation |
| Data | `server/data` | curated recommendations and resources (seeded, not user data) |

Client: pages (`client/src/pages`) call the API through `services/api.js` (Axios, cookies, CSRF header, one silent refresh on 401). `AuthContext` holds the session; `ProtectedRoute` guards `/app/*`.

## Authentication flow
1. `register`/`login` verify input (zod), hash/compare with bcrypt, then set `access_token` (15 min JWT) and `refresh_token` (7 day JWT, path `/api/auth`) as HTTP-only cookies.
2. `requireAuth` verifies the access token and loads the user; the user id used for every query comes from the token, never the request.
3. On 401 the client calls `/auth/refresh` once. Refresh tokens carry the user's `tokenVersion`; logout and password change increment it, revoking them.
4. CSRF: mutating requests need `X-Requested-With: pcos-care-web` (not sendable cross-origin without a CORS preflight, which only `CLIENT_URL` passes) and an allow-listed `Origin`.

## Ownership
All private collections are queried with `{ _id, user: req.user._id }`; a record belonging to someone else yields 404. Community responses omit author ids; edit/delete compare the author server-side.

## Four-phase cycle engine
`services/phaseService.js` is the single source of truth for cycle-phase calculations (there is no second calculator in the client — the calendar renders what `GET /cycles/calendar` returns). Cycle Day 1 is a recorded period start; menstruation spans recorded dates (or today, if ongoing); ovulation day is estimated as next expected period − 14 days; the estimated fertile window runs from five days before the estimated ovulation day through that day; follicular runs from the day after menstruation to the day before the fertile window; luteal from the day after ovulation to the day before the next expected period. Recorded dates always win over estimates, and projected future cycles (for calendar months beyond the estimate) are derived deterministically from the same averages and labelled `isEstimate`.

Personalization: cycle length is the difference between consecutive recorded starts; estimates use a rolling average of the most recent (≤ 6) measured cycles and require ≥ 3 measured cycles — otherwise follicular/ovulation/luteal phases, the next-period prediction and the fertile window are reported as unavailable rather than defaulting to 28 days. Prediction uncertainty is `low` / `medium` / `high` from recent variation (≥ 5 / ≥ 8 days) and surfaced for PCOS-aware caution. Recorded (user-entered), calculated (derived from history) and estimated (model output) dates are distinguished everywhere (`status` on phases and `isEstimate`/`isRecordedMenstruation` on calendar days). Nothing derived is stored — predictions are computed on demand from current records; mood (`DailyMood`) and menstrual pain (`MenstrualPain`) are the only new persisted collections. Pain recording is gated server-side to recorded menstruation days and pain history is preserved when period dates are edited. Deleting an account cascades to both collections.

## Rule-based recommendations
`services/recommendationEngine.js`. Each curated item has `criteria` (diet, activity level, goals, sleep difficulty, interests, or `always`). An item matches if any specified criterion matches the user's saved preferences; each match adds a plain-language reason. Allergy tags and diet compatibility only exclude items. No machine learning.

## Telehealth
Directory of admin-added, verified providers with external https booking links. The module is isolated (`TelehealthProvider` model + two controller functions), so a real scheduling API can later be added behind the same route without touching other features.
