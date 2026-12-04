# PROGRESS.md — Living state (edited by the orchestrator only)

## Current phase
Phase 3 — Analytics & Polish (`E-05` `/admin/analytics` funnel & time-in-stage done and merged on `develop`; paused cleanly at `18%` Gemini quota before `E-06`/`E-07`/`D-08` so remaining Phase 3 starts cleanly after quota reset at `2026-12-04T02:31:41Z`)

## Decisions log
- 2026-12-03: Internal tool for Aqua Technology International; single company, not multi-tenant.
- 2026-12-03: Roles are `admin` (1), `viewer` (company owner, read-only), `recruiter` (5–10). Department managers have no accounts; the admin records their decisions from paper.
- 2026-12-03: Hiring requests opened by admin only, open to all recruiters. Retention = 30 days. Behavior score (10%) rated by admin only.
- 2026-12-03: Recruiters may see the team leaderboard (aggregate only). Admin can switch to "top 3 + me".
- 2026-12-03: Recruiter-track jobs: فني صيانة, مندوب تحصيل, مشرف تركيبات. All others are manager-track.
- 2026-12-03: Bulk jobs: فني صيانة, مندوب تحصيل, تلي سيلز. Others are single-hire.
- 2026-12-03: Job families are admin-editable settings.
- 2026-12-03: Stack: Next.js + TypeScript + Tailwind + shadcn/ui + Supabase + Vercel, pnpm, Arabic RTL first.
- 2026-12-03: Installed `ui-ux-pro-max` skill in `.agents/skills/ui-ux-pro-max/` and sampled exact Aqua Technology International brand colors (`#0B50A2`, `#0067B2`, `#27B3E7`, `#7BC247`) from `public/brand/aqua-logo.png`, updating `DESIGN_SYSTEM.md` with WCAG-AA verified tokens.
- 2026-12-03: Using Tailwind CSS v4 CSS-first `@theme inline` tokens in `src/app/globals.css` (no `tailwind.config.*`), Next.js 16 `src/proxy.ts` convention instead of deprecated `middleware.ts`, and `typescript@5.9.3` (required `<6.1.0` by `eslint-config-next@16.5.0`).
- 2026-12-03: Configured `.npmrc` (`network-concurrency=4`, `prefer-offline=true`) and `pnpm-workspace.yaml` (`allowBuilds` for `@parcel/watcher`, `@swc/core`) for fast local/worktree installs.
- 2026-12-04: Retired persistent Swarm in favor of quota-efficient ephemeral Flash subagents (`aqua_worker` / `aqua_qa` via `Model: "flash"`), installed Graphify (`3391` nodes, `6259` edges), and updated `AGENTS.md`.

## Open assumptions (see PRD §12)
Attendance entry for recruiter-track, 14-day claim window, behavior rating cadence, leaderboard visibility, week start Saturday.

## Pinned versions
| Package | Version |
|---|---|
| `next` | `16.5.0` |
| `react` / `react-dom` | `19.3.1` |
| `typescript` | `5.9.3` |
| `tailwindcss` / `@tailwindcss/postcss` | `4.3.5` |
| `pnpm` | `12.26.0` |
| `@supabase/supabase-js` | `2.120.0` |
| `@supabase/ssr` | `0.12.7` |
| `next-intl` | `4.16.3` |
| `zod` | `4.6.7` |
| `react-hook-form` | `7.92.0` |
| `@hookform/resolvers` | `7.0.10` |
| `@tanstack/react-table` | `8.21.3` |
| `recharts` | `3.11.3` |
| `date-fns` / `date-fns-tz` | `4.4.0` / `3.2.0` |
| `libphonenumber-js` | `1.13.18` |
| `lucide-react` | `1.87.0` |
| `radix-ui` | `1.8.1` |
| `sonner` | `2.0.8` |
| `vitest` | `5.1.2` |
| `@playwright/test` | `1.65.2` |
| `eslint` / `eslint-config-next` | `9.39.5` / `16.5.0` |
| `prettier` | `3.10.2` |

## Release tags
- `v0.0.1`: Phase 0 initial Next.js 16 + Tailwind v4 + Vitest + CI scaffold and verified design system (`2026-12-03`).
- `v0.1.0`: Phase 1 MVP complete — Auth & AppShell (`B-01`..`B-02`), Supabase schema/RLS/RPCs/demo seed (`A-01`..`A-05`), UI primitives (`F-01`..`F-02`), Admin recruiters/requests/audit/pending queue & confirmations (`D-01`..`D-05`, merge `b221a98`), Recruiter quick-add/candidates/detail/interviews/open requests/home (`C-01`..`C-06`, merge `679b228`), Graphify & Flash subagent workflow (`083432d`, graph sync `b7b127f`) (`2026-12-04`).
- `v0.2.0`: Phase 2 Scoring, Profiles & Leaderboard complete — Scoring views & `behavior_ratings` (`A-06`), UI batch 2 (`F-03`), Pure scoring engine (`E-01`), Viewer route guards (`B-03`, merge `210b1e4`), Admin Settings (`D-06`, merge `51e4bf4`), Monthly Behavior Rating (`D-07`), Monthly Badges & Leaderboard (`/leaderboard`, `E-04`/`E-03`, merge `0f762ad`), Recruiter Profile (`/profile/[id]`, `E-02`, merge `2b8be0d`) (`2026-12-04`).

## Known issues
(none)

## Notes for next session
Resume Phase 3 from `develop` (`E-05` done):
1. Run `D-08` (CSV export, Lane D) and `E-06`+`E-07` (Source analysis + Heatmap inside `/admin/analytics`, Lane E) in parallel via ephemeral `aqua_worker` subagents (`Model: "flash"`) in `.worktrees/wt-D-08` and `.worktrees/wt-E-06`.
2. Then run `E-08` (Recruiter recommendation on hiring requests), `F-04` (Final polish & accessibility audit), and `3-99` (`v1.0.0`).
