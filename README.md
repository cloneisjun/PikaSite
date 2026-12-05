# PikaSite

![A golden pika overlooks an illustrated data center campus in rural Japan, with the candidate parcel outlined in amber.](docs/images/pikasite-banner.webp)

An evidence-led, bilingual data-center site-screening prototype for Japan. A static Vite + React + TypeScript + MapLibre application: no API keys, backend, account or paid services.

## Run

Node.js 22.12+ (tested with Node 26).

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Choose **印西市 高台付近のサンプル区画** or **Evaluate Inzai sample** to run a screening. Compare with the riverside sample to see the actual mapped flood exclusion.

```sh
npm run build
npm run preview
```

Both modes serve bundled real datasets. **External public services are off by default.** Enable the sidebar checkbox before sending viewed tile areas, searched addresses or explicitly requested coordinates to the listed GSI/hazard/Overpass providers. The choice persists; search, reverse lookup and live OSM also require explicit actions. Samples work in bundled-only mode. Unbundled evidence remains unknown; this is not a nationwide offline map.

## Use

- Choose a sample for automatic evaluation, draw a polygon, or explicitly place a rectangle. Neutral clicks never replace the parcel; click a 3D module to inspect it. Finish drawing, then **Evaluate this site**.
- Edit polygon vertices by dragging or by coordinates; vertices can be removed. Invalid/self-intersecting boundaries are rejected with field-specific coordinate errors. Escape cancels drawing even while its controls have focus; existing equipment labels never intercept drawing clicks.
- Open each evidence row for its value, source, retrieval date, confidence and calculation.
- Change **Assumptions** for instant recalculation. Rack/building controls come first; a compact density strip shows before/after **rack-side potential and plant-capped IT**, including AI presets. The expandable demonstration offers a **1kW rack-limited baseline** → **10kW higher density**. Increasing density cannot invent plant capacity. Restore defaults also clears invalid input drafts. Zoning is area-weighted: the upland parcel's 94.53% unknown area is neutral, not a Pass.
- Evaluation reveals five completed checks, then frames the campus at **58° pitch / −18° bearing**, around half the map width. Drawing immediately cancels the transition, flattens the camera and hides previous results/equipment until the new parcel is evaluated. **Overview / Site view** shows the full named candidate connection or returns to the campus on aerial imagery. Geometry dims by discipline, but interactive labels retain contrast. No-fit results hide all campus geometry, the discipline dock and building-role key. Light/Standard sources stop at **z18** (MapLibre camera zoom17 for 256px tiles), with a maximum-detail notice and aerial action; distant coarse ancestors are never stretched into parcel-scale labels. Legend and discipline notes share a non-overlapping stack.
- A **7.5s evidence-publication budget** leaves time for calculation/rendering within the 10s evaluation deadline. Slow power, zoning or optional roads produce explicitly pending/unknown fields and merge automatically when they arrive. A road failure never erases loaded power/DC evidence.
- **Save candidate** adds or updates a local shortlist. Custom parcels have sequential, area-qualified default names, centroid coordinates, and an editable name before saving. Editing a boundary creates a new identity and invalidates the old locality. **Compare sites** includes location and read-only saved assumptions. Valid entries survive a corrupt neighbor; the original payload is quarantined under `sitecheck:shortlist:v1:recovery`. **Data & provenance → Candidate data in this browser** offers confirmed deletion of the shortlist and every recovery copy, which also contain precise site data.
- **Report** opens a two-page A4 report with a separately framed, keyed snapshot and every metric, including unknowns. Large parcels retain readable ≥9pt text; concise blocker summaries and official A29 classification codes replace repeated long zoning names, not evidence. Source titles link to the original catalogs and retain retrieval dates. Long expansion plans are summarized on paper and retained in full in the **Utility draft** appendix. The draft is also available directly from the grid warning, with supply-date and expansion-plan inputs that update the text in place. It creates copyable text and never sends it; location verification is a separate, optional lookup. Copy confirmation applies only to the exact current text.
- JA / EN switches the interface, evidence explanations, report and draft, and persists the chosen language. Japanese is the first-visit default.
- Tile-index failures leave evidence explicitly unknown, show a retry action and use shared exponential retry backoff (1–30s), without uncaught map-protocol exceptions. The header distinguishes bundled-only data from enabled external services.

## Checks

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts and stops its own production preview on port **5191**, never the existing 4173 preview. Build before running it. To test a different deployment without starting a server, set `PLAYWRIGHT_BASE_URL=https://your-host.example npm run test:e2e`. It exercises both required sizes, real raster evidence, drawing/editing and camera interruption, legend/discipline layout, source zoom limits, regional/per-yard capacity, rejected-campus hiding, DEM transport/no-data distinction, partial and malformed zoning, boundary contacts, hazard gates, road failure isolation, delayed evidence recovery, tile-index outage/retry, density controls, privacy, saved-language recovery and two-page bilingual PDFs including large drawn parcels. Synthetic failure/severity inputs are regression fixtures, not demo evidence. Playwright writes Round 4 screenshots/PDFs to `docs/screens/round4-*`; retained screenshots and print renders are `round4-*.png`. The HTML test report is ignored.

## Real data and refresh

Bundled datasets are in `public/data/`; manifests retain original URLs, exact queries, bounding boxes, retrieval timestamps and coverage/status.

```sh
npm run fetch:power
npm run fetch:tiles
npm run fetch:zoning
```

- `fetch-power.mjs`: real OSM substations, lines, DC tags and major roads for five moderate 0.5°×0.6° regional boxes. Sends a User-Agent; retries 406/429/502/503/504 and timeouts with exponential backoff; rejects incomplete results. Alternate Overpass endpoint supported.
- `fetch-tiles.mjs`: downloads **unmodified** GSI/hazard PNGs and aerial JPGs, deriving coverage from sample dimensions, plus overview tiles and sharp z17–18 basemap context. Actual HTTP 404 coverage responses are separate from transport failures. Existing successful/404 entries are reused; remove an individual manifest record and its corresponding file to refresh it. The manifest contains the official catalog URL.
- `fetch-zoning.mjs`: downloads official MLIT A29 archives, extracts their original **2019** GeoJSON, and spatially filters to demo-site neighborhoods. Requires the system `unzip` command. No invented zoning; uncovered locations are unknown. This historical dataset is not current legal confirmation.
- `samples.json`: explicitly illustrative rectangles, not cadastral boundaries, real estate listings, availability or ownership claims.
- `prepare-data.mjs` runs after acquisition and before builds: retain only used source properties/geometry types, round coordinates to six decimals, and partition roads into nearby 0.1° cells loaded per evaluated site. Regional power files are now approximately 0.17–0.79 MB uncompressed instead of 1.6–12.8 MB. Source IDs, exact original queries, vintage and acquisition dates remain in the data/manifests; this processing is not a new source retrieval. A compact tile index replaces the verbose provenance ledger at runtime. Successful bundled GeoJSON responses are validated before use; invalid data produces an explicit unavailable/retry state.

Attribution: [GSI](https://maps.gsi.go.jp/development/ichiran.html), [Hazard Map Portal](https://disaportal.gsi.go.jp/hazardmapportal/hazardmap/copyright/opendata.html), [MLIT National Land Numerical Information A29](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A29-v2_1.html), [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

### Adding a demo region

1. Add its stable region ID, bbox and **utilityArea** policy (`kanto`, `kansai`, `chubu`, `hokkaido`, `kyushu`) to `scripts/regions.mjs`; add explicitly illustrative sample rectangles to `public/data/samples.json`, using that region ID. Utility-area metadata, not sample IDs, selects receiving voltage bands. A genuinely new utility area requires an explicit, documented band policy in `src/engine/layout.ts` and regression coverage.
2. Add the relevant official A29 archive/prefecture to `scripts/fetch-zoning.mjs`. Retain the source vintage and mark genuinely uncovered zoning unknown; never copy another region's zoning.
3. Run all three acquisition commands. Check `power-manifest.json` links the region ID to the correct GeoJSON/bbox, zoning includes the sample neighborhood or an explicit unknown, and every required tile has a real source/status/date. Tile coverage derives from sample geometry, not an ID allowlist.
4. Build and run the full browser suite: the regional smoke check iterates **every sample**. Inspect evidence and site/overview imagery, confirm missing power is distinguished from a failed bundled download, and keep source attribution intact.

## Evaluation boundaries

The pure engine is in `src/engine/`; editable defaults and visible weights are in `src/config.ts`. UI dictionaries are in `src/i18n.ts`; generated evidence includes both language variants.

- Flood, storm surge and tsunami: published RGB colors → depth **intervals**, never midpoint depths. Polygon-masked z16 pixel centers; large parcels are uniformly subsampled. Partial ranges cover evidenced pixels; overlap fractions retain all site pixels as denominator. Open-ended ≥20m stays open-ended. A confirmed majority at ≥3m is a knockout for all three layers. **Any of these three layers overlapping ≥2% is at most Conditional** until critical-plant protection/platform or avoidance is demonstrated, including severe flooding below the majority threshold. **Any of the six hazard layers unassessed or ≥2% unknown also blocks Promising**, independently of average completeness. Thresholds are stated screening assumptions in `SCREENING` (`src/config.ts`) and the UI, not statutory approval criteria. Common depth classes and overlapping provider-specific shallow colors are grouped separately in the legend.
- Official HTTP 404 or a transparent pixel in an obtained tile: outside the published assumed area, counted as estimated pass evidence, **not** measured safety. Fixed caveat: published national dataset only; small rivers / inland flooding may be unmapped — confirm with the municipal hazard map. Unrequested tiles, download failures/timeouts, missing bundled files and unknown colors remain unknown. Coverage reports classified + outside versus unknown. Sampling is bounded to 24 tiles per layer. Hazard **display overlays** use verified manifest tiles only, skip unindexed tiles and cap overzoom at source z16 to avoid requesting officially absent rasters. Parcel evaluation can still query unbundled evidence when external services are enabled; an unrequested display area is not evidence of safety.
- Terrain: GSI signed 24-bit / 0.01m `dem_png` elevations, interior grid, finite-difference estimated slopes. Not a survey. Retrieval failure means terrain **unknown**, never 0 MW or a physical knockout. The fit remains computed with a prominent **flat, serviced platform assumption**, and the verdict cannot be Promising without sufficient terrain evidence. Official decoded no-data is separately identified as water-or-unmapped evidence, not a verified coastline or proof of sea. **Slope >5° or relief >5m** lowers the terrain score and blocks Promising pending grading/platform/access design; **>15° or >15m** is a decisive terrain concern. Relief acts independently of slope. No cut/fill quantities are invented; inverse required area is plan-area-only.
- Power: Japan's statutory AC special-high-voltage threshold is **over 7kV**, not 66kV. Indicative receiving bands use peak receiving **kW including PUE**, not IT MW. Every bus in a multi-voltage tag is retained; candidate selection, connection labels and consultation voltage use the matching bus, not the station's maximum. Regional assumptions include Hokkaido 187 kV and Kansai/Chubu 77 kV rather than blindly applying Kanto bands. Missing OSM equipment cannot establish authoritative absence: utility confirmation remains necessary. Capacity and energization timing are **always unknown**.
- Scoring: pass=1, caution=0.6, fail=0, unknown=0.5; category mean × visible weight. **Grid capacity/timing remain explicitly unknown and outside the points**: the full **35-point power score** differentiates geographic distance, receiving-band suitability and mapped asset counts, never available utility capacity. Only **physically decisive failed metrics** cap hazards/power/site at 20% of category weight; review/permanently unknown metrics do not flatten the ranking. Raster scoring and completeness use each layer's actual known fraction. Zoning metrics blend **known area × classified score + unknown area × 0.5**. Unsupported/missing classifications get no pass credit. Boundary/point contacts and clips ≤1m² are excluded; exclusive-residential overlap ≥2% rejects, smaller positive overlaps remain review items. Incomplete zoning is never a whole-parcel Pass, and its confidence remains unknown. Critical-hazard/evidence/terrain gates override weighted averages; packer failure is algorithmic uncertainty, not a physical/legal knockout.
- Test-fit: oriented setbacks, contained/disjoint modules and admin. **Every occupied module must touch one connected internal road network**; inaccessible modules are dropped, including on concave parcels. A twelve-slot grid tries reduced scales; a compact unequal five-module fallback can accommodate small parcels. Failure is a disclosed **concept-search limit**, not proof of physical impossibility, and returns no campus geometry. Public-road frontage, entrance, turning and fire access remain unverified. Historic coverage/FAR constrain drawn halls; shrunken halls retain driveway connections. Explicit design assumptions retain **≥400m² hall envelopes** and reserve **80m² per hall per floor** for fixed cores/support before white-space calculation. Delivered IT is the lesser of rack-side potential and plant accommodation; unused floors remain visible rather than shrinking AI halls into micro-towers. Fixed yards use 100m²/generator, 180m²/transformer, 12m²/receiving-MW switchgear and 45m²/receiving-MW cooling. Whole 2:1 assumed equipment envelopes must fit each yard, with N+1 and switchgear reserve; fractional spaces cannot be pooled. Cooling-yard labels show **allocated**, not repeated whole-campus loads. N+1 is a **steady-load component count only**: fuel autonomy/storage/delivery/safety space, UPS, alternator MVA/start-up/load steps and Japanese Fire Service Act hazardous-material approvals remain unresolved. These are **not vendor-verified designs**. Construction/future-opening DC records get no existing-cluster credit.
- Target area: bracketed forward test-fits of the same scaled parcel shape, preserving fixed setbacks, roads, plant allowances and current regulatory assumptions. The reported required parcel passes its own forward capacity test; different land needs fresh legal/engineering confirmation.
- Grid availability, usable/diverse fiber, geotechnics, route rights, construction permits, current zoning and land ownership require further investigation.

## 90-second demo

| Time | Action / message |
| --- | --- |
| 0–10s | Switch to EN; select **Inzai · upland sample**. Real evidence produces **Promising** (currently 93/100). |
| 10–25s | Open Zoning: **94.53% unknown**, neutral-weighted **5.3/10**; grid capacity/timing remain unknown. No promise of permits or supply. |
| 25–40s | Inspect the 58° campus, click a hall, then Power. Labels remain readable; yards are conceptual, not utility capacity. |
| 40–55s | Open Assumptions: click **1. Rack-limited baseline · 1kW**, then **2. Higher density · 10kW**. Headline MW visibly changes; explain the actual plant cap. Close and save. |
| 55–65s | Select the riverside sample: **Challenging** (currently 68 reference points), because the mapped majority is in the **3–5m flood class**. Save. |
| 65–80s | Select/save Ishikari, then compare three candidates, locations and saved assumptions. |
| 80–90s | Reopen upland; open Report / Utility draft. Show two A4 pages and inline date/phasing inputs; copy the draft, never send it. |

Production preview serves CSP/referrer headers and negotiates recursively generated gzip GeoJSON/metadata. `index.html` also carries applicable meta policies. Static deployments must configure compression and response-only protections such as `frame-ancestors` themselves. The app needs no backend.

This is first-pass screening, not an engineering design, municipal determination or utility response. Delivery evidence, assumptions and acceptance status are in [`docs/STATUS.md`](docs/STATUS.md).
