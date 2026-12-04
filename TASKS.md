# TASKS.md — Backlog (edited by the orchestrator only)

Status: `todo` · `doing` · `review` · `done` · `blocked`
Lane letters: A Database · B Auth & Shell · C Recruiter · D Admin · E Scoring & Analytics · F UI System

Parallel rule: run at most 3 tasks at once, from different lanes, with no dependency between them.

## Phase 0 — Foundation (mostly sequential)

| ID | Lane | Task | Depends | Status |
|---|---|---|---|---|
| 0-01 | Orchestrator | Scaffold Next.js + TS strict + Tailwind + pnpm + ESLint/Prettier + Vitest; add `.env.example`, CI workflow; commit docs; create repo, `develop`, first tag `v0.0.1` | — | done |
| F-01 | F | Download logo to `public/brand/`, extract brand colors, fill tokens in `globals.css` + `theme.ts`, load IBM Plex Sans Arabic, RTL base layout | 0-01 | done |
| A-01 | A | Supabase project config; migration 1: enums, `profiles`, `job_families`, `jobs`, `sources`, `settings`; seed 25 jobs, 7 families, default sources, default settings | 0-01 | done |
| B-01 | B | Supabase clients (server/browser), middleware session refresh, route groups, i18n plumbing (ar default, en optional), RTL `<html dir>` | 0-01 | done |

## Phase 1 — MVP

| ID | Lane | Task | Depends | Status |
|---|---|---|---|---|
| A-02 | A | Migration 2: `hiring_requests`, `candidates`, `call_logs`, `candidate_events`, `interviews`, `employments`, `audit_log`, `login_attempts`; indexes | A-01 | done |
| A-03 | A | RLS policies for all tables per STACK.md §5 (recruiter / admin / viewer) + tests with SQL or pgTAP | A-02 | done |
| A-04 | A | RPCs: `register_candidate` (phone normalization check, duplicate/claim window), `transition_candidate` (role + track validation, event + audit) | A-03 | done |
| A-05 | A | Generate `database.types.ts`; seed script for demo data (3 recruiters, 30 candidates across stages) | A-04 | done |
| F-02 | F | UI primitives batch 1: Button, Input, PhoneInput, PinInput, Select, Card, Badge/StageChip, Dialog, Drawer, Toast, Skeleton, EmptyState | F-01 | done |
| B-02 | B | Login page (username + PIN), lockout flow, logout, role-aware redirect, app shell (bottom tabs mobile / sidebar desktop) | B-01, A-03, F-02 | done |
| D-01 | D | Admin: create/deactivate recruiters and viewer, reset PIN (service-role server action), role assignment | B-02 | done |
| D-02 | D | Admin: hiring requests create/edit/close with progress bar | A-04, F-02, B-02 | done |
| C-01 | C | Open requests list + request detail (recruiter view) | D-02 | done |
| C-02 | C | Quick-add candidate (phone, source, request) with duplicate message | A-04, F-02, B-02 | done |
| C-03 | C | Candidates list: filters (stage, request, source), search by name/phone, kanban toggle | C-02 | done |
| C-04 | C | Candidate detail: timeline, Call + WhatsApp buttons, call result sheet, follow-up date, stage actions allowed for recruiter | C-02 | done |
| C-05 | C | Interview scheduling + attendance + recruiter-track accept/reject; send-to-manager for manager-track jobs | C-04 | done |
| C-06 | C | Home: today's follow-ups, quick add, my month numbers | C-04 | done |
| D-03 | D | Pending queue screen (4 groups: awaiting manager decision, awaiting contract, awaiting training/work start, 30-day due) | C-05 | done |
| D-04 | D | Admin confirmations: manager decision from paper (date + paper ref), contract, training, work start, retention result | D-03 | done |
| D-05 | D | Audit log screen | A-04 | done |
| 1-99 | Orchestrator | Phase 1 QA pass, Playwright flows (login, add candidate + call, manager decision, contract), merge to `main`, tag `v0.1.0` | all Phase 1 | done |

## Phase 2 — Scoring, profiles, leaderboard

| ID | Lane | Task | Depends | Status |
|---|---|---|---|---|
| A-06 | A | Views `v_recruiter_funnel`, `v_team_leaderboard` (aggregate-only), `behavior_ratings` table + RLS | A-05 | done |
| E-01 | E | `lib/scoring`: metrics, normalization, weights (bulk vs single), min-sample rule, provisional flag; full unit tests | A-06 | done |
| D-06 | D | Settings: weights, targets, min sample, claim window, leaderboard mode, job families/jobs/sources editor | A-06 | done |
| D-07 | D | Monthly behavior rating screen (admin only) | A-06 | done |
| F-03 | F | UI primitives batch 2: Stat, Tabs, Table (responsive), Avatar, DateRangePicker, ProgressBar, RankRow, FunnelChart, TrendChart | F-02 | done |
| E-02 | E | Recruiter profile page (stats, history chart, badges, own behavior score visible to self) | E-01, F-03 | done |
| E-03 | E | Team leaderboard (all roles), period selector, pinned own row, mode from settings | E-01, F-03 | done |
| E-04 | E | Badges engine (monthly) | E-01 | done |
| B-03 | B | Viewer role: read-only nav and guards, hide phone numbers everywhere | A-06 | done |
| 2-99 | Orchestrator | Phase 2 QA, tag `v0.2.0` | all Phase 2 | done |

## Phase 3 — Analytics and polish

| ID | Lane | Task | Depends | Status |
|---|---|---|---|---|
| E-05 | E | Admin analytics: funnel by recruiter, by family, by period; time-in-stage | E-01 | done |
| E-06 | E | Source/platform analysis (volume, show rate, retention per source) | E-05 | done |
| E-07 | E | Heatmap recruiters × families with n and insufficient-data state | E-05, F-03 | done |
| E-08 | E | Recommendation: suggested recruiters for a hiring request (strength + workload) | E-07 | done |
| D-08 | D | CSV export of reports (no phone numbers for viewer) | E-05 | done |
| F-04 | F | Final polish pass: empty states, skeletons, animations, accessibility audit | all | done |
| 3-99 | Orchestrator | Final QA, production Supabase backup, migrate, deploy, tag `v1.0.0` | all | done |

## Phase 4 — v1.1 Polish, Developer Super-Admin, Dark Mode & Cloud Delivery

| ID | Lane | Task | Depends | Status |
|---|---|---|---|---|
| F-05 | F | Dark mode CSS tokens, `PinInput` alphanumeric mode, focus-within polish | `v1.0.0` | done |
| A-07 | A | `developer` role enum, RLS, audit lockdown, RPC updates, `1PROO` seed & SQL suite | `v1.0.0` | done |
| B-05 | B | `TZ=UTC` Cairo date fix, `developer` guards, `/preferences` (Dark/Lang), fixed desktop sidebar, mobile bottom `المزيد` drawer, login polish | `F-05`, `A-07` | done |
| D-10 | D | 5-tab `/admin/pending` flow + downstream transition fix, developer-only `/admin/audit` & advanced weights, role hierarchy in `/admin/recruiters` | `F-05`, `A-07` | done |
| E-09 | E | Remove `n=`/`Provisional`/`مؤقت` jargon, exclude `developer` from rankings, unslop analytics & leaderboard | `F-05`, `A-07` | done |
| P-01..P-03 | B/F | `/preferences` loading skeleton, React #418 SSR hydration fixes (`html` + Recharts `useSyncExternalStore`), icon metadata | `B-05`, `D-10`, `E-09` | done |
| B-06 | B | Full PWA (`manifest.ts`, `sw.js`, 192/512/maskable/apple-touch icons, `proxy.ts` bypass) + `/preferences` 1-click Install & iPhone Safari guide | `P-03` | done |
| 4-99 | Orchestrator | Full CI/Playwright E2E pass, release `v1.1.0`/`v1.1.1`, clean Cloud Supabase (`1PROO` only), Vercel + `aqua.codro.me` live | all Phase 4 | done |

## Acceptance template (copy per task when briefing a sub-agent)

```
TASK <id> — <title>
Lane: <X>   Branch: agent/<x>/<id>-<slug>
You may edit only: <paths>
Do: <specific steps>
Acceptance: <observable criteria, including RTL/mobile, states, tests>
Out of scope: <what not to touch>
Report using the format in AGENTS.md §7.
```
