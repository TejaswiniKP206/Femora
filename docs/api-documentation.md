# API documentation

Base path: `/api`. Every endpoint below is implemented and covered by the server test suite unless noted.

**Conventions**

- Success: `{ "success": true, "data": {...}, "meta": {...}? }`
- Error: `{ "success": false, "error": { "code", "message", "details"? } }` (`details` = `[{field, message}]` for validation errors).
- Auth: HTTP-only cookies (`access_token` 15 min, `refresh_token` 7 days, path `/api/auth`).
- CSRF: every non-GET request must send `X-Requested-With: pcos-care-web`; if an `Origin` header is present it must be in `CLIENT_URL`.
- Dates: calendar days are `YYYY-MM-DD`; timestamps are ISO-8601.
- Pagination: `page` (default 1) and `limit`; responses include `meta: {page, limit, total}`.
- Status codes: 200/201 success, 400 validation, 401 unauthenticated, 403 forbidden/CSRF, 404 not found (also used when a record belongs to someone else), 409 conflict, 429 rate limited, 500 internal.

Legend: 🔓 public · 🔐 signed-in user · 🛡 moderator/admin · 👑 admin

## Health
| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | 🔓 | `{status, db}` |

## Auth (rate limited)
| Method | Path | Auth | Body / notes |
|---|---|---|---|
| POST | `/auth/register` | 🔓 | `displayName, email, password, confirmPassword, acceptTerms:true, dateOfBirth?, wellness?` → 201, sets cookies |
| POST | `/auth/login` | 🔓 | `email, password` → sets cookies |
| POST | `/auth/refresh` | cookie | rotates both cookies; fails if `tokenVersion` changed |
| POST | `/auth/logout` | any | revokes refresh tokens, clears cookies |
| GET | `/auth/me` | 🔐 | current user |

Password policy: ≥ 10 characters, with a letter and a number.

## Users
| Method | Path | Notes |
|---|---|---|
| GET | `/users/me` | 🔐 |
| PATCH | `/users/me` | 🔐 `displayName?, dateOfBirth? (nullable), wellness?` |
| PATCH | `/users/me/password` | 🔐 `currentPassword, newPassword`; signs out other devices |
| DELETE | `/users/me` | 🔐 body `{password}`; deletes the user and all linked data |

## Cycles (🔐, own records only)
| Method | Path | Notes |
|---|---|---|
| GET | `/cycles` | query `from,to,page,limit`; returns `cycles` (newest first, each with `cycleLengthDays`) and `stats` |
| POST | `/cycles` | `startDate, endDate?, flow?, cramps?, notes?` |
| POST | `/cycles/toggle-day` | `{date: YYYY-MM-DD}` marks or unmarks one period day; adjacent periods merge, middle-day removal splits |
| GET/PATCH/DELETE | `/cycles/:id` | |
| GET | `/cycles/phases` | four-phase model for the current cycle: `currentCycle`, `currentPhase`, `phases[]` (menstruation/follicular/ovulation/luteal with start/end/duration/`status` = recorded/ongoing/estimated/predicted/unavailable), `nextPeriod`, `predictedPeriods[]` (rolling future starts, ends, variability windows and confidence), `fertility` (estimate only, includes `disclaimer` and `uncertainty`), `sufficientData` |
| GET | `/cycles/calendar` | query `month=YYYY-MM` (defaults to current month); returns `month`, `days[]` (per date: `phase`, `cycleDay`, `status`, `isEstimate`, `isPredicted`, `isRecordedMenstruation`, `isOvulationDay`, `isFertileWindow`, `mood`, `moodEntry`, `pain`, `painEntry`, `isToday`), `phaseModel` |

Rules: start not in future; end ≥ start and not in future; period ≤ 30 days; duplicates/overlaps → 409. `cycleLengthDays` = days to the next recorded start (null for the newest). `POST /cycles/toggle-day` validates a date-only body with zod, checks user ownership and rejects future dates; adjacent days extend/merge a period, while unmarking a middle day splits it. Predictions use the average of up to the last six measured cycles and recorded period lengths. One recorded period falls back to a 28-day cycle and 5-day period with low confidence; no records produce no predictions. Recent cycle-length variation controls the displayed expected window and confidence. The phase model provides rolling future period dates and phase predictions for at least twelve months. `status: estimated` describes current-cycle estimates; `status: predicted` describes projected future cycles. Predictions are estimates only, recorded menstruation always wins, and missing period records are not proof that a period did not occur.

## Daily moods (🔐, own records only)
| Method | Path | Notes |
|---|---|---|
| GET | `/moods` | query `from,to,page,limit`; newest first |
| POST | `/moods` | `date (YYYY-MM-DD, not future), mood, notes?`; one primary mood per user per date — re-posting the same date updates the entry (201 created / 200 updated) |
| GET/PATCH/DELETE | `/moods/:id` | PATCH accepts `date?, mood?, notes?`; date collisions → 400 |

Moods: `happy, energetic, calm, neutral, anxious, irritable, sad, stressed, tired, low-mood`. Cross-user access → 404. Deleting your account deletes mood entries.

## Menstrual pain (🔐, own records only)
| Method | Path | Notes |
|---|---|---|
| GET | `/pain` | query `from,to,page,limit`; newest first |
| POST | `/pain` | `date (not future), intensity (int 1–10), notes?`; only on days inside a recorded period (else 400); upserts one entry per date |
| GET/PATCH/DELETE | `/pain/:id` | PATCH re-validates the menstruation rule for the target date |

Severity bands: 1–2 very mild, 3–4 mild, 5–6 moderate, 7–8 severe, 9–10 very severe. Pain entries are never auto-created and are preserved when period dates are edited (only new/changed dates re-validate). Missing entries are not treated as zero. Cross-user access → 404.

## Symptoms (🔐, own records only)
| Method | Path | Notes |
|---|---|---|
| GET | `/symptoms` | query `category, from, to, page, limit` |
| POST | `/symptoms` | `category, severity (int 1–5), recordedAt, customName (required for "other"), notes?, context?{sleepQuality?, stressLevel?}` |
| GET/PATCH/DELETE | `/symptoms/:id` | |

Categories: `acne-skin, fatigue-energy, mood, hair-growth, hair-thinning, menstrual-discomfort, sleep-quality, cravings-appetite, exercise-activity, other`.

## Dashboard & insights (🔐)
| Method | Path | Notes |
|---|---|---|
| GET | `/dashboard/summary` | stats, chart data, recent items, top 3 suggestions, 3 resources, `hasCycleData/hasSymptomData/hasMoodData/hasPainData`, `phaseModel`, `moodStats`, `painStats`, `recentMoods`, `recentPain` |
| GET | `/insights/cycles` | `months` (1–60, default 12) |
| GET | `/insights/symptoms` | `days` (7–730, default 90) or `from/to`; frequency, weekly average severity, period starts |
| GET | `/insights/moods` | `days` (7–730, default 90) or `from/to`; totals, most frequent mood, distribution, monthly and per-cycle-phase distribution, note about interpretation limits |
| GET | `/insights/pain` | `days` (7–730, default 90) or `from/to`; totals, average/max/min, intensity trend, per-cycle comparison, note about missing ≠ zero |

## Recommendations (🔐)
| Method | Path | Notes |
|---|---|---|
| GET | `/recommendations` | matched to the user's saved preferences, dismissed items excluded; each has `reason`, `source`, `reviewDate`, `saved` |
| GET | `/recommendations/mine` | saved items |
| POST | `/recommendations/:id/save` | |
| POST | `/recommendations/:id/dismiss` | |
| DELETE | `/recommendations/:id/state` | un-save / un-dismiss (extra endpoint used by the UI) |

## Educational resources
| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/resources` | 🔓 | `q, category, page, limit`; `bookmarked` is set when signed in |
| GET | `/resources/categories` | 🔓 | with counts |
| GET | `/resources/bookmarks` | 🔐 | |
| GET | `/resources/:id` | 🔓 | |
| POST / DELETE | `/resources/:id/bookmark` | 🔐 | |

## Community (🔐)
| Method | Path | Notes |
|---|---|---|
| GET | `/community/posts` | `q, tag, mine, page, limit`; hides removed posts |
| POST | `/community/posts` | `content (3–3000), displayName? (pseudonym), tags? (≤5)`; rate limited |
| GET | `/community/posts/:id` | with comments |
| PATCH / DELETE | `/community/posts/:id` | author only (403 otherwise) |
| POST | `/community/posts/:id/comments` | rate limited |
| PATCH / DELETE | `/community/comments/:id` | author only |
| POST | `/community/posts/:id/reactions` | `{type: support\|hug\|helpful}`; toggles |
| POST | `/community/reports` | `contentType, contentId, reason, details?`; one report per user per item; cannot report own content |
| GET | `/community/reports` | 🛡 `status=open\|resolved\|dismissed` |
| PATCH | `/community/reports/:id` | 🛡 `{action: remove\|dismiss}` |

Responses never include author ids or emails — only the display name chosen for that post/comment. Text has HTML tags and control characters stripped.

## Telehealth
| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/telehealth/providers` | 🔐 | verified providers only; `configured:false` + empty list when none exist |
| POST | `/telehealth/providers` | 👑 | `name, specialty, description, bookingUrl (https), verificationStatus?, lastVerifiedAt?` |
| DELETE | `/telehealth/providers/:id` | 👑 | |

No provider API integration exists; providers are external links only.

## Demo (public, read-only)

Deterministic, in-memory fixtures for a fictional persona (Ananya Sharma) covering a rolling 12-month PCOS journey. No authentication is required and **nothing is written to the database** — the demo layer never opens a database connection.

All routes are prefixed `/api/demo`. Mutating verbs are rejected with `400 DEMO_READ_ONLY`; query parameters that could reference another account (`user`, `userId`) are stripped, and record ids must match the fixture shape (`demo-resource-*`, `demo-post-*`).

| Method | Path | Purpose |
|---|---|---|
| GET | `/demo/session` | Fictional profile, dataset depth, disclosure |
| POST | `/demo/session` | Acknowledge a client-side demo session (no writes) |
| POST | `/demo/session/reset` | Acknowledge a reset to the seeded state (no writes) |
| DELETE | `/demo/session` | End the demo session marker |
| GET | `/demo/cycles` | Cycle history + the same calculated stats as `/cycles` |
| GET | `/demo/cycles/phases` | Four-phase model and rolling predictions from demo fixtures (recorded, estimated and predicted dates) |
| GET | `/demo/cycles/calendar?month=YYYY-MM` | Calendar days with mood/pain markers |
| GET | `/demo/moods`, `/demo/pain`, `/demo/symptoms` | Daily records (paginated) |
| GET | `/demo/dashboard/summary` | Overview payload incl. 12-month history summary |
| GET | `/demo/insights/{cycles,symptoms,moods,pain}` | Same analytics as the authenticated endpoints |
| GET | `/demo/recommendations`, `/demo/recommendations/mine` | Curated suggestions via the real rule engine |
| GET | `/demo/resources`, `/demo/resources/categories`, `/demo/resources/:id` | Educational library |
| GET | `/demo/resources/bookmarks` | Empty list (bookmarks are disabled in demo mode) |
| GET | `/demo/community/posts`, `/demo/community/posts/:id` | 17 fictional posts with threaded comments |
| GET | `/demo/telehealth/providers` | Clearly labelled illustrative directory cards |

## Not implemented
Appointment booking APIs, video consultations, admin UI for managing providers (use the API), email verification and password reset.
