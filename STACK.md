# STACK — Aqua Recruiter Tracker

Versions: use the latest stable at scaffold time, pin exact versions in `package.json`, and record them in PROGRESS.md. Do not rely on memory for versions; check.

## 1. Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js (App Router), React, TypeScript `strict` | Server Components by default; Server Actions for mutations |
| Styling | Tailwind CSS + CSS variables for theme | RTL via logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `start`, `end`) |
| UI kit | shadcn/ui (Radix) copied into `components/ui` | Themed only through tokens (see DESIGN_SYSTEM.md) |
| Backend / DB | Supabase: Postgres, Auth, RLS | Choose an EU region (e.g. Frankfurt) for latency from Egypt |
| Supabase client | `@supabase/ssr` + `@supabase/supabase-js` | Server client in server code; browser client only for realtime if needed |
| Validation | Zod | Shared schemas between forms and server actions |
| Forms | react-hook-form + zod resolver | |
| Tables | TanStack Table | Candidate lists, admin tables |
| Charts | Recharts | Funnel, trends, heatmap (custom grid) |
| i18n | next-intl | `ar` default, `en` optional |
| Dates | date-fns + date-fns-tz | Store `timestamptz` in UTC; display in `Africa/Cairo` |
| Phones | libphonenumber-js | Default region `EG`; store E.164 |
| Icons | lucide-react | |
| Package manager | pnpm | |
| Hosting | Vercel (preview deployment per branch) | |
| Testing | Vitest for scoring/phone/pure logic; Playwright for 3–4 critical flows | Not 100% coverage; test what is easy to get wrong |
| Lint/format | ESLint + Prettier | `pnpm lint`, `pnpm typecheck`, `pnpm build` must pass before any merge |

## 2. Repository layout

```
/
├─ AGENTS.md  PRD.md  STACK.md  DESIGN_SYSTEM.md  GIT_WORKFLOW.md  TASKS.md  PROGRESS.md
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/
│  │  ├─ (app)/                  # authenticated shell
│  │  │  ├─ home/  candidates/  requests/  leaderboard/  profile/[id]/
│  │  │  └─ admin/  (pending, requests, recruiters, analytics, settings, audit)
│  │  └─ api/                    # only if a Route Handler is truly needed
│  ├─ components/ui/             # design-system primitives (lane F)
│  ├─ components/features/       # feature components, grouped by feature
│  ├─ lib/
│  │  ├─ supabase/               # server.ts, browser.ts, middleware helpers
│  │  ├─ scoring/                # pure functions, unit-tested
│  │  ├─ phone.ts  dates.ts  permissions.ts
│  │  └─ theme/                  # theme.ts (brand tokens) — single source
│  ├─ i18n/  messages/ar.json  messages/en.json
│  └─ types/                     # generated DB types live in database.types.ts
├─ supabase/
│  ├─ migrations/                # timestamped SQL, one writer lane only
│  ├─ seed.sql                   # jobs, families, sources
│  └─ config.toml
├─ e2e/
└─ .github/workflows/ci.yml
```

## 3. Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=     # server only, never NEXT_PUBLIC
APP_TIMEZONE=Africa/Cairo
```
`.env.local` is never committed. `.env.example` is committed with empty values.

## 4. Authentication design

- Supabase Auth with email+password, where the "email" is synthetic: `{username}@aqua-tracker.internal` and the password is the PIN (min 6 digits).
- Only the admin creates users (server action using the service-role key). No public sign-up. Disable sign-up in Supabase settings.
- Lockout: `login_attempts` table + server-side check before calling sign-in (5 failures → 15 min lock).
- Roles live in `profiles.role` and are enforced by RLS, not only by UI.
- Middleware refreshes the session and redirects unauthenticated users to `/login`.

## 5. Database schema (v1)

All tables have `id uuid pk default gen_random_uuid()`, `created_at timestamptz default now()`. RLS enabled on all.

**profiles**: `id` (= auth.users.id), `username` unique, `display_name`, `role` enum(`admin`,`viewer`,`recruiter`), `avatar_url`, `is_active`.

**job_families**: `name_ar`, `name_en`, `sort_order`.

**jobs**: `title_ar`, `title_en`, `family_id`, `level` enum(`employee`,`team_lead`,`manager`), `decision_track` enum(`recruiter`,`manager`), `volume_type` enum(`bulk`,`single`), `is_active`.

**sources**: `name_ar`, `name_en`, `is_active`.

**hiring_requests**: `job_id`, `department`, `headcount`, `priority` enum(`low`,`normal`,`high`,`urgent`), `target_date`, `status` enum(`open`,`closed`,`cancelled`), `notes`, `created_by`, `closed_at`.

**candidates**: `request_id`, `job_id` (denormalized for reporting), `owner_id` → profiles, `full_name`, `phone_e164`, `phone_raw`, `source_id`, `stage` enum (see below), `stage_changed_at`.

**call_logs**: `candidate_id`, `recruiter_id`, `outcome` enum(`answered_interested`,`answered_not_interested`,`no_answer`,`wrong_number`,`call_back_later`,`busy`), `note`, `called_at`, `next_followup_at`.

**candidate_events** (append-only, source of truth for funnel metrics): `candidate_id`, `event_type`, `from_stage`, `to_stage`, `actor_id`, `occurred_at` (real-world date), `recorded_at` (default now()), `paper_ref`, `note`.

**interviews**: `candidate_id`, `scheduled_at`, `interviewer_type` enum(`recruiter`,`dept_manager`), `manager_name`, `attended` bool null, `decision` enum(`pending`,`accepted`,`rejected`), `decision_at`, `decided_recorded_by`.

**employments**: `candidate_id` unique, `contract_signed_at`, `training_status` enum(`pending`,`attended`,`not_attended`), `training_at`, `work_started_at`, `retention_due_at` (= work_started_at + 30 days), `retention_status` enum(`pending`,`retained`,`left`), `left_at`.

**behavior_ratings**: `recruiter_id`, `month` (date, first of month), `score` 0–100, `note`, `rated_by`. Unique(`recruiter_id`,`month`).

**settings**: `key` unique, `value jsonb`. Keys: `score_weights_bulk`, `score_weights_single`, `score_targets`, `min_sample`, `claim_window_days`, `leaderboard_mode`, `retention_days` (30).

**audit_log**: `actor_id`, `action`, `entity`, `entity_id`, `before jsonb`, `after jsonb`.

**login_attempts**: `username`, `attempted_at`, `success`.

### Stage enum
`new, contacted, interested, interview_scheduled, interview_attended, sent_to_manager, accepted, contract_signed, training_attended, working, retained_30d` plus terminal: `not_interested, unreachable, wrong_number, no_show, rejected, did_not_start, left_before_30d`.

### Views / functions
- `v_recruiter_funnel`: counts per recruiter × family × period, derived only from `candidate_events`.
- `v_team_leaderboard`: aggregate-only, safe for all recruiters (no candidate data).
- RPC `register_candidate(...)`: normalizes phone, enforces duplicate/claim window, inserts candidate + first event atomically.
- RPC `transition_candidate(...)`: validates allowed transitions by role and decision track, writes event + audit row atomically.
Scoring math lives in `lib/scoring` (pure TypeScript, unit-tested); SQL views supply counts only.

### RLS summary
- recruiter: select/insert/update own candidates, calls, interviews; read-only on open requests and jobs; read leaderboard views.
- admin: full access.
- viewer: select only, through views that exclude `phone_*`; no write.
- `candidate_events`: insert via RPC only; no update, no delete for anyone.

## 6. Performance and quality rules

- Lists paginate server-side; no unbounded selects.
- Indexes: `candidates(owner_id, stage)`, `candidates(phone_e164)`, `candidate_events(candidate_id, occurred_at)`, `call_logs(candidate_id, called_at)`, `employments(retention_due_at)`.
- No N+1 queries in server components. Prefer a view or RPC.
- Every mutation validates with Zod on the server, even if the client validated.

## 7. CI

`.github/workflows/ci.yml` runs on every PR: install, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. A failing check blocks merge by convention (and by branch rule when available).
