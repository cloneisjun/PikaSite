# Map-first site selection

Status: implementation ready for user review. Branch: `feature-minchan`.

## Request

The user wants a minimal first screen focused on selecting a parcel. The previous interface permanently showed a candidate sidebar, map and empty result panel, with long text across all three. The user chose a large search field at the top center of the map on 2026-12-05.

## Scope and acceptance

- P0: The initial map uses the available workspace width. No persistent candidate sidebar or empty result panel.
- P0: A large, centered address search works with the existing GSI search, with explicit empty-input, provider-failure and result-selection states.
- P0: Sites and map layers open on demand. Close/Escape returns focus to the opener. Settings, sources and saved sites remain reachable.
- P0: Selecting a parcel reveals its evaluation. Returning to Japan removes the result panel and restores map width.
- P0: Existing flood evidence, unknown utility capacity, saving and comparison remain functional. No invented utility response or AI call.
- P1: JA/EN switching and the 390px first screen remain usable without horizontal overflow.

## Automated acceptance

`tests/map-first.spec.ts`: four user journeys, run at 1440×900 and 1280×800 (including a 390px viewport check). Address success/failure use explicitly mocked GSI transport; bundled sample evaluations use the repository's real bundled datasets.

Unit tests: all `src/**/*.test.ts`. Build: TypeScript plus the existing compressed bundle budgets. The older full E2E suite still contains assumptions about always-visible sidebars; this request's acceptance suite is explicit and does not claim to replace every historical regression case.

## Review and next request

The owner reviews the running UI before merging to `main`. Automatic merge is not part of this request. Later requests cover the capacity/date step, inquiry plan, team-phone call integration and answer-based results. The user selected request → AI code change → automated tests → branch review as the factory scope. Automatic deployment is outside this iteration.
