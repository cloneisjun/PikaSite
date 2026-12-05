# PikaSite software factory

The user selected this factory scope on 2026-12-05: **request → agent implementation → automated QA → human review → next request**. Clone is the coding agent. The repository's factory command automates QA and records evidence; it does not pretend to be an autonomous coding agent or auto-approve its own work.

The [hackathon brief](https://luma.com/tptokyo2026_c0mpiled15) asks for an AI agent-powered software factory that automates or reinvents one or more software lifecycle stages and develops a YC RFS product. PikaSite addresses the data center supply-chain theme. The demonstrable stages here are specification, AI-assisted implementation, QA and review handoff. Submission requires a 90-second video and GitHub URL, due 2026-12-05 20:30 JST.

## Run one iteration

1. Record the user's request and observable acceptance in `factory/requests/`. The current iteration is [User-story reliability](requests/005-user-story-reliability.md); [team integration](requests/004-team-integration.md), [composer-first research](requests/003-conversation-polish.md) and [map-first site selection](requests/001-map-first.md) record earlier iterations.
2. Give that request to Clone with this repository as its workspace. The agent implements the change on `feature-minchan`, opens the app and uses failures/screenshots to refine it.
3. Run the reproducible check:

   ```sh
   npm ci
   npm exec -- playwright install chromium
   npm run factory:check -- factory/requests/005-user-story-reliability.md
   ```

4. Inspect `factory/runs/latest.json`, the linked run's `result.json` and stage logs. Review Playwright screenshots in `test-results/` and its HTML report in `playwright-report/`.
5. Push `feature-minchan` and open a review against `main`. The team reviews the behavior and evidence. Merge only after review. Feed the next UI correction into the next request.

The check stops on the first failing stage. It records the request hash, commit, uncommitted diff hash, untracked source hashes, timings, commands and exit statuses. A passing run describes that tested checkout, not future edits. The browser suite owns its own production-preview port 5191, leaving the interactive preview on 5173 available.

## What is automated

| Stage | Implementation | Limit |
| --- | --- | --- |
| Requirements | Versioned request and acceptance criteria | Human decisions remain explicit |
| Code generation | Clone edits the request's implementation | Agent is invoked in Clone; no background agent is claimed |
| QA | `npm run factory:check`: unit and local agent suites, TypeScript/build budgets, composer/map/inquiry browser acceptance | Scoped to the named current suite; older always-visible-sidebar tests need migration |
| Review | Evidence manifest, screenshots and PR template | Team review and merge are manual |
| GitHub CI | `.github/workflows/factory.yml` runs the same check on feature pushes/PRs | Inspect each run and its uploaded evidence; passing checks are not human approval |
| Deployment | `.github/workflows/deploy-pages.yml` publishes pushes to `main` to GitHub Pages | Verify the deployment result and published page separately from QA |

## Continue with an agent

Use this prompt with Clone:

> Read `factory/requests/005-user-story-reliability.md` and the current diff. Implement only the accepted scope on `feature-minchan`. Run `npm run factory:check -- factory/requests/005-user-story-reliability.md`. Inspect failures and the resulting UI before reporting. Return the exact run manifest and preview. Stop for the owner's UI review before merging to main.

## Demo

Show the actual improvement request, the generated code diff, the before/after UI and the recorded passing checks. Label address-service mocks as test fixtures. Keep the product's team-phone AI inquiry demo separate from evidence that the development loop worked. Do not claim a remote push, CI run, review, phone call or deployment happened without its result.
