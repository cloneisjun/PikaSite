# SiteCheck delivery status

Binding requirements: `docs/SPEC.md`. Work started 2026-12-05 JST.

## Milestone 1 — GIS scaffold
- Done: read the binding spec first; Vite + React + TypeScript + MapLibre scaffold, GSI pale basemap and flood layer control.
- Not done: data acquisition, evaluation, drawing, 3D, report, comparison, localization and acceptance checks.
- Next: install declared dependencies; verify official tile catalog and fetch real regional OSM data.
- Known bugs: no end-to-end verification yet.

## Milestone 2 — verified data acquisition (in progress)
- Done: dependencies installed; official hazard tile catalog located at `https://disaportal.gsi.go.jp/hazardmapportal/hazardmap/copyright/opendata.html`; exact official flood legend downloaded. GSI DEM signed 24-bit / 0.01m encoding verified in official documentation.
- Done: `scripts/fetch-power.mjs` uses identifying User-Agent, moderate 0.5 × 0.6 degree regional bounding boxes, exponential backoff on 406/429/502/503/504 and timeout, alternate Overpass endpoint, explicit incomplete-response rejection.
- Zoning investigation: official A29 page accessible (the version-suffixed URL is 404); examining current download availability before deciding coverage.
- Next: fetch all five regions and cache original hazard/DEM tiles for sample polygons, with original URLs, HTTP status and acquisition timestamps.

## Milestone 2 — completed
- Downloaded real regional OSM datasets: Inzai/Shiroi 202 substations / 863 lines / 11 DC records; Tama/Sagamihara 410 / 1619 / 23; Osaka/Keihanna 374 / 1316 / 19; Ishikari 52 / 311 / 3; Kitakyushu 126 / 608 / 8. These are OSM records, not verified utility inventories.
- Acquired 680 original tile responses (504 PNGs, 176 official 404 coverage responses), including sample hazard/DEM data and pale basemaps. Every tile retains the source URL, HTTP status and timestamp in `tile-manifest.json`.
- Official tile URLs verified by actual requests: flood, storm surge (`03_hightide_l2_shinsuishin_data`), tsunami (`04_tsunami_newlegend_data`), all three landslide warning layers. GSI standard PNG and aerial JPG verified HTTP 200.
- Official flood legend RGB values extracted directly from the downloaded legend. River sample center is RGB (255,183,183), i.e. 3–5m; upland tile is an official 404, never treated as measured zero.
- Zoning obtained within ~15 minutes: 346 actual MLIT A29 polygons across all seven prefectural archives, spatially filtered to the demo municipalities. Source vintage **2019**, not current legal confirmation. Uncovered sites remain unknown. No zoning fabricated.
- Fixed acquisition-script cleanup (`rmdir`, not file removal for an empty directory). Data was successfully written before the initial cleanup error.
- Next: pure evaluation + raster decoding tests, drawing, provenance, contained layout and the full UI.
- Known bugs: final workflow is not yet implemented or verified.

## Evaluation assumptions
- Flood depths are published **intervals**, not exact measured depths; report interval bounds and area fractions, never invented midpoints. The open-ended ≥20m class retains an unbounded upper limit.
- DEM elevations are published model data. Slopes use finite differences on an interior grid; they are estimates, not a topographic survey.
- Layout uses an oriented, inward-setback grid, retains only fully contained rectangles, reserves service/admin modules, and leaves disjoint road corridors. Equipment counts are N+1 load arithmetic, not proof the yards are engineered for that equipment.
- Historic zoning values, when intersecting the site, take precedence over fallback coverage assumptions; mixed zoning is conservative and flagged for confirmation.

## Milestones 3–10 — first complete implementation
- Done: click-to-draw polygons with live area, rectangle placement, draggable/editable/deletable vertices, real GSI address search, one-click sample evaluation.
- Done: pure scoring, official RGB flood interval decoding, all three landslide layers, real DEM grid sampling, nearest substations by voltage and nearest point on transmission lines, explicit unknown grid capacity/timing/fiber. 14 focused engine/geometry tests pass.
- Done: evidence cards with source links, dates, confidence and formulas; published-data ledger; 3D contained conceptual modules, discipline highlight, editable assumptions and target-MW inverse estimate.
- Done: two-sheet report layout and canvas snapshot; utility pre-consultation draft and clipboard; sortable saved-candidate comparison with versioned localStorage; Japanese/English UI.
- Not done: browser acceptance verification, final visual polish, final build/lint/E2E.
- Next: inspect actual Chromium renders at 1280×800 / 1440×900, verify A1–A10 and correct any failures.
- Known bugs: first full build exposed an unnecessary CSS data import; removed. Full validation still in progress.

## Browser verification — first pass
- Actual Chromium rendered the empty state, one-click sample screening, 3D masses and the river flood blocker with **no browser console errors**.
- First sample result took 1.26s. Found a real acceptance issue: the original illustrative upland rectangle overlapped an exclusive-residential zone, so both sample verdicts were challenging for different reasons. Moved only that illustrative rectangle to a nearby officially mapped quasi-industrial upland location ([140.133, 35.811]); did not change data or scoring to force a result. Its tiles are being acquired and it will be rechecked.
- Found canceled map requests producing a misleading unavailable-data notice; separated request cancellation from actual tile failures. Kept the nearest-substation distance label in the visible site view.

## Acceptance verification — second pass
- Upland now **Promising / 76**, river **Challenging / 73** with the actual ≥3m majority-flood blocker. No threshold or source data changes.
- Production build, ESLint and all 14 unit tests pass.
- 12/14 Chromium checks passed across both required sizes: polygon drawing/edit/delete and <10s evaluation; JA/EN; floors/rack updates; discipline highlight; utility clipboard; exactly two A4 pages in **both languages**; three-candidate comparison and reload persistence; explicit power/DEM/search failure states; keyboard dialogs.
- Found the remaining two failures: overview hazard tiles beyond the original sample-sized cache return legitimate HTTP 404s and clutter the browser resource console during layer toggling. Extending the real tile-acquisition script to cache actual responses at overview zooms 10–16 around all nine samples, not suppressing errors or inventing empty rasters.
- Next: acquire those actual overview responses, rerun the failing checks, inspect final screenshots/print output, verify production preview and finish documentation.

## Final polish and production verification
- Acquired **3,429 verified tile responses: 1,613 actual original rasters and 1,816 official 404 coverage records**. The previously failing overview-layer checks now pass without console errors.
- All 14 Chromium workflows passed; inspected actual screenshots for the main workspace, real flood overlay, altered 3D concept, assumptions and comparison at both sizes. Rendered and inspected the actual PDF cover.
- Production preview verified with a real GSI address-search response, rectangular placement and evaluation (~2.01ha computed from a requested 2ha), entered supply date/phasing appearing in the draft, real aerial imagery and no console errors.
- Moved the mandatory unknown grid-capacity/timing warning above the fold, not hidden at the end of the evidence list.
- Made every nominal 3D service/admin height and road display thickness an editable, explicitly labeled **visual design assumption**, not an untraceable physical dimension. The unchanged defaults preserve existing concept views. Affected layout/report paths pass final verification.
- Tightened invalid rectangle/search input feedback; no false “no results” response for a search that was never sent.

## Final acceptance — complete

| Criterion | Status | Verified evidence |
| --- | --- | --- |
| A1 | Pass | Keyboard or one-click sample produces its real evaluation within 30 seconds; first measured browser run was 1.26s. |
| A2 | Pass | Chromium draws a polygon, edits coordinates, deletes a vertex and evaluates in under 10 seconds at both sizes. |
| A3 | Pass | Expandable evidence exposes original sources, dates, confidence and formulas; official RGB/DEM decoding and voltage parsing have unit tests. Design dimensions are labeled editable assumptions. |
| A4 | Pass | Inzai upland: Promising / 76. Riverside: Challenging / 73, overridden by the real majority ≥3m flood knockout. |
| A5 | Pass | Unit tests verify contained, disjoint modules and editable extrusion heights. Chromium doubles floors and triples rack power, producing 6× IT MW and the updated 3D concept. |
| A6 | Pass | Actual Chromium PDFs contain exactly two A4 pages in JA and EN at both sizes. Actual clipboard content matches the utility draft. Report cover and second-page print rendering visually inspected. |
| A7 | Pass | Three candidates saved, reloaded, compared, sorted and reopened from localStorage. |
| A8 | Pass | JA/EN workspace, evidence, assumptions, report and utility draft exercised in Chromium. |
| A9 | Pass | Final `npm run build`, `npm run lint`, 14 Vitest tests and all 14 Playwright checks pass. Normal workflows and final production-preview smoke have no console errors; deliberately failed API requests remain explicit unknowns without JavaScript errors. |
| A10 | Pass | 1440×900 and 1280×800 screenshots inspected; no horizontal workspace overflow, primary actions visible, keyboard activation/Escape/focus behavior checked. |

- **Done:** all requested implementation and acceptance checks. Final production build also evaluated the sample and rendered the updated report successfully, with zero console errors. Final screenshots and bilingual PDFs are in `docs/screens/`.
- **Final data:** five OSM regional bundles, nine illustrative samples, **344** official 2019 zoning polygons after the upland sample relocation, and **3,429** verified original tile responses (1,613 rasters / 1,816 official 404 coverage records). Earlier milestone counts are historical.
- **Not done:** no unmet A1–A10 criterion. Utility confirmation, current legal/zoning confirmation, cadastral/ownership checks and detailed engineering are deliberately outside this screening prototype.
- **Next:** no pending implementation. Run `npm ci && npm run dev`, or `npm run build && npm run preview`, as documented in `README.md`.
- **Known limitations:** utility capacity/timing and usable/diverse fiber remain unknown; zoning is historical; conceptual yards are not vendor-equipment-sized; live APIs and uncached map navigation depend on source availability. Vite reports a nonblocking large-JavaScript-chunk warning, primarily MapLibre.
- **Shutdown/cleanup:** stopped only the two servers started for this task (ports 5187 and 5188); verified neither responds. Removed superseded early screenshots/report. No commits, pushes, `gh` or deployments.

## Reversible assumptions
- Sample polygons are explicitly illustrative, not cadastral boundaries or statements of availability/ownership.
- Public hazard rasters establish mapped hazard presence, not a guarantee of safety. HTTP 404 is “outside published coverage”; network failure is unknown, never zero.
- Official historic zoning was obtained within the investigation time budget; uncovered locations and current legal status remain unknown.
- No commits, pushes, `gh`, production deployment or external writes. Only specified public data sources are read.

## Round 1 fixes

This section supersedes the earlier numerical examples and acceptance claims; `docs/SPEC.md` is unchanged. Finding IDs below mean the report number and its one-based `findings` index, excluding `merged.json`.

### Correctness and evidence

- Fixed plant yards now **cap** IT capacity using explicit editable accommodation assumptions, including N+1 generators/transformers, switchgear, cooling and access/clearance allowances. Halls shrink to the delivered capacity; their actual footprint × floors agrees with FAR and reported floor area. These allowances are screening assumptions, not vendor dimensions or engineered certification.
- Required area is a bracketed search of actual forward test-fits of the same scaled shape, retaining fixed setbacks/roads, plant limits, minimum area and current regulatory assumptions. Its returned parcel passes the forward capacity test.
- Zero fit overrides favorable scores. Known terrain degradation cannot improve the verdict. Unassessed flood or mostly unknown hazard pixels prevents an unqualified Promising headline.
- Special high voltage follows Japan's **AC >7kV** definition; indicative receiving bands use **peak receiving kW including PUE**, not IT MW. Supply candidates/line credit must match the receiving band. Incomplete OSM cannot prove the absence of infrastructure: missing/distant mapped supply is explicitly conditional on utility confirmation, not fabricated authoritative absence. Actual grid capacity/timing remain unknown.
- All eight official flood colors are decoded. Partial hazard ranges apply only to classified pixels; overlap is a confirmed lower bound with the unknown fraction exposed. Reports retain terrain failure, all three landslide checks and every adverse/partial criterion regardless of array position.
- With the unchanged real sample evidence, upland is **Conditional / 77**, with 0% classified hazard coverage, not “safe.” Riverside is **Challenging / 71**, overridden by the mapped majority ≥3m flood blocker. Both plant-capped concepts are approximately **43.5MW IT** at defaults; this is hypothetical layout capacity, never utility-available power.

### Finding-by-finding disposition

| Finding | Status | Change / evidence |
| --- | --- | --- |
| 01-1 — neutral map click replaces parcel (major) | fixed | Creation requires an explicit drawing/rectangle mode; ordinary clicks preserve results and inspect modules. Browser regression. |
| 01-2 — unexplained DC terminology | fixed | IT/MW/MVA/PUE/N+1/white-space explanations and explicit non-grid-capacity qualification. |
| 01-3 — warning disconnected from consultation | fixed | Direct utility-draft and requested-date/phasing actions under the grid warning. |
| 01-4 — score-denominator contrast | fixed | 12px denominator and darker text; browser-calculated AA contrast check. |
| 01-5 — ordinary 404 console noise | fixed | Manifest-backed coverage handling returns transparent display tiles without inventing safe evaluation evidence. |
| 02-1 — switched parcel offscreen (major) | fixed | Single bounds-based camera; tested warm and rapid switching at both sizes. |
| 02-2 — 3D click destroys selection (major) | fixed | Module hit-testing/labels open inspection; selection and capacity stay unchanged. |
| 02-3 — report crops parcel (major) | fixed | Independent fitted capture, full boundary validation, uncropped image, layout key and scale. |
| 02-4 — secondary type/contrast (major) | fixed | Core labels/tables 12px, supporting labels ≥11px, print explanations 9pt; AA checks include assumptions and reports. |
| 02-5 — toast covers discipline dock | fixed | Top placement, pointer-transparent body, explicit dismissal. |
| 02-6 — flood legend misalignment | fixed | Each of eight color bins has an aligned label. |
| 02-7 — score outweighs blocker | fixed | Red blocker precedes the headline; failed-site score is smaller and explicitly overridden. |
| 02-8 — ordinary layer-console errors | fixed | Genuine coverage cache and safe display decoding; all sample/layer browser workflows assert clean consoles. |
| 03-1 — neutral click mutation (major) | fixed | Explicit-mode creation only; browser regression. |
| 03-2 — report shows searched location (major) | fixed | Separate evaluated-site capture; browser searches elsewhere and checks captured boundary pixels. |
| 03-3 — different assumptions hidden (major) | fixed | Saved-scenario differences warning, per-site summary and complete expandable assumptions. |
| 03-4 — bundled failure called unbundled | fixed | Distinct failed-download versus out-of-region evidence and actions. |
| 03-5 — English-only map accessible names | fixed | Dictionary-backed Japanese/English canvas, zoom, compass and attribution controls. |
| 03-6 — small faded denominators | fixed | 12px, darkened; measured contrast regression. |
| 03-7 — first parcel says re-evaluate | fixed | First unassessed parcel and modified boundary have separate messages. |
| 04-1 — unsupported gigawatt capacity (blocker) | fixed | Physical plant allowances cap capacity; high-density unit regressions verify every yard. |
| 04-2 — no interior still Promising (blocker) | fixed | Full-plant no-fit / zero IT is a screening knockout; narrow/unplaceable regressions. |
| 04-3 — worsening terrain improves verdict (major) | fixed | Failed categories retain adverse severity; regression traverses pass → caution → fail terrain with otherwise sufficient hazards. |
| 04-4 — unknown hazards still Promising (major) | fixed | Critical-hazard gate, classified-coverage percentage and headline evidence warning. |
| 04-5 — 66kV confused with statutory special HV (major) | fixed | AC >7kV statutory check separated from project receiving suitability; 22kV regression. |
| 04-6 — voltage based on IT MW (major) | fixed | Peak receiving kW including PUE; boundary and PUE regressions. |
| 04-7 — drawn floors exceed FAR (major) | fixed | Actual drawn hall/admin floor areas satisfy FAR and agree with capacity arithmetic. |
| 04-8 — inverse fails forward fit (major) | fixed | Forward-verified required parcel, including minimum area and fixed reservations. |
| 04-9 — inappropriate lines earn credit (major) | fixed | Demand-band filtering for lines, supply routes and draft candidates; low-voltage regressions. |
| 04-10 — compass-dependent shape penalty | fixed | Local metric oriented bounding rectangle instead of axis-aligned geographic bbox. |
| 05-1 — missing official flood colors (major) | fixed | Both omitted shallow classes restored and every official color covered by unit tests. |
| 05-2 — nonmonotonic terrain (major) | fixed | Severity-preserving verdict aggregation and explicit transition regression. |
| 05-3 — partial hazards shown as zero (major) | fixed | Partial/subset labels, lower-bound overlap, unknown percentage and report inclusion. |
| 05-4 — wrong/unusable report map (major) | fixed | Evaluated-parcel camera independent of interactive map/search; boundary/frame assertions. |
| 05-5 — omitted terrain/landslides (major) | fixed | Stable report policy includes all landslides and terrain, plus future adverse criteria. |
| 06-1 — cancelled shared tile loses flood (major) | fixed | Shared transport has its own lifetime; independently abortable consumers; unit and delayed browser regressions. |
| 06-2 — zero fit promoted (major) | fixed | Physical fit knockout, irrespective of score. |
| 06-3 — malformed SavedSite crashes compare (major) | fixed | Nested finite-value/schema guards, visible rejection and comparison recovery boundary; unit/browser regressions. |
| 06-4 — save toast hides Evaluate | fixed | Top pointer-transparent notification, cleared on new valid creation/cancellation. |
| 06-5 — no station means no 3D | fixed | Framing/reveal depend on evaluation, never station availability; unavailable-power browser flow confirms 3D. |
| 06-6 — report slices metrics by index | fixed | Explicit essential/adverse/partial policy; appended-criterion regression. |
| 06-7 — regional allowlists drift | fixed | README region checklist, dimension-derived tile bbox and browser smoke over the complete sample registry. |
| 06-8 — map controls bypass dictionaries | fixed | Localized tooltips, names and map label; both languages checked. |
| 07-1 — undisclosed automatic disclosure (major) | fixed | Bundled-only default; recipient/timing notice and explicit enablement, separate lookup/live-OSM actions; zero-external-request browser assertion. |
| 07-2 — vulnerable XML parser | fixed | Patched @xmldom/xmldom 0.9.12 override; XML/JSON OSM conversion regression; full and production audits report zero vulnerabilities. |
| 07-3 — missing CSP | fixed | Preview CSP/referrer headers; browser verifies the actual response. Static-host header configuration documented. |
| 08-1 — infeasible layout Promising (major) | fixed | Zero fit knockout and focused engine tests. |
| 08-2 — offshore edit retains locality/identity (major) | fixed | Boundary edits fork UUID identity and reset locality to unverified; browser verifies original saved sample is not overwritten. |
| 08-3 — snapshot cropping | fixed | Independent full-parcel capture and contained report image. |
| 08-4 — stale warning blocks Evaluate | fixed | Clear stale notices on valid/cancelled drawing; notifications cannot intercept the action. |
| 08-5 — map-control locale gaps | fixed | Shared dictionary for visible tooltips and accessible names. |
| 08-6 — low-contrast small labels | fixed | Larger/darker secondary text; real computed-color/background AA checks. |
| 08-7 — layer-console errors | fixed | Genuine cached coverage responses plus corrected transparent-canvas decoding; normal browser flows collect no console/page errors. |
| 09-1 — visible layer defeats deadline (major) | fixed | Independent consumer abort/deadline and bounded shared transport; pending visible flood test finishes under ten seconds with unknown evidence. |
| 09-2 — uncompressed eager GeoJSON | fixed | Build emits gzip GeoJSON/metadata; preview negotiates compressed delivery; actual Content-Encoding checked. Inzai geometry is 83% smaller; tile metadata 93% smaller. |
| 09-3 — failed lookup claims verified | fixed | Explicit idle/loading/verified/error states; failed reverse lookup keeps draft unverified. |
| 10-1 — fast switching loses 3D (major) | fixed | Request-generation protection and unified site framing, tested under 70ms switching. |
| 10-2 — flood rejection lacks hierarchy | fixed | Red top blocker, subordinate overridden score, flood-evidence action and water volume. |
| 10-3 — faded units/concept captions | fixed | Dark secondary palette, ≥11px support / 12px core type and contrast regression. |
| 10-4 — demo flood-console errors | fixed | Both viewport suites enforce clean ordinary layer workflows. |

### Owner notes

| Note | Status | Change |
| --- | --- | --- |
| 1 — hero camera | fixed | Parcel occupies approximately 53% of map width at 58° pitch; site/overview toggle retains supply context; slow arrival rotation is disabled for reduced motion. |
| 2 — campus massing | fixed | Tall halls, low yards with counted transformer/generator blocks, repeated cooling boxes, admin, boundary/setback, compact name/figure labels and key; 850ms rise and other-discipline dimming. |
| 3 — sharp basemap | fixed | Basemap sources maxzoom18; sample completion selects aerial imagery; real overview and z17–18 tiles bundled. |
| 4 — JST dates | fixed | Shared Asia/Tokyo date formatter across evidence, summary, comparison, report and draft; midnight-boundary regression. |
| 5 — visible progression | fixed | Actual completed stages reveal power → hazard → terrain/site → zoning → fit, 360ms each (~1.8s minimum), overlapping acquisition rather than adding a second delay. Browser verifies order/timing. |
| 6 — top reasons | fixed | Three concise reasons under the score; red hard stop above the verdict. |
| 7 — flood in 3D | fixed | Translucent parcel water at the maximum classified class's lower bound, labeled 3–5m / maximum scenario and explicitly not uniform actual depth. |

### Verification and remaining boundaries

- **Final verification passed:** `npm run lint`, `npm test` (**41 tests**), `npm run build`, and `npm run test:e2e` (**34 checks**, both required viewports). Ordinary workflows assert zero console/page errors; intentionally failed public requests assert visible unknown/error states instead.
- Real cache: **10,407** verified source responses (**7,847** original rasters, **2,560** official 404 coverage records); no fabricated terrain/hazard values.
- **Visually inspected all four fresh 3D screenshots:** `docs/screens/round1-{upland,riverside}-3d-{1440x900,1280x800}.png`. Checked framing, massing/labels, readable verdict hierarchy and water volume at both sizes. All eight final JA/EN upland/riverside PDFs have exactly **two A4 pages**; rendered report pages were also inspected.
- No Round 1 finding intentionally deferred. Remaining boundaries are explicit: incomplete OSM/public hazard coverage, historical 2019 zoning, unknown utility capacity/timing/fiber, and conceptual rather than vendor-certified engineering. Vite's large MapLibre bundle warning remains nonblocking.
- No commits, pushes, `gh`, deployments or external writes. Browser tests stopped their own **5191** preview; acquisition workers completed. The other owner's preview on **4173** is untouched and still responds HTTP 200. No task-owned server remains running.

## Round 1b fixes

This section supersedes Round 1's outside-area semantics, bundled-only default and sample scores. `docs/SPEC.md` remains unchanged.

### Evidence and runtime services

- Each hazard summary separately retains **classified**, **outside published assumed area**, and **unknown** pixel counts. Official HTTP 404 responses and transparent pixels in successfully obtained tiles count as outside-area evidence: **pass / estimated**, not unknown and not a safety guarantee. Unfetched tiles, network failures, timeouts, unrecognized depth colors and missing local bundle files remain unknown; a local file's 404 cannot masquerade as an official response.
- The fixed outside-area caveat is present in the evidence and report methods: **“published national dataset only; small rivers / inland flooding may be unmapped — confirm with the municipal hazard map”**, with a Japanese translation. Flood depth intervals retain the official RGB classes; partial means cover evidenced pixels, treating outside-area pixels as no inundation in the published scenario, never as measured safety.
- Hazard coverage now means **classified + outside versus unknown**, not the proportion carrying a depth color. Only genuinely unknown coverage contributes to the insufficiency gate; mostly unknown flood coverage still blocks Promising even if other layers are available.
- With the real bundled sample data and default assumptions, upland is **Promising / 89**, riverside is **Challenging / reference score 82**, overridden by the majority **≥3m flood knockout**. Both show **100% hazard evidence coverage / 0% unknown**, without the insufficient-hazard warning. Their approximately **43.5MW IT** remains a hypothetical plant-capped layout, not available grid capacity.
- External public services are **ON by default**, with both on/off choices persisted in localStorage. The short GSI / hazard-portal coordinate-recipient notice and detailed disclosure remain visible; switching off prevents new external lookups and leaves unbundled evidence unknown. Search, reverse lookup and live OSM retain their separate explicit actions. Storage failures are surfaced.
- Retained **16 genuine official 404 responses observed during Playwright runs**, including their original URLs and actual request timestamps, in the tile ledger; no neighboring response was inferred. The acquisition script includes the extra northern row exposed by the tilted camera. The ledger now contains **10,423 source responses**, including **2,576 official 404s**.

### Results and 3D presentation

- Results now lead with verdict and score, **up to three one-line, severity-dotted reasons**, and one compact amber capacity / energization-date consultation line with a direct draft link. Evidence coverage, secondary warnings, full blockers and capacity explanations live in evidence cards instead of stacked headline warning boxes.
- A knockout's score is small, grey and labelled **Reference score / 参考スコア**; its red reason is prominent. The flood evidence action and consultation-date/phasing editor remain available within the appropriate evidence cards.
- Campus labels show short names only; figures remain available on hover or module selection. Screen-space collision filtering runs with the map render and prioritizes infrastructure / the active discipline. Hidden labels do not prevent selecting the underlying 3D modules.
- Riverside water uses a stronger translucent blue volume with a solid top perimeter at the actual **3m class lower bound**. The **3–5m** label is anchored to the parcel's water edge and stays fully inside both required viewports; its text explicitly says maximum-scenario class, not uniform parcel depth.

### Verification and remaining boundaries

- **Passed:** `npm run lint`, `npm test` (**48 unit tests**), `npm run build`, and `npm run test:e2e` (**36 checks**, 1440×900 and 1280×800). The browser suite covers both sample verdicts, the municipal caveat / estimated confidence, absence of false insufficiency warnings, persisted default-on/off choices, single-line result structure, label non-overlap, contained water labels, normal clean consoles, and existing drawing, comparison, reports, drafts and unavailable-data recovery. Both languages' upland/riverside reports remain exactly two A4 pages.
- **Fresh screenshots saved and visually inspected:** `docs/screens/round1b-upland-3d-1440x900.png` and `docs/screens/round1b-riverside-3d-1440x900.png`, plus the corresponding `1280x800` images. Checked readable verdict hierarchy, no overlapping module labels, fully visible anchored flood-class label, stronger blue water / top edge, and the compact consultation line. The first inspection caught a clipped flood label; its anchor was corrected before the final passing run.
- No Round 1b request remains unmet. Published-data limitations, unknown grid capacity / energization date, historical zoning and conceptual engineering assumptions remain explicit. The existing Vite large-bundle advisory is nonblocking.
- Production `dist/` was rebuilt. No commits, pushes, `gh`, deployments or external writes. The other owner's **4173** preview was left untouched. Playwright stopped its own **5191** preview after verification; no task-owned server remains running.

## Round 2 fixes

This section supersedes earlier implementation descriptions, numerical examples and verification counts. `docs/SPEC.md` and its acceptance criteria are unchanged. Reviewed only the ten individual `reviews/round2/01-*.json` through `10-*.json` reports, not `merged.json`: **17 major and 36 minor findings**. IDs below are the report number and one-based finding index.

### Correctness, evidence and delivery boundaries

- Every bus voltage is retained, including `275000;66000`. Receiving candidates, overview labels and utility drafts use the **matching bus**, not the maximum voltage at that station. Regional indicative bands include Hokkaido 187 kV and Kansai/Chubu 77 kV; they remain assumptions pending utility confirmation, not evidence of available supply.
- Generator/transformer accommodation is integer-packed **per physically placed yard**, with switchgear reserve per receiving yard. Fixed-area 2:1 equipment/clearance envelopes are explicit screening assumptions, not vendor dimensions. Separate leftover yard areas cannot be pooled. Forward and inverse fits use the same accommodation calculation.
- Compatible zoning no longer adds an adverse category solely because historic-data caveats exist. Clipped polygon-union coverage prevents overlapping polygons from double-counting known area. The upland parcel now explicitly reports approximately **5.47% mapped / 94.53% unknown zoning** after coordinate rounding. Its uncovered legal limits remain unknown; the concept conservatively uses the stricter mapped/fallback design assumptions, not a fictional whole-parcel official designation.
- Wholly unavailable or predominantly decoded no-data elevation withholds normal development yield and the supply draft, warning of possible **sea, water or unmapped terrain**. No-data does not prove a marine classification. The offshore browser regression uses genuine acquired Tokyo Bay evidence; the address-search coordinate fixture is explicitly labeled, not substituted hazard or terrain evidence.
- The default real upland/riverside examples now score **93 / Promising** and **82 / Challenging**, respectively, with approximately **43.5 MW hypothetical plant-capped IT**. The mapped majority ≥3 m flood knockout still overrides the riverside score. Neither concept establishes utility capacity, current zoning permission, land availability or engineering feasibility.
- Regional power GeoJSON is reduced from the reviewed 1.6–12.8 MB range to **0.17–0.79 MB raw / 35–153 kB gzip**. Needed properties and all bus voltages are retained; coordinates are rounded to six decimals. Roads are partitioned into local cells instead of downloaded nationwide per region. Zoning is **1.09 MB raw / 248 kB gzip**. A compact tile index replaces the verbose provenance ledger at runtime; original queries, source dates and the full ledger remain available.
- Known bundled loads show progress rather than being replaced with unavailable evidence at the former six-second timeout. Corrupt image decoding invalidates both image and transport caches, allowing reevaluation to recover. Bundled GeoJSON is validated before use; independent saved-entry recovery and a retryable React workspace boundary prevent a blank application.
- Ordinary hazard **display** uses verified manifest coverage and z16 source overzoom caps, skipping unindexed display tiles instead of requesting predictable live 404s. Parcel evaluation can still query unbundled evidence with external services enabled. The UI discloses the display restriction: unrequested display coverage is unknown, never safe. The provenance ledger now holds **10,436 verified responses: 7,847 original rasters and 2,589 official 404 coverage records**.
- Preview explicitly sends CSP/referrer response headers; static HTML also carries applicable CSP/referrer meta directives. `frame-ancestors` still requires a host response header because browsers cannot enforce it through meta. Playwright can target a deployment via `PLAYWRIGHT_BASE_URL`; default validation uses its own **5191** preview, never the existing owner's **4173** process.

### Finding-by-finding disposition

| Finding | Status | Change / evidence |
| --- | --- | --- |
| 01-1 — equipment labels steal drawing clicks (major) | fixed | Labels/inspection are disabled throughout drawing and editing; browser draws vertices at a former label location. |
| 01-2 — empty surroundings/connectivity report cells | fixed | Every scored category retains its DC/road/fiber evidence, including explicit unknowns. |
| 01-3 — non-selected labels remain opaque | fixed | Set MapLibre marker opacity and covered opacity directly; movement/zoom browser regression. |
| 02-1 — unreadable/offscreen connection overview (major) | fixed | Compute bounds in the target flat camera, include parcel and named candidate, reserve UI padding, and draw contrasting line/endpoints plus distance/voltage. |
| 02-2 — rejection reasons ellipsized (major) | fixed | Critical text wraps in full; real Tama residential designation, confirmation caveat and terrain values remain visible without hover. |
| 02-3 — comparison loses candidate identity (major) | fixed | Sticky candidate headers and row-name column, including lower rows and horizontal scroll. |
| 02-4 — clipped flood annotation | fixed | Viewport-clamped marker offset, reapplied on render and resize. |
| 02-5 — dock obscures attribution | fixed | Dedicated unobstructed bottom attribution edge; separate navigation/scale/dock safe areas. |
| 02-6 — thumbnail/unkeyed printed GIS | fixed | Dedicated 1200×320 flat snapshot fills report width at approximately 50 mm height; readable H/R/G/C/A equipment keys, colored legend and scale. |
| 02-7 — blank report result cells | fixed | Complete scored-metric selection; browser checks DC, road, fiber and zoning rows. |
| 02-8 — unexplained persistent concept water | fixed | Separately named, independent “Concept flood volume” checkbox beside the map key. |
| 02-9 — normal live hazard 404 console errors | fixed | Verified-only display tile index, explicit unknown display policy and source maxzoom; normal regional/layer checks keep clean consoles. |
| 03-1 — obsolete “Copied” confirmation (major) | fixed | Store the exact copied draft; changed lookup text requests a fresh copy. Bilingual clipboard regression. |
| 03-2 — ambiguous “Unknown 0%” | fixed | Label the denominator explicitly as unknown hazard coverage; overall completeness separately includes fractional zoning and other evidence. |
| 03-3 — Escape fails from drawing controls | fixed | Document-level drawing cancellation, excluding active dialogs; keyboard regression. |
| 03-4 — misleading vertex validation | fixed | Longitude/latitude finite/range/required checks, field-specific messages and `aria-invalid`; invalid edits do not mutate geometry. |
| 03-5 — reversed unlabeled coordinates | fixed | Shared labeled latitude/longitude formatter in report and utility draft. |
| 03-6 — indistinguishable landslide sources | fixed | Separate debris-flow, steep-slope and landslip provenance labels. |
| 03-7 — normal hazard console errors | fixed | Same verified-display coverage policy as 02-9; no blanket console suppression. |
| 04-1 — Hokkaido draft 154/187 kV mismatch (major) | fixed | Regional receiving bands and matched candidate bus; actual Ishikari browser draft explicitly requests and names 187 kV. |
| 04-2 — multi-voltage lower buses discarded (major) | fixed | Complete parsed bus arrays; filter/match any appropriate bus while retaining maximum for general thresholds. |
| 04-3 — pooled yards overstate N+1 capacity (major) | fixed | Integer equipment packing and allocations per physical yard; 390 m²/unit regression caps capacity and verifies drawn envelopes. |
| 04-4 — compatible zoning worsens verdict (major) | fixed | Adverse-category aggregation considers actual caution/fail metrics, not caveat text; compatible-evidence monotonicity regression. |
| 04-5 — disconnected/unverified access | fixed | Connected rectangular concept spine with connectivity regression; Access explicitly describes an assumed entrance and unverified public frontage, gates, turning and fire access. No engineered-access claim. |
| 04-6 — supplied running host fails A9 | fixed in preview code | Real response-header middleware plus complete owned-preview checks; owner's 4173 process was deliberately not restarted or modified. |
| 05-1 — hidden ~95% zoning gap (major) | fixed | Union-clipped mapped/unknown parcel fractions in evidence/report and fractional completeness; uncovered legal limits remain unknown. |
| 05-2 — multivoltage candidates excluded (major) | fixed | Same complete-bus matching as 04-2; nearest receiving candidate retains every voltage and its matched bus. |
| 05-3 — construction DC credited as existing | fixed | Construction/proposed/disused/future-opening records excluded from existing-cluster credit and distinguished by map styling/legend. |
| 05-4 — scored evidence omitted from export | fixed | No positional/normal-result filtering; all scored metrics remain in the report. |
| 06-1 — multi-voltage parsing/matching (major) | fixed | Shared complete parsing and band selection; regional draft consistency tests. |
| 06-2 — invalid GeoJSON unmounts app (major) | fixed | Runtime collection/properties/geometry validation before caching/Turf, explicit retryable evidence error and React workspace error boundary. Malformed-success and render-failure browser regressions. |
| 06-3 — one bad save hides/erases others (major) | fixed | Validate/migrate entries independently; recover valid neighbors and quarantine the original corrupt payload before replacement. Reload/save/compare regressions. |
| 06-4 — corrupt successful tile remains cached | fixed | Evict raw and decoded cache on decode failure; same-session corrupt-then-valid reevaluation passes in unit/browser checks. |
| 06-5 — header checks tied to supplied preview | fixed | Explicit preview middleware, HTML meta and environment-selectable deployment target; no assumption that a config object was actually honored by the server. |
| 06-6 — presentation dispatched by English prose | fixed | Typed finding codes and categories drive UI classification; localized explanation text is not an identifier. |
| 06-7 — oversized initial JS | **not fully fixed** | Assumptions/comparison/report are lazy chunks, but MapLibre/core still produce approximately 1.82 MB minified / 505 kB gzip. Further vendor/renderer optimization remains; do not claim the large-chunk advisory is eliminated. |
| 06-8 — retired translations | fixed | Remove reported dead entries and the superseded report-map caption key. |
| 07-1 — configured security headers absent | fixed in preview code | Response middleware verified over HTTP; static meta fallback added. Response-only framing protection still belongs to the static host configuration. |
| 08-1 — ordinary offshore development concept (major) | fixed | DEM absence/no-data gate displays explicit possible-water/unmapped rejection, zero yield/no modules and disabled consultation. |
| 08-2 — long expansion plan creates third page (major) | fixed | Bounded two-line paper summary and explicit full-plan-in-draft appendix notice; full text preserved for copying. Bilingual long-plan and adverse-regional PDFs remain exactly two pages. |
| 08-3 — invalid assumption steals focus | fixed | Remove blur-time `reportValidity()` focus redirection; invalid field remains identified while the clicked next field receives focus. |
| 08-4 — discipline labels stay opaque | fixed | Explicit MapLibre marker opacity/covered-opacity values, not CSS-only opacity. |
| 08-5 — Escape fails on drawing controls | fixed | Same document-level keyboard handling as 03-3. |
| 08-6 — missing evidence behind report scores | fixed | Every scored category retains its concise normal/unknown evidence. |
| 08-7 — supplied host/header contract | fixed in preview code | Owned production-preview response-header checks; existing 4173 server intentionally untouched. |
| 09-1 — slow bundled power discarded (major) | fixed | Slim properties/precision, local road partitions, recursive negotiated gzip and independent known-data progress. Cold 5 Mbps and delayed-6.6-second transfer regressions both retain power evidence under the ten-second evaluation deadline. |
| 09-2 — MapLibre defeats dimming | fixed | Marker API opacity survives camera movement; existing acceptance check restored. |
| 09-3 — preview lacks headers | fixed in preview code | Explicit HTTP middleware and CSP meta; header checks use the owned current build. |
| 09-4 — monolithic initial application JS | **not fully fixed** | Optional dialogs no longer load initially; the renderer-heavy initial chunk remains large, as disclosed for 06-7. |
| 10-1 — reassuring flooded comparison score | fixed | Verdict and full primary blocker precede subdued, explicitly reference-only scores. |
| 10-2 — unchanged MW lacks bottleneck | fixed | Binding per-yard plant/switchgear/cooling cap is explained directly beside live capacity and in fit details. |
| 10-3 — resized flood annotation clips | fixed | Render/resize clamping and both required viewport screenshots. |
| 10-4 — demo fails complete acceptance suite | fixed in current build | Full owned-preview suite covers both viewport projects and actual response headers; no claim that another owner's stale process was replaced. |

### Verification

- **Passed on the final source/build:** `npm run lint`, `npm test` (**64 unit tests**), `npm run build`, and `npm run test:e2e` (**62 browser checks**, 31 at each required viewport, approximately 7.1 minutes). Normal real-data/layer workflows assert clean browser consoles. The deliberately injected React render exception is separately identified and expected, not a blanket exception to ordinary-console assertions.
- Cold **5 Mbps** browser scenarios finished in approximately **5.9 seconds** including page startup, retaining bundled power, zoning and 100% hazard evidence coverage. The separate **6.6-second delayed power transfer** cases finished in approximately **9.4 / 9.6 seconds**; their evaluation assertions remain below ten seconds and the known power evidence is retained. No timeout/coverage acceptance threshold was relaxed.
- **Fresh screenshots inspected at 1440×900 and 1280×800:** `round2-discipline-*`, `round2-overview-*`, `round2-overview-hazard-*`, `round2-river-resized-*`, `round2-rejection-reasons-*`, `round2-comparison-sticky-*`, `round2-invalid-data-recovery-*`, `round2-workspace-recovery-*` and `round2-offshore-*` in `docs/screens/`. Inspection caught the new coverage notice overlapping the map legend: they now occupy a shared vertical stack, and overview padding follows its actual height; the added non-overlap regression passes at both sizes.
- **Print inspection:** all **16 fresh `round2-*.pdf` artifacts** independently verified as exactly two actual A4 pages using PDFKit, in addition to Playwright page-count assertions. They cover bilingual long plans and adverse Tama/Osaka/Kitakyushu reports at both viewport sizes. Default upland/riverside bilingual PDF regressions also pass. Rendered genuine A4 pages are in `round2-a4-{upland,river,tama}-page{1,2}-{ja,en}.png`; inspected the keyed full-width maps, complete rejection text, normal/unknown evidence, long-plan appendix notice, sources and second-page disclaimer. Print evidence remains at least 9 pt; no source/disclaimer was clipped to force pagination.
- **Disposition:** all **17 major findings fixed**, **34 minor findings fixed in the current app/owned preview**, with the two duplicate initial-JavaScript-size minors **06-7 / 09-4 only partially addressed**. Optional dialogs are lazy, but the renderer-heavy initial chunk and Vite advisory remain; the advisory threshold was not increased to hide it.
- **Shutdown / scope:** Playwright stopped its owned **5191** preview; a direct request confirms the port is closed and no task-owned process remains running. The other owner's **4173** process was left untouched. No commits, pushes, `gh`, deployment, fabricated evidence or external writes.

## Round 3 fixes

This section supersedes earlier behavior and numerical examples, particularly DEM-as-rejection, proportional hall shrinkage and faded interactive labels. `docs/SPEC.md`, sample boundaries and original evidence are unchanged. Finding IDs refer to the ten individual Round 3 reports, not `merged.json`.

### Evidence and stated screening assumptions

- **Area-weighted zoning:** recognized classification and valid coverage/FAR have separate union-clipped coverage fractions. Each regulatory metric earns `known area × known score + unknown area × 0.5`; missing or unsupported classifications never earn Pass credit. Incomplete designation is not a whole-parcel Pass, and its confidence remains unknown. Mapped residential overlaps still retain adverse status.
- **Boundary contacts:** zero-area contacts and clips ≤1m² are excluded. Exclusive-residential coverage ≥2% is the stated screening rejection threshold; smaller positive overlaps are review items, not automatic rejection. These are explicit screening assumptions, not a legal de minimis exemption.
- **Terrain uncertainty:** failed DEM retrieval leaves elevation/terrain unknown; it does not prove sea, prohibit development or force 0 MW. The geometric concept remains computed with a flagged flat, serviced platform assumption, propagated to fit, comparison and report. Decoded official no-data is separately identified as possible water/unmapped land, not a verified coastline. Insufficient terrain evidence prevents Promising. Known adverse terrain also flags grading, retaining structures, cut/fill and access gradients; inverse area is only plan-area yield.
- **Coastal hazards:** storm surge and tsunami use official depth-class intervals. At least 2% overlap caps the verdict at Conditional pending a protection/platform strategy; more than 50% at depths ≥3m rejects, consistent with the majority-flood rule. Insufficient individual flood/surge/tsunami coverage also prevents Promising. Policy values live in `SCREENING` in `src/config.ts` and are stated in the bilingual UI; they are not statutory approval thresholds.
- **Deadline and isolation:** a 7.5s evidence-publication budget reserves time for calculation/rendering before ten seconds. Slow power, zoning or roads publish an honest partial snapshot, with unknown/pending items that update automatically. Primary power/DC evidence is available independently of optional road shards; any missing shard makes road distance unknown without discarding power.
- **Physical concept:** retain viable ≥400m² gross hall envelopes and reserve 80m² per hall per floor for fixed cores/support before white-space calculation. Delivered IT is the lesser of rack potential and per-yard plant accommodation; unused floors remain visible rather than shrinking AI halls into tiny towers. These fixed design allowances are exposed in the method, not represented as vendor-validated engineering. Utility-area metadata, independent of demo IDs, selects receiving bands.

### Finding-by-finding disposition

All **16 major** and **16 minor** findings are addressed; duplicate findings share the same root-cause fix.

| Findings | Severity | Change / regression evidence |
| --- | --- | --- |
| 01-1, 03-1, 04-4, 05-2, 08-1 | major | Weighted regulatory scoring, mostly-unknown badges/confidence and visible unknown fractions; exact 5.47%-known unit case and real-sample browser checks. |
| 02-1 | major | Independent, fully readable coordinate columns with an adequate delete-button column; invalid edits retain geometry and show complete field errors. Browser non-overlap assertions and screenshot. |
| 03-2 | major | Sequential area-qualified custom names, editable before save, centroid locality and comparison location column; two distinct custom parcels survive save/reload. Also resolves minor 08-2. |
| 04-1 | major | Depth-based surge/tsunami caution and knockout gates, including majority-unknown coverage; unit and browser shallow/severe fixtures. |
| 04-2, 06-1 | major | Positive clipped area and material residential fraction, not geometric touching alone; boundary/point/sliver unit cases and browser boundary fixture. |
| 04-3, 05-1 | major | DEM transport failure and official decoded no-data remain distinct uncertainty, with computed assumption-qualified fit; unit and browser regressions. |
| 06-2 | major | Strict recognized zoning-code and numeric-limit parsing, including direct engine callers; malformed/unsupported fixtures remain unknown. |
| 06-3 | major | Independently settled road shards and early primary evidence; failed/delayed-road unit and browser cases retain power. |
| 09-1 | major | Publication deadline covers bundled requests, not only rasters; 11-second power/zoning/road delays show a partial result before ten seconds, then recover automatically. |
| 10-1 | major | Explicit 1kW rack-limited baseline → 10kW higher-density scenario visibly changes headline MW. Adjacent binding-cap explanation identifies the actual effective levers. Browser headline/draft checks. |
| 01-2, 03-4 | minor | Inline supply-date and expansion-plan editing in Utility draft; text regenerates in place and exact-draft copy state stays correct. |
| 02-2 | minor | Light/Standard zoom capped at 16.5; clearly labeled aerial action offers parcel detail. Browser navigation check. |
| 02-3 | minor | Concise, deduplicated primary blockers restore hierarchy; full decisive evidence remains available and prints. Existing rejection-wrapping regression retained. |
| 02-4 | minor | No-fit hides building-role key and interactive discipline advertising; explicit no-layout message and browser check. |
| 02-5 | minor | Common depth bins and overlapping provider-specific shallow bins are grouped/explained separately in JA/EN; browser legend assertions. |
| 03-3 | minor | Comparison correctly says “Saved assumptions” / 「保存時の前提」, not an edit action. |
| 03-5 | minor | 2D/3D button names the next action without contradictory pressed semantics; both states exercised. |
| 04-5 | minor | Viable gross hall envelopes and fixed cores prevent density-driven micro-towers; geometric unit checks and unchanged gross-floor-area browser regression at six floors / 60kW. |
| 04-6 | minor | Adverse real terrain qualifies platform feasibility and plan-area inverse yield in the fit and report; unit and Tama browser checks. |
| 06-4 | minor | Typed utility-area metadata and documented new-region policy; non-demo-ID unit case and regional bus/draft browser coverage. |
| 07-1 | minor | Confirmed clear-local-data action removes shortlist plus every recovery copy, preserving unrelated storage/preferences; unit and browser cancel/confirm checks. |
| 07-2 | minor | External services default off; explicit opt-in and recipient/timing disclosure persist. Unit/default/privacy browser checks. |
| 08-2 | minor | Distinct custom identity/location; shares major 03-2 regression. |
| 08-3 | minor | Verified cached imagery/ancestor cropping and real cartographic fallback avoid expected absent-imagery requests; unit and browser console/fallback checks. No false blank “land” evidence. |
| 10-2 | minor | Interactive labels remain opaque, legible and strongly focused while geometry dims; contrast/focus checks survive movement. |

### Camera, sample results and documentation

- Evaluation arrives at **58° pitch**, framing the campus at approximately **half the map width**, followed by a short **−18° → −10° / 2.4s** bearing sweep. Reduced motion skips the animation. Resize/legend changes no longer flatten the camera; overview still keeps both named connection endpoints clear. Both viewport projects check pitch, width, sweep, labels and non-overlap.
- **Real Inzai upland: Promising / 88**, with **94.53% zoning unknown**, neutral-weighted **5.3/10** regulation, and an approximately **43.5MW** hypothetical plant-capped concept. The former full 10/10 regulation was incorrect; the corrected score is lower because unknown zoning no longer earns Pass points. No evidence or thresholds were tuned to preserve Promising.
- **Real Inzai riverside: Challenging / 82 reference points**, overridden by the actual official majority **3–5m flood** blocker. Its approximately **43.5MW** concept is explicitly hypothetical, not evidence of developability, legal approval or utility supply.
- Historical 2019 zoning still needs current municipal confirmation. Grid capacity, energization timing, geotechnics, public-road access and diverse fiber remain unverified. Official outside-area hazard evidence is not proof of safety.
- README now matches run/test/data-refresh behavior, opt-in privacy, uncertainty/capacity policies and a timed **90-second demo**. Long bilingual adverse reports retain all evidence at **≥9pt**, in two actual A4 pages; spacing, not missing evidence or clipped disclaimers, resolves pagination.

### Final verification

- **Passed on the final implementation:** `npm run lint`, `npm test` (**88 unit tests**), `npm run build`, and `npm run test:e2e` (**94 browser checks**, 47 at each required viewport, approximately 10.7 minutes). No acceptance threshold was weakened. Vite's existing large-JavaScript-chunk advisory remains nonblocking; its warning limit was not raised.
- **Fresh 1440×900 screenshots inspected:** `round3-inzai-upland-ja-1440x900.png`, `round3-inzai-river-ja-1440x900.png` and `round3-inzai-upland-en-1440x900.png` in `docs/screens/`. Confirmed the real Promising / Challenging distinction, prominent zoning uncertainty, visibly tilted campus, readable hall heights, approximately half-map campus width, readable labels and unobscured flood annotation. Also inspected `round3-coordinate-error-1440x900.png` and `round3-density-demo-1440x900.png`.
- **Print inspection:** independently checked all **16 freshly generated `round2-*.pdf` regression artifacts** with PDFKit: exactly two actual A4 pages each. Inspected direct PDF renders `round3-a4-osaka-en-page1.png` and `round3-a4-osaka-en-page2.png`, including the full blocker, all category evidence, terrain/platform qualification, long-plan appendix notice, sources and final disclaimer. Print text remains ≥9pt.
- **Remaining Round 3 work:** none. Current municipal/legal confirmation, utility response and detailed engineering remain explicitly outside this prototype, not missing evidence replaced by invented values.
- **Shutdown / scope:** Playwright stopped its owned **5191** preview; a final listener check confirmed the port is closed. The other owner's **4173** process was left untouched. No commits, pushes, `gh`, deployment, fabricated evidence or external writes.

## Round 4 fix

- **Done:** `WORST_METRIC_CAP` in `src/config.ts` now limits **hazards, power and physical site** categories to the lower of their existing mean score and the worst metric's cap: **fail 20%**, **caution / unknown 60%** of category weight. Unknown still contributes neutral **0.5** to the mean; missing evidence cannot release a caution cap, and a mean already below its cap never rises. Other category means, area-weighted zoning, source evidence, sample boundaries and verdict thresholds are unchanged.
- **Saved comparisons and explanation:** existing saved category/total scores receive the same downward-only caps when loaded; a saved verdict is never promoted. Japanese/English scoring explanations in the evidence panel and report state the rule. Missing suitable power infrastructure remains unconfirmed OSM evidence requiring utility consultation, not fabricated proof of absence. Failed power metrics receive the same 20% cap.
- **Real sample confirmation at both required viewports:** Inzai upland remains **Promising / 79**, with **25/25 hazards**; riverside remains **Challenging / 59 reference points**, with **5/25 hazards**, overridden by the unchanged majority **3–5m assumed-maximum flood** blocker. Power is **21/35** for both, reflecting unverified connection/capacity evidence. Reloaded comparisons and bilingual reports show the same results. No threshold was tuned to force either verdict.
- **Verification:** `npm run lint`, `npm test` (**95 unit tests**), `npm run build`, and the complete `npm run test:e2e` (**96 browser checks**, 48 at each viewport) all pass. Focused regressions cover worsening flood evidence, passing metrics not averaging away a failure, power/site caps, unknown supply, saved-score migration and comparison/report consistency. Bilingual default, riverside, long-plan and regional reports retain two actual A4 pages without reducing text size or removing evidence. The first expanded report explanation caused an extra page; concise wording fixed it. Two intermediate browser timeouts did not recur in the complete passing run.
- **Not done / next / known limitations:** no remaining Round 4 implementation. Utility capacity/timing, current municipal designation and detailed engineering remain unverified; cap percentages are explicit screening assumptions, not physical measurements. Vite's existing nonblocking large-chunk advisory remains.
- **Shutdown / scope:** Playwright stopped its owned **5191** preview. The other owner's **4173** preview was left untouched. Generated historical screenshot/PDF changes were discarded to keep this a small source/test/documentation change. No commits, pushes, `gh`, deployment or new external-data acquisition.

## Round 4 fixes

This section supersedes the earlier singular **“Round 4 fix”** policy: permanently unknown utility capacity must not cap geographic power access. The binding SPEC and acceptance criteria are unchanged. Read `04-dc-domain-expert.json` first, then all other numbered Round 4 reports; `merged.json` was not used.

### Domain decisions and real evidence

- **Inundation:** retain the strict **>50% at ≥3m** knockout. Flood, surge and tsunami **overlap ≥2%** each prevent Promising until critical-plant protection/platform or avoidance is demonstrated. This includes the expert's 30–49% severe-flood cases; lack of a majority knockout is not a protected platform.
- **Coverage:** propagate each raster's known/total fraction into scoring and completeness. **Any of six hazard layers unassessed or ≥2% unknown** independently blocks Promising; averaging five complete layers cannot hide an unresolved critical layer. The 2% material-overlap/coverage policies are disclosed conservative screening assumptions, not statutory thresholds.
- **Power:** capacity/energization remain explicitly **unknown, unscored and subject to utility consultation**. All **35 points** compare geographic distances, receiving-voltage-band suitability and mapped asset counts. Only explicitly decisive **failed** physical metrics cap hazards/power/site at 20%; review/unknown metrics do not impose a category cap.
- **Terrain:** slope **>5°** or parcel relief **>5m** independently lowers terrain credit and blocks Promising pending a grading/platform/access plan. **>15° / >15m** is a decisive concern. Required area remains plan-area-only; no cut/fill quantities are inferred.
- **Layout:** every retained occupied module must be served by one connected internal road component. Inaccessible concave-parcel modules are dropped. A compact, unequal five-module fallback accommodates the expert's approximately 0.53ha small-site case with 5MVA transformers and a 1MW target. A failed twelve-slot/compact search is explicitly algorithmic uncertainty, not proof of physical/legal impossibility. FAR-rejected candidates return an empty feature collection, never a zero-MW full campus. FAR-shrunk halls retain driveway connections.
- **Emergency power:** N+1 means component counts at assumed steady load only. Fuel autonomy/consumption, tanks/delivery/safety space, UPS, alternator MVA/start-up/load steps and Japanese Fire Service Act hazardous-material approvals remain unresolved; no emergency-duration claim was introduced.

**Actual bundled Inzai evidence, confirmed through the normal browser/save/report workflow:**

| Sample | Verdict / reference score | Power | Hazards | Site | Regulation | Surroundings | Connectivity |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Upland | **Promising / 93** | 35/35 | 25/25 | 15/15 | 5.3/10 | 10/10 | 2.5/5 |
| Riverside | **Challenging / 68** | 30.3/35 | 5/25 | 15/15 | 5/10 | 10/10 | 2.5/5 |

Upland has **16,560/16,560** flood pixels outside the published assumed area, no unknown flood pixels, and DEM relief **3.8m**, maximum slope **1.2°**, **88/88** valid points. Riverside has **16,416/16,416** classified flood pixels, **100%** mapped overlap and **87.6% at ≥3m**, maximum class **3–<5m**; DEM relief **0.4m**, maximum slope **0.2°**, **88/88** valid points. Outside-area evidence is not measured safety. The hypothetical plant-capped concept remains approximately **43.49MW** for each, not a protected/developable or supplied campus.

The previous **79/59** scores change naturally to **93/68** because removing the permanent **21/35** power ceiling exposes actual geographic scores **35/35 versus 30.3/35**. The existing physical-flood cap remains **5/25** riverside. The new **25-point** total gap is therefore evidence-driven, not sample-specific threshold tuning. Sample geometry, source data, the 70-point positive threshold and majority-flood rule were not altered to force these outcomes. Upland's **94.53% unknown zoning** remains neutral, not a Pass.

### Every numbered report

| Reviewer / finding | Correction and regression evidence |
| --- | --- |
| 01-1, 01-2 · minor | Drawing/editing hides prior evaluation, save/report actions and campus until evaluated. Header explicitly distinguishes bundled-only data from enabled external services. |
| 02-1 · major | Light/Standard source `maxzoom=18`; 256px-tile camera ceiling17, explicit maximum-detail/aerial guidance, site view defaults aerial. Ancestor fallback is limited to one zoom, not enormous coarse cartographic crops. |
| 02-2 · major | Legend and Civil/Access dock share a bottom stack. Browser geometry checks verify separation and attribution clearance at both required viewports. |
| 02-3, 02-4, 02-5 · minor | Coverage/method glossary becomes a disclosure while category evidence stays initially reachable; assumptions prioritize rack/floors/PUE/coverage above grouped electrical/site controls; comparison prose is normal readable sans-serif, numeric cells remain monospaced. |
| 03-1 · major | Stop camera transitions on drawing/view changes; remove reentrant `moveend` animation; derive toggle from actual camera and prevent resize reframing while drawing. Live-animation interruption/draw/re-evaluate/2D browser regression checks no errors. |
| 03-2, 03-3 · minor | Japanese status vocabulary and English singular/plural vertices; separate persisted JA/EN preference, Japanese only as first-visit default. |
| 04-1, 04-3 · major | Material flood and per-layer unknown gates above; focused 2/30/49/50% flood, 49% unknown with/without 1% wet, and 2% coverage-boundary regressions. |
| 04-2, 04-4 · major | Road-served module filtering, U-shaped regression, unequal compact small fit, algorithm-limit wording and empty failed geometry. Connected access also checked for positive regular/concave/compact/FAR-shrunk fits. |
| 04-5 · major | Full-range geographic power scoring, unscored utility unknowns and near/far asset regressions; real samples no longer share a permanent power ceiling. |
| 04-6 · major; 04-7 · minor | Independent relief grading/score/verdict gates; explicit component-count-only N+1 and unresolved emergency-power scheme in assumptions, fit and report. |
| 05-1 · minor | Each cooling yard labels its area-proportional allocated load, explicitly estimated; browser sums labels against actual receiving MW. |
| 06-1 · major; 06-2 · minor | FAR rejection cannot leak 3D geometry or campus affordances; malformed optional bilingual warnings/report fields are rejected, preserving valid neighboring saves. |
| 07 · no findings | Preserve default-off public services, local candidate privacy, CSP, no external writes and no automatic consultation sending. |
| 08-1 · major; 08-2 · minor | Large accepted drawings retain every metric, blockers, unknowns, assumptions, linked/date-stamped sources and disclaimer in two actual bilingual A4 pages at ≥9pt. Compact summaries/A29 codes replace repeated prose, not evidence. Defaults resets invalid drafts even when committed values already equal defaults. |
| 09-1 · major; 09-2 · minor | Tile-index failures resolve to explicit unavailable map/evidence states, not uncaught protocol rejections. Shared exponential retry cooldown1–30s and explicit retry recover without reload; request-count/error/recovery checks. |
| 10-1, 10-2 · minor | AI presets expose before/after rack potential alongside honest plant-capped IT; unchanged delivered MW never masquerades as added plant. Darker unchecked switches meet ≥3:1 contrast against surface and thumb, checked in the browser. |

### Verification and remaining boundaries

- **Final implementation passes:** `npm run lint`, `npm test` (**113 unit tests**), `npm run build`, and `npm run test:e2e` (**108 browser checks**, 54 at each required viewport, approximately 12.5 minutes). Both projects confirm the real **93/68** sample results in evidence, saved comparisons and bilingual reports.
- Independent PDFKit inspection confirms the large **2669.99ha** parcel produces **two actual A4 pages in EN and JA**. Inspected both English page renders: every category/unknown, grading/land warning, zoning rejection/coverage, all numeric assumptions, N+1 caveat, source dates and final disclaimer are present and readable. No clipped evidence or disclaimer, or font-size reduction below9pt, was used.
- README reflects the current scoring, thresholds, drawing/camera behavior, source detail limits, concept-search limits, retry, saved language and demo scores.
- Unknown utility supply/timing, current municipal zoning, fiber diversity, public-road rights/access and detailed civil/vendor/emergency design remain explicitly unresolved. Large sites beyond the 24-tile sampling bound remain hazard-unknown, not safe. Vite's existing nonblocking large-chunk advisory remains.
- Independently inspected **all 24 fresh PDFs** (default, long-plan, three regional rejection samples and large drawings; both languages/viewports): **exactly two A4 pages each**, extracted minimum font **9pt**. Fresh Civil/Access screenshots at both viewports and two large-report page renders remain in `docs/screens/round4-*.png`; all 24 PDFs are archived in the session's `files/round4-evidence` outside Git. Only this task's generated historical binary changes were restored.
- Intermediate report overflow was corrected by concise evidence-preserving layout, not clipping or weakening A6. Two obsolete browser assumptions were updated: the report map is now 32mm high, and a smaller viewport may need two zoom clicks to reach camera zoom17. The final check operates to the actual limit and asserts both exact zoom17 and disabled zoom-in; no source threshold was lowered.
- **Remaining Round 4 implementation:** none. **Shutdown/scope:** confirmed owned ports **5191/5192 closed** and the other owner's **4173 still listening**, untouched. Unrelated review logs were preserved. No commits, pushes, `gh`, deployment, new external-data acquisition, fabricated demo evidence or consultation sending.
