# AGENTS.md — Rules for every agent working on this repo

Project: Aqua Recruiter Performance Tracker. Read this file first, every session.

## 1. Read order (mandatory before touching anything)

1. `AGENTS.md` (this file)
2. `PROGRESS.md` (current state, last decisions, known issues)
3. `TASKS.md` (find your assigned task and its lane)
4. `PRD.md`, `STACK.md`, `DESIGN_SYSTEM.md`, `GIT_WORKFLOW.md` as needed for your task

If something here conflicts with your instinct, this file wins. If something is ambiguous or missing from the PRD, stop and report it; do not invent product behavior.

## 2. Roles

### Orchestrator (main agent)
- **Never writes application code.** It plans, delegates to sub-agents, reviews results, merges, and keeps `TASKS.md` and `PROGRESS.md` up to date.
- Gives each sub-agent: task ID, lane, exact files it may touch, acceptance criteria, and the branch name.
- Is the **only** agent that edits `TASKS.md`, `PROGRESS.md`, and merges into `develop`.
- Keeps its own context small: it reads summaries from sub-agents, not whole diffs, unless reviewing.

### Sub-agents (workers)
- Work on exactly one task at a time, in their own git worktree and branch (see `GIT_WORKFLOW.md`).
- Touch only files inside their lane's ownership (section 3). If a change is needed outside the lane, stop and request it in the final report.
- End every task with the report format in section 7.

## 3. Lanes and file ownership

Two agents must never edit the same file. Ownership prevents that.

| Lane | Owns | Notes |
|---|---|---|
| **A — Database** | `supabase/**`, `src/types/database.types.ts` | Only lane that writes migrations, RLS, RPCs, seeds |
| **B — Auth & Shell** | `src/app/(auth)/**`, `src/app/(app)/layout.tsx`, `src/middleware.ts`, `src/lib/supabase/**`, `src/lib/permissions.ts`, `src/i18n/**` | Session, roles, navigation, i18n plumbing |
| **C — Recruiter features** | `src/app/(app)/home/**`, `candidates/**`, `requests/**`, `src/components/features/candidates/**`, `src/components/features/calls/**` | Candidates, calls, pipeline |
| **D — Admin features** | `src/app/(app)/admin/**`, `src/components/features/admin/**` | Requests, Pending queue, confirmations, recruiters, settings, audit |
| **E — Scoring & Analytics** | `src/lib/scoring/**`, `src/app/(app)/leaderboard/**`, `src/app/(app)/profile/**`, `src/components/features/analytics/**` | Pure scoring functions, leaderboard, profiles, heatmap |
| **F — UI System** | `src/components/ui/**`, `src/lib/theme/**`, `src/app/globals.css`, `tailwind.config.*` | Design tokens and primitives |
| **Shared (orchestrator only)** | `package.json`, lockfile, `AGENTS.md`, `PRD.md`, `STACK.md`, `DESIGN_SYSTEM.md`, `TASKS.md`, `PROGRESS.md`, `.github/**`, `messages/*.json` additions are done by the owning lane via its own namespace file (see below) |

i18n messages: each lane adds strings in its own file, `messages/<lane-namespace>.ar.json` and `.en.json` (for example `candidates.ar.json`), merged by Lane B's loader. Never edit another lane's message file.

Dependency changes: a sub-agent that needs a new package asks the orchestrator, who adds it in a small separate commit on `develop` first so branches do not fight over the lockfile.

Migrations: only Lane A creates migrations, with timestamp-prefixed names. Other lanes request schema changes through the orchestrator.

## 4. Engineering rules

- TypeScript strict. No `any` without a comment explaining why. No `@ts-ignore`.
- Server Components by default; `"use client"` only where needed.
- Validate every mutation input with Zod on the server.
- No business logic in components. Scoring math is pure functions in `lib/scoring` with unit tests.
- All user-facing strings come from i18n files. Arabic first.
- Use design tokens and `components/ui` only. Logical CSS properties only (RTL).
- Dates: store UTC, display `Africa/Cairo`, week starts Saturday.
- Phone numbers: always normalized E.164 via `lib/phone.ts`. Never log phone numbers. Never put them in URLs.
- Never use the Supabase service-role key outside server-only code. Never expose it via `NEXT_PUBLIC_*`.
- Authorization is enforced by RLS and RPCs, not just hidden buttons.
- `candidate_events` is append-only. Never write code that updates or deletes events.
- Do not add libraries, change folder structure, or rename things outside your task without orchestrator approval.
- Prefer small, boring, readable code over cleverness.

## 5. Definition of done (every task)

1. Acceptance criteria in `TASKS.md` are met.
2. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` all pass locally.
3. Works at mobile width (375px) and desktop, in RTL.
4. Loading, empty, and error states handled.
5. No secrets, no `console.log` leftovers, no commented-out code.
6. Committed in small commits using the convention in `GIT_WORKFLOW.md`, pushed, and reported.

## 6. Hard "do not"

- Do not commit to `main` or `develop` directly. Branch → PR/merge by orchestrator.
- Do not force-push. Do not rewrite shared history.
- Do not edit files outside your lane.
- Do not run destructive database commands against the production Supabase project. Use the local/dev project.
- Do not invent product rules. Ask.
- Do not store audio recordings, and do not create manager (department head) accounts. Out of scope.

## 7. Final report format (every sub-agent, every task)

```
TASK: <id> <title>
BRANCH: <branch>   COMMITS: <n>   LAST COMMIT: <sha>
DONE: <2–5 bullets>
FILES TOUCHED: <list>
CHECKS: lint ✓/✗  typecheck ✓/✗  test ✓/✗  build ✓/✗
NEEDS FROM OTHERS: <schema change / dependency / decision, or "none">
RISKS / NOTES: <or "none">
```

## 8. Orchestrator loop

1. Pick unblocked tasks from `TASKS.md` whose lanes do not overlap, up to 3 in parallel.
2. Create branch + worktree per task (`GIT_WORKFLOW.md` §3), brief each sub-agent.
3. When a report arrives: review the diff against acceptance criteria and lane ownership, run checks, merge into `develop`, update `TASKS.md` and `PROGRESS.md`, delete the worktree.
4. At the end of each phase: merge `develop` into `main`, tag a release (`v0.1.0`, `v0.2.0`, ...), and note it in `PROGRESS.md`.
5. Every ~10 completed tasks, review `PROGRESS.md` for drift and compact it.
