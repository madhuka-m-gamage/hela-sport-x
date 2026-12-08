# Agent rules

Applies to every agent (Claude Code, Antigravity). Full process: [docs/WORKFLOW.md](docs/WORKFLOW.md).

## Never

- Push to `main` or `staging`.
- Merge into `main` without the owner's approval.
- Force-push any branch.
- Change repository or ruleset settings unless the owner says so for that occasion.
- Commit secrets or personal data. This repo is public; `.env.example` holds names only and personal documents go in the git-ignored `private/` folder.
- Run a migration against the live database.

## Always

- Work in your own agent branch: Claude Code `staging-claude` (tasks `claude/<task>`), Antigravity `staging-antigravity` (tasks `antigravity/<task>`).
- Update your agent branch from `staging` before starting, and cut a fresh worktree per task.
- Run `bash scripts/ci.sh` before opening a PR.
- Keep `PROJECT_STATUS.md` current.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
