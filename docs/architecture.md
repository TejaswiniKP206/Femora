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
`services/phaseService.js` is the single source of truth for cycle-phase calculations; `GET /cycles/calendar` returns the phase for each date. Cycle Day 1 is a recorded period start; menstruation spans recorded dates (or today, if ongoing); ovulation is estimated about 14 days before the next predicted start; the estimated ovulation window runs from five days before that date through that day. Follicular and luteal phases fill the dates around menstruation and that window. Recorded dates always win. Current-cycle estimated phases use `status: estimated`; future cycle projections use `status: predicted` and are rendered separately.

Personalization uses a rolling average of up to the most recent six measured cycle lengths and the average of recorded period lengths. With only one recorded period the model explicitly falls back to a 28-day cycle and 5-day period, labelled low confidence; with no periods it makes no prediction. Recent min/max spread informs a variability window and confidence, rather than presenting a date as certain. Future period/phase dates are generated on demand across at least the next twelve months; nothing derived is persisted. `POST /cycles/toggle-day` marks/unmarks date-only values, merging adjacent periods and splitting a range when a middle date is unmarked. It validates ownership, future dates, overlaps and the 30-day period cap. Mood (`DailyMood`) and menstrual pain (`MenstrualPain`) remain the only daily tracking collections. Pain history is preserved when period dates change. Deleting an account cascades to both collections.

## Rule-based recommendations
`services/recommendationEngine.js`. Each curated item has `criteria` (diet, activity level, goals, sleep difficulty, interests, or `always`). An item matches if any specified criterion matches the user's saved preferences; each match adds a plain-language reason. Allergy tags and diet compatibility only exclude items. No machine learning.

## Telehealth
Directory of admin-added, verified providers with external https booking links. The module is isolated (`TelehealthProvider` model + two controller functions), so a real scheduling API can later be added behind the same route without touching other features.
