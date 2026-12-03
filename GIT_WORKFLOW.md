# GIT_WORKFLOW.md — Safe parallel work and easy rollback

Goal: several agents can work at the same time without touching each other's work, and any version can be restored.

## 1. One-time setup (human)

```bash
# in the project folder
git init -b main
gh repo create aqua-recruiter-tracker --private --source=. --remote=origin
git add -A && git commit -m "chore: initial project docs"
git push -u origin main
git switch -c develop && git push -u origin develop
```

On GitHub, if your plan supports it, enable protection for `main` and `develop`: require a pull request, require the CI check to pass, block force pushes and deletions. (Private repositories on the free GitHub plan may not offer branch protection; in that case rely on the rules below and the local hook in §8.)

Connect the repo to Vercel: `main` = Production, every other branch = Preview URL. Use a separate Supabase project for dev and production.

## 2. Branch model

- `main`: always deployable, production. Only receives merges from `develop` at the end of a phase, plus hotfixes.
- `develop`: integration branch. All finished tasks land here.
- Task branches: `agent/<lane>/<task-id>-<short-slug>`, branched from the latest `develop`.
  Examples: `agent/a/A-03-candidates-rls`, `agent/c/C-02-quick-add-candidate`.
- Hotfix: `hotfix/<slug>` from `main`, merged to `main` and back into `develop`.

One task = one branch = one agent. Never share a branch between two agents.

## 3. Worktrees (this is what keeps agents out of each other's way)

Each agent gets its own folder (a git worktree) so no two agents ever edit the same working directory.

```bash
# from the main repo folder
git fetch origin
git worktree add ../wt-C-02 -b agent/c/C-02-quick-add-candidate origin/develop
cd ../wt-C-02 && pnpm install
```

Rules:
- The sub-agent works only inside its own worktree folder.
- When the task is merged: `git worktree remove ../wt-C-02` and delete the branch.
- List active worktrees any time with `git worktree list`.

## 4. Commits

Small commits, Conventional Commits format, with the task ID:

```
feat(C-02): add quick-add candidate sheet
fix(A-05): block duplicate phone within claim window
chore(F-01): extract brand colors from logo
test(E-02): cover retention score edge cases
docs(PRD): clarify manager-track flow
```

Rules: commit early and often; never commit secrets or `.env*` (except `.env.example`); never commit generated build output.

## 5. Merge procedure (orchestrator)

1. Sub-agent pushes branch and sends the final report.
2. Orchestrator checks: lane ownership respected (`git diff --name-only origin/develop...branch`), checks pass, acceptance criteria met.
3. Update branch with latest develop: `git rebase origin/develop` inside the worktree (only on the task branch, never on shared branches). Resolve conflicts, re-run checks.
4. Merge into `develop` with a PR (squash or merge commit; pick one and keep it) or locally with `git merge --no-ff`.
5. Delete the task branch and worktree. Update `TASKS.md` and `PROGRESS.md`.

Merge order matters for shared foundations: Lane A (schema) and Lane F (tokens) merge before the lanes that depend on them.

## 6. Database migrations without collisions

- Only Lane A writes files in `supabase/migrations/`, one task at a time. Name format: `YYYYMMDDHHMMSS_description.sql`.
- Never edit a migration after it is merged. Add a new one.
- After a schema change: regenerate `src/types/database.types.ts` in the same Lane A branch.
- Apply migrations to the dev Supabase project first; production only at release time, by a human or the orchestrator on explicit instruction.

## 7. Releases and rollback

At the end of each phase:

```bash
git switch main && git merge --no-ff develop
git tag -a v0.1.0 -m "Phase 1 MVP"
git push origin main --tags
```

Ways to go back:

| Need | Command |
|---|---|
| See versions | `git tag -l` and `git log --oneline` |
| Undo one bad commit safely | `git revert <sha>` (creates a new commit; safe on shared branches) |
| Look at an old version | `git switch --detach v0.1.0` |
| Restore production to an old version fast | Vercel dashboard → Deployments → "Promote"/"Instant rollback" on an earlier deployment |
| Re-release from an old tag | `git switch -c hotfix/restore-v0.1.0 v0.1.0` and merge as a hotfix |

Database rollback is not automatic. Take a Supabase backup/snapshot before every production migration and write a down-migration note in the PR description.

Never use `git reset --hard` or `git push --force` on `main` or `develop`.

## 8. Optional local safety hook

Add `.git/hooks/pre-push` (or Husky) that refuses pushes directly to `main` and `develop`:

```bash
#!/bin/sh
branch=$(git rev-parse --abbrev-ref HEAD)
if [ "$branch" = "main" ] || [ "$branch" = "develop" ]; then
  echo "Direct push to $branch is blocked. Use a task branch."; exit 1
fi
```

(The orchestrator's merge into `develop` is done through a PR or by temporarily bypassing the hook in a deliberate step.)

## 9. CI

`.github/workflows/ci.yml` (owned by the orchestrator) runs on every PR and push to `develop`/`main`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## 10. Conflict-avoidance checklist for the orchestrator

- Parallel tasks must come from different lanes and not depend on each other's unmerged work.
- Shared files (`package.json`, lockfile, docs) are touched only by the orchestrator.
- Dependencies are added to `develop` before the branches that need them are created.
- Branch from fresh `develop` every time; keep task branches short-lived (a day or less).
