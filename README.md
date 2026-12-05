<h1 align="center">PikaSite<br>&#8203;<sub>Pick a site. See if it fits a <mark>data center</mark>.</sub>&#8203;</h1>

<p align="center"><strong>English</strong> &middot; <a href="README.ja.md">日本語</a></p>

<p align="center">
  <a href="https://cloneisjun.github.io/PikaSite/">
    <img src="docs/images/try-pikasite-button.png" alt="Try PikaSite" width="184" height="52" />
  </a>
</p>

<p align="center">
  <img src="docs/images/pikasite-banner.webp" alt="Pikachu overlooks an illustrated data center campus in rural Japan, with the candidate parcel outlined in amber." width="100%" />
</p>

<h2 align="center">Screen <mark>data center</mark> sites in Japan before you commit to the land.</h2>

Can the grid serve the site, and when? Which permits will you need? Is there enough water? The answers sit with the power utility, local authorities, and the water provider. Developers often have to call or email each office to find out.

Pick a parcel on the map. PikaSite checks flood risk, zoning, and nearby power infrastructure, then shows who to contact and drafts the questions to ask. That helps you spot early deal-breakers and focus your calls on the answers you still need.

[Live demo](https://cloneisjun.github.io/PikaSite/) · [Get started](#run) · [Features](#use)

### What it does

- **Delegate site inquiries.** We're building PikaSite so an agent can call or email the power utility, local authorities, and water provider on your behalf. It will ask about grid capacity, connection timing and costs, permits, and water supply, then bring the answers back to your site report.
- **Screen parcels.** Pick a block or draw a boundary. Check flood risk, terrain, zoning, and nearby power infrastructure.
- **Test-fit in 3D.** Edit a campus, small-building, or container layout and estimate IT capacity.
- **Export a summary.** Print a two-page feasibility report with an optional inquiry appendix.

![PikaSite evaluates the Inzai upland sample, shows the 3D campus, and opens the Power view.](docs/screens/pikasite-site-screening.gif)

### Software Factory

![PikaSite saves AI call answers to the candidate after the call ends, updates the parcel pin and answer card on the map, and verifies the flow with regression tests.](diagrams/pikasite-software-factory.png)

![PikaSite’s Inzai map shows the parcel pin turn green and the card display Saved after test call answers are stored.](docs/screens/software-factory-map-update.gif)

[Read the Software Factory details](docs/SOFTWARE_FACTORY.md)

### Quick demo (JA / EN)

**New home screen:** open [PikaSite](https://cloneisjun.github.io/PikaSite/) without a hash or query string. The composer is the default entry. The map walkthrough below intentionally skips it.

1. Open the [live map](https://cloneisjun.github.io/PikaSite/#map), then **Sites → Inzai upland**.
2. In **Inquiries & calls**, open a one-page **Packet** with the office’s contact details and source excerpts.
3. Log a sample reply, reload, and reopen the candidate. Open **Report** to see the reply alongside public-data estimates.

### Screening limits

- The editable starting assumptions are 0.5 ha for a campus, 0.1 ha and up to 5 MW for a small building, and 0.05 ha for a container site. Check equipment dimensions, battery and fuel setbacks, and permit requirements with suppliers and local authorities.
- Inzai includes sourced rules quoted in Japanese. Other municipalities get a generic checklist. Replies stay with the candidate and appear as recorded answers in the report.
- PikaSite opens your phone or mail app after confirmation. With the [local voice service](voice/README.md), **Call** runs a role-play with a teammate playing the office.

## Run

Use **Node.js 22.12+**.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite and enter a request such as “5 MW in Hokkaido”. The animated agents screen bundled data and prepare inquiry drafts. **Open on the map** carries the parcel and requirements into the map workspace. No `iteration` parameter is needed. `/?workspace=research` opens the separate web-research workspace. You can also open `/?workspace=map` or `/#map` directly and choose samples from **Sites**.

### Local AI and web research

Run `npm run build && npm start` for the combined local app at `http://127.0.0.1:5173/`. Hyeongjun's interpretation API reads region and capacity when an OpenAI key is configured; bundled screening still works without a key.

Set `OPENAI_API_KEY` in the server environment, a gitignored `.env.local`, or the existing `~/.config/pikasite/openai.env`. Never prefix a secret with `VITE_`. **Web research** under the screening result opens the separate conversation and cited research workspace at `/?workspace=research`; its **Connect AI** form stores a key only in server memory. Missing credentials or provider failures never produce substitute AI answers. This server does not send emails or dial phones; the [voice demo](voice/README.md) is separate.

### Build and preview

```sh
npm run build
npm run preview
```

Use `npm run build:pages` for GitHub Pages. It sets Vite's base path to `/PikaSite/`. The standard build serves from the root path.

### Data and offline coverage

- Bundled samples work offline in five areas: Ishikari, Inzai–Shiroi, Tama–Sagamihara, Osaka Ibaraki–Keihanna, and Kitakyushu.
- Live public services are on by default and can be turned off in **Map layers**. GSI provides address, terrain, and hazard data. Overpass supplies mapped power and existing features. Missing coverage or a failed request is marked **unknown** or **unavailable**.
- Run `node scripts/prepare-inzai.mjs` to regenerate `public/data/municipal/inzai.json` with selected general rules and their sources. The original PDFs are kept outside the app.

## Use

### Pick or draw a parcel

Select a region or sample. Use **Pick block** to trace a block bounded by mapped roads, railways, or waterways, up to 30 ha. Confirm legal boundaries separately. You can also draw a polygon or place a rectangle and edit its vertices on the map or by coordinates.

### Review evidence and adjust assumptions

Expand an evidence row to see the value, source, retrieval date, and confidence. Check mapped road crossings and buildings before planning a layout. Use **Assumptions** to recalculate the fit. Rack capacity and the IT load the supporting equipment can serve are shown separately.

### Explore and edit the 3D layout

Drag to pan. Right-drag or Ctrl-drag to rotate and tilt. Use **Power**, **Cooling**, **Building**, **Civil**, or **Access** to inspect one part of the design.

Open **Test-fit** → **Edit layout** to try layouts A/B/C, move modules, or add and remove halls. Invalid placements snap back with a reason. Valid edits update the capacity estimate and carry into saved candidates and reports.

### Save, compare, and report

Use **Save candidate** to keep a site in this browser and **Compare sites** to review your shortlist. Open **Report** for a printable summary or **Utility draft** for a copyable inquiry. Switch between Japanese and English using **JA / EN**.

## Checks

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run factory:check -- factory/requests/004-team-integration.md
```

The [software factory](factory/README.md) records request/checkout hashes, runs unit and local server tests, builds the app and checks the agent, research, map, inquiry, Round 6 and Round 7 workflows at two desktop sizes. Playwright owns preview port **5191**, leaving the review app on **5173**. Synthetic AI, voice and public-service responses are test fixtures, **not live-provider evidence**. Historical suites for permanent sidebars remain outside this gate. Review the logs and screenshots before merging.

Build-enforced gzip JavaScript budgets: **250,000 bytes entry shell**, **300,000 MapLibre vendor**, **16,000 map implementation**, **700,000 total**. MapLibre / map implementation load separately from the shell; optional dialogs remain lazy. Vite's uncompressed 500kB advisory is retained, not increased to hide size.

## Real data and refresh

Bundled datasets are in `public/data/`; manifests retain original URLs, exact queries, bounding boxes, retrieval timestamps and coverage/status.

```sh
npm run fetch:power
npm run fetch:tiles
npm run fetch:zoning
```

- `fetch-power.mjs`: real OSM substations, lines, DC tags and regional roads, plus detailed sample-surroundings **all highway classes, buildings, railways and waterways**. Sends a User-Agent; retries transient failures with backoff and rejects incomplete results. Alternate Overpass endpoint supported. Detailed feature manifests preserve their actual queries and coverage.
- `fetch-tiles.mjs`: downloads **unmodified** GSI/hazard PNGs and aerial JPGs, deriving exact coverage from irregular polygon bounds. `--japan` refreshes native low-zoom national coverage; `--observed` acquires the actual navigation requests recorded in `public/data/navigation-tile-coverage.json`. Run `node scripts/prepare-data.mjs` afterwards. Acquisition/runtime share official layer IDs, URLs, extensions and sample zooms. Actual HTTP 404 coverage is separate from transport failures; successful/404 entries are reused.
- `fetch-zoning.mjs`: downloads official MLIT A29 archives, extracts their original **2019** GeoJSON, and spatially filters to demo-site neighborhoods. Requires the system `unzip` command. No invented zoning; uncovered locations are unknown. This historical dataset is not current legal confirmation.
- `samples.json`: nine different irregular, aerial/OSM-informed illustrative blocks (including concave/elongated shapes), **not cadastral boundaries, vacancy, listings or ownership claims**. Each includes its boundary/current-use basis. Eight avoid mapped interior crossings/buildings; **Shiroi is explicitly the road-crossing caution example**. `scripts/reshape-samples.mjs` records the reproducible geometry choices, not official cadastral data.
- `prepare-data.mjs` runs after acquisition and before builds: retain only used source properties/geometry types, round coordinates to six decimals, and partition roads into nearby 0.1° cells loaded per evaluated site. Regional power files are now approximately 0.17–0.79 MB uncompressed instead of 1.6–12.8 MB. Source IDs, exact original queries, vintage and acquisition dates remain in the data/manifests; this processing is not a new source retrieval. A compact tile index replaces the verbose provenance ledger at runtime. Successful bundled GeoJSON responses are validated before use; invalid data produces an explicit unavailable/retry state.

Attribution: [GSI](https://maps.gsi.go.jp/development/ichiran.html), [Hazard Map Portal](https://disaportal.gsi.go.jp/hazardmapportal/hazardmap/copyright/opendata.html), [MLIT National Land Numerical Information A29](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A29-v2_1.html), [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

### Adding a demo region

1. Add its stable region ID, bbox and **utilityArea** policy (`kanto`, `kansai`, `chubu`, `hokkaido`, `kyushu`) to `scripts/regions.mjs` and its marker metadata; add irregular illustrative polygons with real boundary/current-use notes to `public/data/samples.json`. Utility-area metadata, not sample IDs, selects voltage bands. New utility areas require a documented policy and regression coverage.
2. Add the relevant official A29 archive/prefecture to `scripts/fetch-zoning.mjs`. Retain the source vintage and mark genuinely uncovered zoning unknown; never copy another region's zoning.
3. Run all three acquisition commands. Check `power-manifest.json` links the region ID to the correct GeoJSON/bbox, zoning includes the sample neighborhood or an explicit unknown, and every required tile has a real source/status/date. Tile coverage derives from sample geometry, not an ID allowlist.
4. Build and run the full browser suite: the regional smoke check iterates **every sample**. Inspect evidence and site/overview imagery, confirm missing power is distinguished from a failed bundled download, and keep source attribution intact.

## Evaluation boundaries

The pure engine is in `src/engine/`; editable defaults and visible weights are in `src/config.ts`. UI dictionaries are in `src/i18n.ts`; generated evidence includes both language variants.

- Flood, storm surge and tsunami: published RGB colors → depth **intervals**, never midpoint depths. Polygon-masked z16 pixel centers; large parcels are uniformly subsampled. Partial ranges cover evidenced pixels; overlap fractions retain all site pixels as denominator. Open-ended ≥20m stays open-ended. A confirmed majority at ≥3m is a knockout for all three layers. **Any of these three layers overlapping ≥2% is at most Conditional** until critical-plant protection/platform or avoidance is demonstrated, including severe flooding below the majority threshold. **Any of the six hazard layers unassessed or ≥2% unknown also blocks Promising**, independently of average completeness. Thresholds are stated screening assumptions in `SCREENING` (`src/config.ts`) and the UI, not statutory approval criteria. Common depth classes and overlapping provider-specific shallow colors are grouped separately in the legend.
- Official HTTP 404 or a transparent pixel in an obtained tile: outside the published assumed area, counted as estimated pass evidence, **not** measured safety. Fixed caveat: published national dataset only; small rivers / inland flooding may be unmapped — confirm with the municipal hazard map. Unrequested tiles, download failures/timeouts, missing bundled files and unknown colors remain unknown. Coverage reports classified + outside versus unknown. Sampling is bounded to 24 tiles per layer. Hazard **display overlays** use verified manifest tiles only, skip unindexed tiles and cap overzoom at source z16 to avoid requesting officially absent rasters. Parcel evaluation can still query unbundled evidence when external services are enabled; an unrequested display area is not evidence of safety.
- Terrain: GSI signed 24-bit / 0.01m `dem_png` elevations, interior grid, finite-difference estimated slopes. Not a survey. Retrieval failure means terrain **unknown**, never 0 MW or a physical knockout. The fit remains computed with a prominent **flat, serviced platform assumption**, and the verdict cannot be Promising without sufficient terrain evidence. Official decoded no-data is separately identified as water-or-unmapped evidence, not a verified coastline or proof of sea. **Slope >5° or relief >5m** lowers the terrain score and blocks Promising pending grading/platform/access design; **>15° or >15m** is a decisive terrain concern. Relief acts independently of slope. No cut/fill quantities are invented; inverse required area is plan-area-only.
- Power: Japan's statutory AC special-high-voltage threshold is **over 7kV**, not 66kV. Receiving bands use peak **kW including PUE** and are **indicative preferences, never exclusive eligibility filters**. The nearest station/line across all voltage classes remains a consultation candidate, including unknown voltage, with an outside-guide caveat and review credit where applicable. Every tagged bus is retained; a matching bus is preferred within the selected asset, otherwise the guide and actual candidate voltage remain distinct. Regional bands are disclosed assumptions, not utility supply conditions. Missing OSM equipment cannot prove absence. Capacity, connectability and energization timing remain **unknown**.
- Scoring: pass=1, caution=0.6, fail=0, unknown=0.5; category mean × visible weight. **Grid capacity/timing are unknown and unscored**: 35 power points compare geographic distance, indicative-band alignment and mapped counts, never available utility capacity. Only physically decisive failed metrics cap hazards/power/site at 20%; review/unknown metrics do not flatten ranking. Raster scoring/completeness use actual known fractions. Zoning blends **known area × classified score + unknown area × 0.5**. Unsupported classifications get no pass credit; boundary/point contacts and clips ≤1m² are excluded. **Residential screening knockout requires >50% of known zoning AND ≥80% known parcel coverage** (`SCREENING`, visible UI policy). Other positive residential overlaps remain **Conditional / Caution**: confirm the majority-zone rule (Building Standards Act Article 91), current zoning and DC use classification with the municipality. This is a screening assumption, not established legal prohibition. Incomplete zoning remains unverified. Critical hazard/evidence/terrain gates override averages; packer failure is algorithmic uncertainty.
- Test-fit: oriented building setbacks and contained/disjoint modules. **Every occupied module touches one connected internal road network**; inaccessible modules are dropped. A separately colored **provisional gate/access spur** is clipped to the parcel edge, outside the building setback but never outside the parcel or across equipment. If unavailable, ingress is explicitly unreserved. Public-road link/rights, gradients and fire access remain unverified; **turning/loading area is not allocated** and requires separate reservation. Twelve-slot and compact five-module searches disclose their limits; no-fit returns no campus geometry. Historic coverage/FAR constrain halls; shrunken halls retain driveways. Assumptions retain **≥400m² halls** and **80m²/hall/floor** cores. Delivered IT=min(rack potential, plant accommodation); unused floors remain visible. Yards assume 100m²/generator, 180m²/transformer, 12m²/receiving-MW switchgear, 45m²/receiving-MW cooling. Whole 2:1 unit envelopes and electrical N+1/switchgear reserves must fit each yard; fractional spaces cannot be pooled. **Thermal accommodation does not verify cooling redundancy or unit-out heat rejection**; this is explicit in Cooling, assumptions, fit, report and draft. Electrical N+1 is only steady-load component arithmetic; fuel/UPS/transients/fire approvals remain unresolved. Construction/future-opening DC records get no existing-cluster credit.
- Target area: bracketed forward test-fits of the same scaled parcel shape, preserving fixed setbacks, roads, plant allowances and current regulatory assumptions. The reported required parcel passes its own forward capacity test; different land needs fresh legal/engineering confirmation.
- Existing-feature corridor widths are **screening assumptions**, not surveyed rights of way: motorway 30 m, trunk 24 m, primary 20 m, secondary 16 m, tertiary 12 m, residential/unclassified 10 m, service 6 m, track 4 m, paths 3 m, railway 12 m, waterway 10 m (link/fallback classes are disclosed by the engine). Clipped corridors/building footprints reduce and can split buildable land. The packer follows the dominant parcel edge and separately searches split components; it is **not a global optimiser**. Less available area can occasionally select a more efficient arrangement, so MW is not guaranteed monotonic across unrelated regeneration. Shape efficiency is allocated module/road area divided by buildable area; leftover corners are shown, not claimed buildable.
- Grid availability, usable/diverse fiber, geotechnics, route rights, construction permits, current zoning and land ownership require further investigation.

Production preview serves CSP/referrer headers and negotiates recursively generated gzip GeoJSON/metadata. `index.html` also carries applicable meta policies. Static deployments must configure compression and response-only protections such as `frame-ancestors` themselves. Bundled screening needs no backend. Optional AI interpretation, conversation, online research and voice require their local services and credentials.

This is first-pass screening, not an engineering design, municipal determination or utility response. Delivery evidence, assumptions and acceptance status are in [`docs/STATUS.md`](docs/STATUS.md).
