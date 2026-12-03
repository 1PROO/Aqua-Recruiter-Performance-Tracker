# PRD — Aqua Recruiter Performance Tracker

Status: v1.0 (planning) · Owner: Ahmed · Company: Aqua Technology International (https://aqua-waterfilter.com)

## 1. Purpose

An internal website that measures the performance of the company's recruiters using real funnel numbers instead of impressions. It answers three questions:

1. How is each recruiter performing? (calls → answered → interview → accepted → contract → still working after 30 days)
2. Which platforms (LinkedIn, Facebook, TikTok, ...) bring the most and the best candidates?
3. Which recruiter is strongest at hiring which kind of job? (used to suggest the best recruiter for a new hiring request)

Internal use only, single company. Not multi-tenant.

## 2. Users and roles

| Role | Count | Can do |
|---|---|---|
| `admin` | 1 | Everything: opens hiring requests, confirms manager decisions / contracts / training / work start, rates behavior, edits settings, job families, weights, creates and resets user accounts |
| `viewer` | 1 (company owner) | Read-only access to all dashboards, leaderboard, heatmap, reports. No edits. Never sees candidate phone numbers |
| `recruiter` | 5–10 | Registers candidates, logs calls, schedules interviews, marks recruiter-track decisions, sees own pipeline, own profile, and the team leaderboard |

Department managers do NOT have accounts. They interview candidates in real life and hand the admin a paper with accepted/rejected. The admin enters it into the system.

## 3. Language and branding

- Arabic first, RTL. English is supported through i18n files (switchable), but all copy is written in Arabic first.
- Branding comes from the company website: logo `https://aqua-waterfilter.com/wp-content/uploads/2022/03/Aqua-logo-1-1.png`, water/aqua identity (blue/teal + white/mint). Exact colors are extracted from the logo; see DESIGN_SYSTEM.md. All branding lives in one theme file so it can change without touching components.
- Mobile-first (recruiters work from phones), fully usable on desktop.

## 4. Jobs catalog

25 job titles. Each job has: family, level (`employee` / `team_lead` / `manager`), decision track, and volume type.

Titles: فني صيانة · مندوب تحصيل · مشرف تركيبات · تيم ليدر فنيين صيانة · كول سنتر · كول سنتر متابعة · تلي سيلز · محاسب · محاسب أوراق قبض · رئيس قسم أوراق القبض · منسق خطوط السير · تيم ليدر منسق خطوط السير · تيم ليدر كول سنتر · مدرب الفنيين · مدرب تطوير الموظفين · IT · IT Manager · سكرتارية تنفيذية · سكرتارية · مشرفة السكرتارية · أخصائي توظيف · أخصائي شئون عاملين · شئون قانونية · مدير شئون قانونية · سائقين

### 4.1 Decision track (who interviews and decides)

- `recruiter` track: فني صيانة, مندوب تحصيل, مشرف تركيبات. The recruiter interviews alone and decides accept/reject.
- `manager` track: every other job. The recruiter screens (phone + first filter), then sends the candidate to the department manager. The manager interviews offline; the admin records the manager's decision from the paper.

### 4.2 Volume type

- `bulk`: فني صيانة, مندوب تحصيل, تلي سيلز. Hired in large numbers; measured by volume and rates.
- `single`: everything else. Hired one at a time; measured by quality and speed to fill.

### 4.3 Job families (admin-editable)

Defaults (the admin can rename, regroup, and move jobs between families at any time from Settings; no code change):

1. Maintenance & Installation: فني صيانة, مشرف تركيبات, تيم ليدر فنيين صيانة, مدرب الفنيين
2. Collection & Finance: مندوب تحصيل, محاسب, محاسب أوراق قبض, رئيس قسم أوراق القبض
3. Call Center & Sales: كول سنتر, كول سنتر متابعة, تلي سيلز, تيم ليدر كول سنتر
4. Operations & Logistics: منسق خطوط السير, تيم ليدر منسق خطوط السير, سائقين
5. Admin & Secretarial: سكرتارية تنفيذية, سكرتارية, مشرفة السكرتارية
6. Technology: IT, IT Manager
7. HR, Legal & Training: أخصائي توظيف, أخصائي شئون عاملين, شئون قانونية, مدير شئون قانونية, مدرب تطوير الموظفين

Level is stored separately so hiring a manager is never compared against hiring an employee with the same yardstick.

## 5. Core concepts

### 5.1 Hiring request
Opened by the admin only. Fields: job, headcount needed, department, priority (low/normal/high/urgent), target date, notes. Status: open / closed / cancelled. **Open to all recruiters** (no assigned recruiter). Request progress = hired vs needed; time-to-close is measured.

### 5.2 Candidate
Registered by a recruiter against an open hiring request. Fields: full name (optional at first), phone (required), source (required), job (from request), recruiter owner (the registering recruiter). The owner gets credit for the candidate through the whole funnel.

Phone numbers are normalized to E.164 (Egypt default, accepts 01xxxxxxxxx and +20 forms).

Duplicate rule (default, admin-configurable): if the same phone is already an active candidate owned by another recruiter, registration is blocked for a claim window (default 14 days) and the user is told it is already taken (without exposing the other recruiter's notes).

### 5.3 Source
Mandatory on every candidate: LinkedIn, Facebook, TikTok, Instagram, WhatsApp group, job site, employee referral, walk-in, other (admin can add/disable sources). Used for the platform analytics.

### 5.4 Call log
Every call is logged with: outcome, note, time, optional next follow-up date.
Outcomes: `answered_interested`, `answered_not_interested`, `no_answer`, `wrong_number`, `call_back_later`, `busy`. No audio recording. Result + notes only.
A "call" button opens the phone dialer and a WhatsApp button opens `wa.me` for the same number.

### 5.5 Candidate lifecycle

```
new → contacted → interested → interview_scheduled → interview_attended
   → [recruiter track] accepted | rejected
   → [manager track]   sent_to_manager → accepted | rejected   (admin records manager decision)
accepted → contract_signed (admin) → training_attended (admin) → working (admin) → retained_30d
Terminal negatives: not_interested, unreachable, wrong_number, no_show, rejected, did_not_start, left_before_30d
```

Every transition is an append-only event with: who did it, actual event date (`occurred_at`), the date it was recorded (`recorded_at`), and an optional paper reference. Both dates exist because the admin often enters a manager's decision days after it happened, and time metrics must use the real date.

### 5.6 Who confirms what

| Step | Entered by | Confirmed by |
|---|---|---|
| Registered, called, interested, interview scheduled | Recruiter | — |
| Interview attended (recruiter-track jobs) | Recruiter | Admin can override |
| Manager interview attended + decision (manager-track jobs) | Admin (from manager's paper) | — |
| Recruiter-track accept/reject | Recruiter | — |
| Contract signed | Admin | — |
| Training attended / did not attend | Admin | — |
| Working started | Admin | — |
| 30-day retention (retained / left) | Admin | — (auto-flagged "due" by the system) |

The admin has a **Pending queue** screen listing: candidates sent to managers with no decision yet, accepted candidates with no contract confirmation, contracts without training confirmation, workers whose 30-day mark is due. Nothing should be able to rot silently.

## 6. Performance scoring

Scores are per recruiter, per period (default: current month; also all-time and custom range), and per job family.

### 6.1 Metrics

- Volume: leads registered and calls made, versus an admin-set target
- Reach rate: answered / calls
- Show rate: interviews attended / interviews scheduled
- Acceptance rate: accepted / interviews attended (recruiter-track) — informational for manager-track
- Screening quality (manager-track): accepted by manager / sent to manager
- Contract rate: contracts signed / accepted
- Retention-30: retained at 30 days / started work (the strongest signal; matures 30 days later and is shown as provisional until then)
- Speed (single jobs): days from request open (or candidate registered) to work start versus an admin-set target
- Behavior: 0–100 monthly rating by the admin only

### 6.2 Default weights (editable by the admin in Settings)

Bulk jobs: Volume 15 · Show rate 15 · Acceptance 15 · Contracts 20 · Retention-30 25 · Behavior 10

Single jobs: Screening quality 25 · Show rate 10 · Contracts 15 · Retention-30 25 · Speed 15 · Behavior 10

Each metric is normalized to 0–100 against admin-set targets, then weighted. If a metric has no data yet (for example retention for brand-new hires), it is excluded and the remaining weights are re-normalized; the score is labeled "provisional".

### 6.3 Minimum sample rule

Any rate shown with its denominator ("80% — 8 of 10"). If fewer than N candidates (default 5, editable) exist in a recruiter × family cell, the cell shows "insufficient data" instead of a verdict. This prevents "1 hire = 100% expert" nonsense.

### 6.4 Heatmap and recommendation

- Heatmap: recruiters (rows) × job families (columns), colored by score, number always printed in the cell (never color alone).
- When the admin opens a request, the system suggests the strongest recruiters for that job's family, with sample sizes and current workload.

## 7. Profiles and team visibility

Each user has a profile (social-network style): photo, display name, role, join date.

- Recruiter profile shows: score, funnel stats, monthly history chart, strongest families, badges (e.g., "Most interviews attended this month", "Best 30-day retention", "Most improved"), own behavior rating (visible to self + admin only).
- Team leaderboard: visible to **all recruiters** to motivate. Shows rank, score, and key counts. Never exposes candidate names/phones/notes or behavior scores of others.
- Admin setting for leaderboard: "full ranking" (default) or "top 3 + my position". Period selector: this month / last month / all-time.
- Viewer (owner) sees all of the above plus all reports. Never sees phone numbers.

## 8. Screens

Recruiter:
1. Login (username + PIN)
2. Home: today's follow-ups, quick-add candidate, my numbers this month
3. Candidates: list with filters by stage, request, source; kanban toggle
4. Candidate detail: calls timeline, status buttons, call + WhatsApp buttons, notes
5. Open hiring requests
6. My profile and performance
7. Team leaderboard

Admin (all of the above plus):
8. Hiring requests: create, edit, close, progress
9. Pending queue (confirmations)
10. Candidate confirmations: manager decision, contract, training, work start, 30-day result
11. Recruiters: create accounts, reset PIN, deactivate, rate behavior monthly
12. Analytics: funnel, platform/source analysis, heatmap, time in stage, request fulfillment
13. Settings: job families and jobs, sources, weights, targets, claim window, leaderboard visibility, min sample, theme/logo
14. Audit log

Viewer: read-only views of 12, 7, 8 (read), 6 of any recruiter.

## 9. Security and privacy

- Login: username + PIN (min 6 digits). Implemented on Supabase Auth using a synthetic internal email per username. Lockout after 5 failed attempts for 15 minutes. Admin can reset PINs.
- Row Level Security on every table. Recruiters can only read/write their own candidates, calls, and events. Aggregate team stats are exposed only through safe views/functions that contain no candidate data.
- The service-role key is server-only and never reaches the browser.
- Candidate phone numbers are personal data: no phone numbers in logs, URLs, analytics, or the viewer role.
- All admin actions and stage changes go to the audit log.

## 10. Non-goals (v1)

Audio call recording, department-manager accounts, multi-tenant, payroll, attendance-system integration, chat, public candidate application page, AI candidate scoring.

Possible later: weekly attendance Excel upload by the admin, integration with the company attendance system, WhatsApp API integration.

## 11. Phases

- Phase 1 (MVP): auth + roles, job catalog and families, hiring requests, candidates with phone normalization and duplicate rule, call logging, stage transitions, recruiter pipeline, admin confirmations and Pending queue.
- Phase 2: scoring engine, profiles, leaderboard, behavior rating, badges, viewer role.
- Phase 3: heatmap, recommendation engine, platform analytics, time-in-stage, exports (CSV/PDF), polish and onboarding.

## 12. Assumptions to confirm with the client

1. Interview attendance for recruiter-track jobs is entered by the recruiter (self-reported); admin can override. Alternative: admin confirms every attendance.
2. Duplicate claim window of 14 days.
3. Behavior rating is monthly, 0–100.
4. "Retained" means the person is still working on day 30 after the first working day.
5. Leaderboard is fully visible to all recruiters by default.
6. Business timezone is Africa/Cairo; week starts Saturday.

## 13. Success criteria

- A recruiter can register a candidate and log a call in under 20 seconds on a phone.
- The admin can see in one screen what is waiting for confirmation.
- The owner can open one page and see who is performing, with sample sizes, and which platform brings the best candidates.
- Any number on a dashboard can be traced back to underlying events.
