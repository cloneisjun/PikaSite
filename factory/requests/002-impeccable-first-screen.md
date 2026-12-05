# Distill the map-first screen with Impeccable

## Request

Apply Impeccable `critique → distill` to the first screen, open the result in Clone Browser, and close obsolete research tabs. Continue on `feature-minchan`; review before merging to `main`.

The primary action remains searching for or choosing a site. Preserve the PikaSite name, gold palette, centered search, and on-demand candidate/layer panels. Finish the existing uncommitted map-tool and sample-label simplification as part of this request.

## Source and method

Impeccable v4.13.1, source commit [`fd00b34ef636a3b69b82e500b18370664dc9274e`](https://github.com/pbakaus/impeccable/tree/fd00b34ef636a3b69b82e500b18370664dc9274e/plugin/skills/impeccable), Apache-2.0. Read its skill, critique, distill and craft-floor playbooks. Independent design and deterministic assessments precede the edit. This is a scoped refinement, not a new visual identity or a claim that a skill is globally installed.

## Scope and acceptance

- P0: The full-width map and centered address search remain the first-screen focus.
- P0: `Select parcel` is visible and clickable. Block, polygon and rectangle tools appear only after opening it. The selected mode is named; Escape cancels drawing and returns focus to its entry point.
- P0: Owner correction: keep `Select parcel` at the map's upper-left corner, without shifting when the map reset appears. At narrower map widths, put search on a separate row to avoid overlap, including when the result panel is open.
- P0: Region labels do not cover one another at 1440×900, 1280×800 or 390×844. Each label remains keyboard- and pointer-operable and opens its corresponding region.
- P0: Search validation, provider errors, result selection, JA/EN, sample evaluation, candidate saving/comparison and map layers remain available.
- P1: Sample counts and repeated first-screen sample instructions are removed. Samples remain accessible through Sites and region selection; necessary data attribution is preserved.
- P1: No horizontal overflow at 390px. First-screen parcel tools and region labels have at least 44px-high targets and visible focus states.

## Validation

Run `npm run factory:check -- factory/requests/002-impeccable-first-screen.md`. This runs unit tests, TypeScript/production build and the expanded `tests/map-first.spec.ts` suite. Inspect before/after desktop and phone screenshots. Run Impeccable's changed-source detector after editing and distinguish its mechanical results from visual review.

Use `npm run build` followed by `npm run preview -- --port 5173 --strictPort` for the shared preview. The existing development-server CSP blocks React Refresh's inline preamble; do not loosen production CSP to work around it. Port 5191 remains owned by automated QA.

## Boundaries

The result panel's information architecture, customer requirement step, inquiry plan and real team-phone AI call are later iterations. Legacy E2E tests that assume permanently visible sidebars remain outside this scoped suite. Automated checks are not human approval, and this iteration does not merge or deploy.
