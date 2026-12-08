# Workflow

## Branches

| Branch | Purpose | Gets changes from |
| --- | --- | --- |
| `main` | Production | PR from `staging`, merged with **Create a merge commit** |
| `staging` | Pre-production | PRs from `staging-claude` / `staging-antigravity`, auto-merged when CI passes |
| `staging-claude` | Claude Code | `claude/<task>` branches |
| `staging-antigravity` | Antigravity | `antigravity/<task>` branches |

## A task (Claude Code shown)

```bash
git fetch origin
git switch staging-claude
git merge origin/staging
git push
git worktree add ../task-name -b claude/task-name origin/staging
```

Work and commit in the worktree, run `bash scripts/ci.sh`, merge the task branch into `staging-claude`, push, then:

```bash
gh pr create --base staging --head staging-claude
```

The PR merges by itself when `ci` passes. A draft PR is not merged.

## Release

Open a PR from `staging` into `main`, check the staging preview, then merge with a merge commit.

The site is live, so only the owner approves this merge. The commit subject must stay `Merge pull request #N from madhuka-m-gamage/staging`: the production build and the push alarm depend on it.

If a release PR shows required checks as "Expected" and never runs them, close and reopen it. GitHub does not start workflows for changes made by the auto-merge job's own token.

## Checks

| Workflow | Runs on | Does |
| --- | --- | --- |
| `ci-and-auto-merge.yml` | PRs to the four branches | `scripts/ci.sh` (lint, type check, test, build); auto-merges agent PRs into `staging` |
| `main-only-from-staging.yml` | PRs to `main` | Fails unless the source is `staging` |
| `main-push-alarm.yml` | Pushes to `main` | Fails if the commit is not a release merge |

Tests live in `tests/` and run on Node's built-in test runner. They cover only some game rules and the translation addresses so far. Database rules and pages are not tested, so check those on the staging preview.

Database migrations are applied by hand and are not part of the pipeline.

## Repository settings

`github-settings-commands.sh` turns on auto-merge, sets `main` as the default branch and protects `main` and `staging`. The owner runs it, or an agent when told to for that occasion.

## Hosting (Vercel)

| Branch | Address |
| --- | --- |
| `main` | `hela-sport-x.vercel.app` |
| `staging` | `staging-hela-sport-x.vercel.app` |
| `staging-claude` | `staging-claude-hela-sport-x.vercel.app` |
| `staging-antigravity` | `staging-agy-hela-sport-x.vercel.app` |

Ignored Build Step: `bash scripts/vercel-ignore-build.sh`. Previews always build; production builds only for a release merge.
