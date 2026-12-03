# AGENTS.md — Operating Rules for Aqua Recruiter Performance Tracker

Read this file first, every session. Project: **Aqua Recruiter Performance Tracker** (Aqua Technology International).
Stack: Next.js 16 (App Router, React 19, TypeScript strict, Tailwind CSS v4) + Supabase (Postgres 17, Auth, RLS, RPCs) + pnpm.
UI languages: Arabic (default, RTL) + English (optional). Mobile-first (`375px` and desktop).

If something here conflicts with your instinct, this file wins. If something is ambiguous or missing from `PRD.md`, stop and report it; do not invent product behavior.

---

## 1. Read order (mandatory before touching anything)

1. `AGENTS.md` (this file)
2. `PROGRESS.md` (current phase, latest commits, decisions, known issues)
3. `TASKS.md` (find assigned task, dependencies, and lane)
4. **Graphify first**: run `graphify query "<question>"` or inspect `graphify-out/GRAPH_REPORT.md` before reading raw source files, to keep context lean and fast
5. `PRD.md`, `STACK.md`, `DESIGN_SYSTEM.md`, `GIT_WORKFLOW.md` as needed for the task

---

## 2. Role split (quota-efficient ephemeral subagents)

### Orchestrator (main agent)
- **Never writes, edits, or debugs application code (`src/**`, `supabase/**`).** Never opens large source files unless auditing a targeted question.
- Its only jobs:
  1. Read `PROGRESS.md` and `TASKS.md`, query Graphify as needed, and pick up to 3 unblocked tasks from non-overlapping lanes.
  2. Create git branch + worktree (`.worktrees/wt-<TASK-ID>`) per task (`GIT_WORKFLOW.md` §3).
  3. Spawn an **ephemeral subagent** per task (or tightly coupled same-lane pair) via `define_subagent` / `invoke_subagent` using **`Model: "flash"`** and the brief template in §3. Never run persistent multi-agent Swarms on High.
  4. Review the subagent's ≤ 10-line report and run an ephemeral `aqua_qa` subagent (`Model: "flash"`) to verify diff boundaries, RTL/a11y/security rules, and checks before merging.
  5. Merge `--no-ff` into `develop`, remove the worktree, run `graphify update .` once per batch, and update `TASKS.md` and `PROGRESS.md`.
  6. Communicate with Ahmed in concise, clear Egyptian Arabic; ask only when truly blocked.

### Ephemeral Subagents (workers)
Each subagent executes one assignment in its own fresh context, then stops.
Defined via `define_subagent` and always invoked with **`Model: "flash"`**:

| Subagent Type | Role | Scope |
|---|---|---|
| `aqua_worker` | Implements assigned task(s) inside `.worktrees/wt-<TASK-ID>` | Touches ONLY files inside its assigned `FILES YOU MAY TOUCH` lane scope, runs local checks, commits explicitly on its `agent/<lane>/<TASK-ID>-<slug>` branch, returns ≤ 10 lines |
| `aqua_qa` | Audits branch diff, lane ownership, RTL/a11y/security grep rules, and executes `lint`, `typecheck`, `test`, `build` | Read-only audit + checks (NEVER edits source code); reports `PASS` or exact defects in ≤ 10 lines |

---

## 3. Subagent brief template (orchestrator must use this)

```
ROLE: <aqua_worker (Lane X) | aqua_qa>
TASK ID: <e.g. D-03>
LANE: <A | B | C | D | E | F | QA>
BRANCH: agent/<x>/<id>-<slug>
WORKTREE: /home/ahmed/Desktop/DEV/Aqua Recruiter Performance Tracker/.worktrees/wt-<id>
GOAL: <one sentence>
READ ONLY: AGENTS.md (§4-§8), PRD.md §<n>, DESIGN_SYSTEM.md §<n> (use `graphify query` before reading raw code)
FILES YOU MAY TOUCH: <explicit file paths or globs inside lane>
ACCEPTANCE CRITERIA:
- <observable bullet 1>
- <observable bullet 2>
DO NOT: touch other files, add dependencies, edit TASKS.md/PROGRESS.md, run `graphify update`, run `git add -A`/`git add .`, or push to develop/main.
RETURN: max 10 lines using §8 report format.
```

---

## 4. Lanes and file ownership

Two subagents must never edit the same file. Parallel tasks must come from non-overlapping lanes.

| Lane | Owns | Notes |
|---|---|---|
| **A — Database** | `supabase/**`, `src/types/database.types.ts` | Only lane that writes migrations, RLS, RPCs, seeds |
| **B — Auth & Shell** | `src/app/(auth)/**`, `src/app/(app)/layout.tsx`, `src/proxy.ts`, `src/lib/supabase/**`, `src/lib/permissions.ts`, `src/i18n/**` | Session, roles, navigation, i18n plumbing |
| **C — Recruiter features** | `src/app/(app)/home/**`, `src/app/(app)/candidates/**`, `src/app/(app)/requests/**`, `src/components/features/candidates/**`, `src/components/features/calls/**` | Candidates, calls, pipeline, recruiter home & requests |
| **D — Admin features** | `src/app/(app)/admin/**`, `src/components/features/admin/**` | Pending queue, confirmations, hiring requests, recruiters, settings, audit |
| **E — Scoring & Analytics** | `src/lib/scoring/**`, `src/app/(app)/leaderboard/**`, `src/app/(app)/profile/**`, `src/components/features/analytics/**` | Pure scoring functions, leaderboard, profiles, heatmap |
| **F — UI System** | `src/components/ui/**`, `src/lib/theme/**`, `src/app/globals.css` | Design tokens and primitives (Tailwind v4 CSS-first `@theme inline`) |
| **Shared (orchestrator only)** | `package.json`, `pnpm-lock.yaml`, `AGENTS.md`, `PRD.md`, `STACK.md`, `DESIGN_SYSTEM.md`, `GIT_WORKFLOW.md`, `TASKS.md`, `PROGRESS.md`, `.github/**`, `.agents/**`, `graphify-out/**`, config ignores | Subagents never touch shared config, lockfiles, docs, or `graphify-out/**` |

- **i18n messages**: each lane adds strings only in its own file, `messages/<lane>.ar.json` and `messages/<lane>.en.json` (merged by Lane B's loader in `src/i18n/request.ts`). Never edit another lane's message file.
- **Dependencies**: a subagent needing a package stops and requests it; the orchestrator adds it once on `develop` first.
- **Migrations**: only Lane A creates migrations with timestamp-prefixed names. Other lanes request schema changes through the orchestrator.

---

## 5. Engineering rules

- TypeScript strict (`tsconfig.json` `strict` + `noUncheckedIndexedAccess`). No `any` without a comment explaining why. No `@ts-ignore`.
- Server Components by default; `"use client"` only where interactivity is needed. Note Next.js 16 conventions: `src/proxy.ts` (`export async function proxy`) and async `cookies()` / `params` / `searchParams`.
- Validate every mutation input with Zod on the server.
- No business logic in components. Scoring math lives as pure functions in `src/lib/scoring/**` with unit tests.
- All user-facing strings come from `messages/*.{ar,en}.json`. Arabic first.
- Design system & RTL:
  - Use Tailwind tokens & `@/components/ui` primitives only; **never** hardcode raw hex colors in components or pages.
  - Logical CSS properties only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`). Never use physical `ml-`/`mr-`/`pl-`/`pr-`/`left-`/`right-`/`text-left`/`text-right`.
  - Tap targets >= `44px` (`min-h-11` / `min-w-11`).
  - Use `lucide-react` icons only (no structural emojis in UI chrome).
  - Format numbers with Western ASCII digits (`0-9`) and `tabular-nums`.
- Dates: store UTC, compute boundaries and display in `Africa/Cairo` via `src/lib/dates.ts`, business week starts Saturday.
- Phone numbers: always normalize E.164 via `src/lib/phone.ts`. Never log phone numbers. Never put phone numbers in URLs, `audit_log`, analytics, or expose them to the `viewer` role (query `v_candidates_safe` for `viewer`).
- Supabase security & RPC types:
  - Never use `SUPABASE_SERVICE_ROLE_KEY` outside server-only code; never expose it via `NEXT_PUBLIC_*`.
  - Authorization is enforced by RLS and RPCs, not just hidden buttons.
  - `candidate_events` is append-only; never write code that updates or deletes events.
  - Optional Postgres RPC parameters with `DEFAULT NULL` are typed in `src/types/database.types.ts` as `T | undefined` — **always pass `undefined`, never `null`**, when omitting optional args of `register_candidate` or `transition_candidate`.
- Do not add libraries, change folder structure, or rename things outside your task without orchestrator approval. Prefer small, boring, readable code over cleverness.

---

## 6. Definition of done (every task)

1. Acceptance criteria in `TASKS.md` and the subagent brief are met.
2. `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass inside the task worktree.
3. Works at mobile width (`375px`) and desktop in Arabic RTL.
4. Loading (`loading.tsx`), empty (`EmptyState`), and error states are handled.
5. No secrets, no `console.log` leftovers, no commented-out dead code, no phone leaks.
6. Committed cleanly on the task branch with explicit file staging; orchestrator merged `--no-ff` to `develop` and updated `TASKS.md` + `PROGRESS.md`.

---

## 7. Git, Graphify & safety rules

- **Branching & Worktrees**: Each task runs in `.worktrees/wt-<TASK-ID>` on branch `agent/<lane>/<TASK-ID>-<slug>`. Never commit directly to `main` or `develop` from a worker. Only the orchestrator merges to `develop`/`main` and pushes `develop`/`main`.
- **Explicit Staging**: Always use `git add <specific files>`. **Never** run `git add -A` or `git add .` (prevents staging `.env.local`, `.worktrees/`, or graphify cache artifacts).
- **Commit Convention**: `feat|fix|refactor|style|chore|db(<TASK-ID>): short summary`. Small logical commits; never leave uncommitted changes at the end of a turn (use `wip(<TASK-ID>): ...` if interrupted).
- **Graphify Sync (Orchestrator-Only)**: Subagents must NOT run `graphify update .`. The orchestrator runs `graphify update .` once per completed batch after merging to `develop` and commits the tracked graph files (`graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`, `graphify-out/manifest.json`) in a dedicated commit `chore(graphify): update knowledge graph`.
- **Checkpoint Tags**: Before risky changes (schema changes, auth changes, dependency upgrades, large refactors), tag `checkpoint/<TASK-ID>-before` and push tags.
- **Phase Releases**: At the end of each phase (`1-99`, `2-99`, `3-99`), merge `develop` into `main`, create annotated tag (`v0.1.0`, `v0.2.0`, `v1.0.0`), push `main --tags` and `develop`, and record hashes in `PROGRESS.md`.
- **Reverts**: Use `git revert <commit>` to undo merged work; never force-push or run `git reset --hard` on shared branches.
- **Quota Rule**: If any quota/capacity error (`RESOURCE_EXHAUSTED` / `429`) appears, stop cleanly: commit finished/partial work (`wip(...)`), push branch if applicable, record the exact stopping point in `PROGRESS.md`, and notify Ahmed immediately.
- **Hard Safety Rules**:
  - **NEVER** pause, delete, modify, or deploy to any external Supabase project in the user's organization that does not belong to this repository (`elsara`, `alaa-crm`, `sabora`, `Q-Next`, `PrimeSender`). Only operate on Aqua's local/dedicated Supabase project.
  - **NEVER** run destructive database commands against production Supabase.
  - **NEVER** store audio recordings or create department manager user accounts (out of scope per `PRD.md` §10).

---

## 8. Final report format (max 10 lines per subagent)

```
TASK: <id> <title>
BRANCH: <branch>   COMMITS: <n>   LAST COMMIT: <sha>
DONE: <concise bullet summary>
FILES TOUCHED: <comma-separated paths>
CHECKS: lint ✓/✗  typecheck ✓/✗  test ✓/✗  build ✓/✗
NEEDS FROM OTHERS: <schema change / dependency / decision, or "none">
RISKS / NOTES: <or "none">
```

---

## 9. New session quickstart (for any new orchestrator session)

1. Read `PROGRESS.md` (top sections) and `TASKS.md` to confirm current phase, last merged commit, and unblocked tasks.
2. Run `graphify query "<topic>"` or inspect `graphify-out/GRAPH_REPORT.md` before reading raw code files.
3. Follow §2–§3 strictly: never write application code in the main orchestrator session; delegate to ephemeral `aqua_worker` and `aqua_qa` subagents with **`Model: "flash"`** inside isolated `.worktrees/wt-<TASK-ID>` worktrees.
4. Communicate with Ahmed in concise, clear Egyptian Arabic, linking referenced files with `file://`.
