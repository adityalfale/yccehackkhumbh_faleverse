<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# BioScope project rules

Use these instructions for every task in this repository. Work only on the step the user requests. Never claim a feature, test, push or deployment succeeded without evidence.

## Scope and quality

Build a working research report workspace with persistent accounts, real user-owned aggregate reports, educational anatomy, optional smartphone stereo viewing and read-only MCP tools. No pathogen sequence analysis, mutation ranking, immune evasion, organ targeting, treatment selection or disease spread prediction. Do not accept patient records. Never invent metrics, charts, scientific results, MCP responses, uptime or counts. Test fixtures belong only in automated tests. Hide unavailable actions or explain why they are unavailable. Keep existing work and the project lockfile. Use npm. Prefer maintained, mutually compatible stable packages. Check official docs before using unfamiliar APIs.

## Git checkpoint after each completed change

1. Before edits, inspect git status, root, current branch, remotes and existing files. Confirm the root is this project, never a user home directory. Respect other contributors' changes. If no origin exists, report it and continue local work. Fetch when connected. Never overwrite a divergent branch.
2. Use a dedicated work branch (default work/gayatri). Never push directly to main, merge, force push, reset hard or delete unrelated work. Never stage .env files except .env.example with empty values, credentials, local uploads, logs, generated outputs or dependencies. Never print secret values or include them in browser code. Maintain .gitignore.
3. Complete one coherent task including associated files and tests. Run npm run check and the relevant integration tests. If a check fails, fix and rerun. If blocked, preserve work locally and identify the precise failure. No push on failed checks.
4. For each successful task inspect the diff, stage only exact task paths, review staged filenames and diff for credentials, run git diff --cached --check, commit with a descriptive message, then git push -u origin HEAD on the confirmed work branch. Verify the remote branch SHA equals local HEAD via git ls-remote. If credentials or permissions block a push, report the pending commit and require normal interactive sign-in. Never ask for tokens in chat.
5. Report changed paths, commands run, actual test results, commit hash, remote verification, preview status if known and one manual acceptance test. Distinguish local, preview and production results. Stop before the next step.
