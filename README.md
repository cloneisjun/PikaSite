<h1 align="center">PikaSite</h1>

<p align="center"><strong>English</strong> &middot; <a href="README.ja.md">日本語</a></p>

<p align="center">
  <a href="https://cloneisjun.github.io/PikaSite/">
    <img src="docs/images/try-pikasite-button.png" alt="Try PikaSite" width="184" height="52" />
  </a>
</p>

<p align="center">
  <img src="docs/images/pikasite-banner.webp" alt="Pikachu overlooks an illustrated data center campus in rural Japan, with the candidate parcel outlined in amber." width="100%" />
</p>

<h2 align="center">Pick a site. See if it can fit a <mark>data center</mark>.</h2>

<p align="center">
  <strong>Map-based data center site screening for Japan.</strong>
</p>

<p align="center">
  Select or draw a parcel. Check flood risk, terrain, zoning and nearby power infrastructure.<br />
  Explore a 3D campus concept, estimate IT capacity and compare sites.<br />
  Take a two-page feasibility report into your next conversation with the utility or municipality.
</p>

<p align="center">
  <a href="#run">Get started</a> &middot;
  <a href="#use">Features</a> &middot;
  <a href="#90-second-demo">90-second demo</a>
</p>

**Live demo:** https://cloneisjun.github.io/PikaSite/

For field-side land sourcing and application staff at small and mid-size data-center developers, including container / modular operators.

**Practitioner demo (JA / EN):** evaluate **Inzai upland** → **Inquiries / 照会** → open an office-specific **Packet** (copy or print to one A4 page) → review source-labelled contacts and quoted general rules → record the reply → reload and reopen the candidate. The excerpts are prompts for consultation, not applicability or approval decisions.

After confirmation, PikaSite can open the user's phone or mail app; it does not dial, send email or attach files itself. Email is unavailable where no official address was quoted, including the bundled Inzai research. With the [local voice service](voice/README.md) running, **Call** instead offers an AI agent demo: share the office join link with a consenting teammate who plays the office. No real office is called. 印西以外は「汎用チェックリスト — 自治体の規則は未収録」。未確認の法規・数量・連絡先は補完しません。

PikaSite learns from each inquiry by saving the reply with a **matches**, **differs**, or **new information** tag and distinguishing recorded answers from public-data predictions in the report. The workspace answer log keeps the candidate-specific evidence; it does not rewrite rules or apply replies to another site. Agent demo replies, summaries and transcripts persist with the candidate and are marked for review, not treated as actual office determinations.

Facility type, module count and target MW remain available under **Test-fit**. Published grid-connection capacity is not a reservation or approval; available supply and charges require a utility reply.

Facility defaults are explicit screening assumptions: campus minimum **0.5ha**, small building **0.1ha** with a **5MW** ceiling, container **0.05ha**. Generic modules are editable examples, **not vendor specifications**. Packing retains conservative full-plant, roads, irregular-parcel and known-feature exclusions; a small minimum does not guarantee equipment fits. Module perimeter service lanes assume half the internal road width or the specified clearance, whichever is larger; fire-vehicle movement is unverified. Battery / fuel are separate reserved yards with editable building and boundary distances, labelled assumptions pending fire consultation.

Facility type, generic dimensions, IT capacity and separation distances are editable design assumptions, not vendor specifications or permit guarantees; confirm quantities and boundary / building distances in fire consultation. The gap between published spare capacity and the actual reply, plus receiving capacity, energization timing and contribution charges, are recorded in the workspace and carried into the comparison and report. Official source quotations stay in Japanese; explanations, drafts and controls are available in JA / EN.

Official Inzai research is normalized by `node scripts/prepare-inzai.mjs` into `public/data/municipal/inzai.json`. Only allowlisted general rules are exposed, with original sources and independent verification notes. Downloaded PDFs are **not** bundled. The main report keeps its screening pages and provides an optional inquiry/source appendix.

For GitHub Pages: `npm run build:pages` uses `/PikaSite/`; all runtime bundled-data URLs honor Vite's `BASE_URL`. Standard `npm run build` remains root-hosted.

## Run

### Conversation preview (feature-minchan)

The default route starts with Pika's composer. The existing parcel workspace is at `/?workspace=map`.

```sh
npm ci
npm run build
PORT=5173 npm start
```

Open `http://127.0.0.1:5173/?iteration=impeccable`. **Connect AI** accepts an OpenAI API key in a password form. The key stays in the loopback-only server's memory and is not saved in browser storage or source. API use is billed to that account. Alternatively set `OPENAI_API_KEY` in the server environment or a gitignored `.env.local`; see `.env.example`. Never use a `VITE_` prefix for a secret.

Country → location → budget → IT power → operating date is guided by real OpenAI Responses. Once location is known, a map appears beside the conversation. Three public-research tasks investigate power, planning and site risk. Research retains cited sources and unknowns; it is not an authority's confirmation. A missing key or failed request never produces a substitute AI answer. Conversation state is retained in this tab's session storage; **New conversation** clears it after confirmation. Saving parcel candidates uses the existing workspace storage separately.

The server exposes no email-sending or phone-dialing endpoint. The existing local voice service and its explicit demo consent remain separate. Do not expose this local development server as a public multi-user service.

Conversation API shape follows [structured Responses](https://developers.openai.com/api/docs/guides/structured-outputs) and [web search](https://developers.openai.com/api/docs/guides/tools-web-search). Live AI verification requires an actual API key; browser/server tests use labeled transport fixtures. The global overview uses [Natural Earth v5.1.2 country boundaries](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_admin_0_countries.geojson) (public-domain data); detailed map coverage remains the bundled Japanese regions.

Run the current acceptance suite with `npm run factory:check -- factory/requests/003-conversation-polish.md`. This includes server tests plus composer, map-first and inquiry journeys. Earlier round-specific suites retain historical layouts and are not the factory gate.

### Map-only development

Node.js 22.12+ (tested with Node 26).

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Start with **one request**, such as “a 5 MW data center in Hokkaido”. Yu’s animated agent graph runs the bundled evaluation and returns a candidate, evidence and inquiry drafts. **Open on map** continues with the same parcel and requirements. **Map tool** opens the full Japan workspace; select a sample from **Sites** to compare flood evidence.

For the combined local app (including Hyeongjun’s interpretation API and Minchan’s optional cited web research), run `npm run build && npm start`, then open `http://127.0.0.1:5173/?iteration=impeccable`. The server can use `OPENAI_API_KEY` from the server environment or the existing `~/.config/pikasite/openai.env`. Never use a `VITE_*` secret. Without a key, the default bundled screening still works. The primary composer uses the interpretation API for region, sample and screening requests when connected; other API commands remain available through the API contract and manual map tools. **Web research** opens the separate conversation and public-source research workspace.

```sh
npm run build
npm run preview
```

Both modes serve bundled real datasets. **External public services are on by default.** The **Map layers** drawer toggle can disable them, and its info icon lists the recipients; the choice persists. Five regions' sample surroundings work offline: Ishikari/Hokkaido, Inzai–Shiroi/Chiba, Tama–Sagamihara, Osaka Ibaraki–Keihanna and Kitakyushu/Hibikinada. The Japan opening map and observed navigation tiles are bundled, but this is **not nationwide offline evaluation**. Elsewhere in Japan, address search/drawing uses live GSI elevation/hazards and Overpass power/existing features. Loading, timeout, fallback and retry are visible; provider failure means **unavailable/unknown**, not absence. Zoning outside bundled coverage remains unknown with its reason. Search requires an explicit action; evaluation also resolves municipality with GSI reverse locality when external services are enabled. Failure leaves locality unverified, and offline samples retain their stated sample locality.

## Use

- Region markers and grouped sidebar headings fly in over 2.5 seconds; the **Japan** button in the map toolbar always returns to the national view. Selecting a sample directly also flies in and evaluates. Reduced-motion navigation is immediate.
- **Pick block** proposes an enclosing polygon from real OSM roads, railways and waterways; adjust its vertices before evaluation. This is a road-bounded block, **not a cadastral lot**. If no enclosure is found, the network is too complex, or the block exceeds the stated **30 ha** limit, the UI explains why and offers drawing. Draw a polygon or explicitly place a user rectangle as alternatives. Neutral clicks never replace the parcel.
- Edit polygon vertices by dragging or by coordinates; vertices can be removed. Invalid/self-intersecting boundaries are rejected with field-specific coordinate errors. Escape cancels drawing even while its controls have focus; existing equipment labels never intercept drawing clicks.
- Open each evidence row for its value, source, retrieval date, confidence and calculation.
- Change **Assumptions** for instant recalculation. The **1kW rack-limited baseline → 10kW** demonstration is distinct from normal 10/30/60kW presets; rack potential and plant-capped IT are separate. Extra floors/density or removing a hall need not change plant-limited MW. Restore defaults clears invalid drafts. Zoning is area-weighted: the reshaped upland parcel's **100% unknown** area is neutral, not a Pass.
- Evaluation frames the campus at **58° pitch / −18° bearing**. Rotate buttons step 45°, tilt and reset have keyboard-accessible controls, and auto-rotate slowly completes 360° (disabled with reduced motion). Left-drag pans; right-drag or Ctrl+drag rotates/tilts; two-finger scrolling orbits/pitches and pinch zooms; the camera-controls info icon lists these gestures. Rotate, tilt, reset and auto-rotate are icon buttons with tooltips. **Overview / Site view** shows the candidate connection or returns to the aerial campus. Native source **z4–7** Japan tiles and observed region-flight coverage are bundled. Light/Standard remain north-up 2D context; cartographic parent tiles are never enlarged to disguise missing detail. Attribution switches JA/EN.
- **Test-fit → Edit layout**: drag module labels with **5 m grid snapping**, or use keyboard nudges; swap modules, add/remove halls, rotate the grid 15°, and choose generated **A/B/C** arrangements. Parcel/setback containment, existing-feature exclusions, no overlaps and connected internal-road access are enforced by the pure engine. An invalid drop snaps back with a visible reason. Shared formulas immediately update MW/MVA, equipment counts, coverage/FAR and score; the 3D scene, saved candidate and report retain the edited layout and **Edited by user** label. Reset restores the generated layout.
- Discipline buttons replace the scene, not just its opacity: **Power** shows real candidate assets, route/feeders and individual N+1 equipment; **Cooling** shows repeated units and per-hall heat loads; **Building** shows levels, floor areas/racks and coverage/FAR; **Civil** shows real DEM samples, flood volume, setback, exclusions and unallocated corners; **Access** emphasises roads, entrance, real nearest road/DC and assumed fire-access bands. Each has its own camera, legend and sourced/assumed figure card. **All** restores the campus. Equipment visuals are conceptual, utility capacity is unknown, and cut/fill is not computed.
- **Existing features** reports actual mapped crossing lengths/classes and building count/footprint, with OSM completeness caveats. Assumed class-specific corridors and building footprints are excluded from packing, including split buildable polygons. Road closure/relocation requires administrator confirmation; buildings require acquisition/demolition checks. Unavailable data says **unknown — check aerial photo / on site**, never “none.” The evaluation, score, report and comparison carry this evidence.
- A **7.5s evidence-publication budget** leaves time for calculation/rendering within the 10s evaluation deadline. Slow power, zoning or optional roads produce explicitly pending/unknown fields and merge automatically when they arrive. A road failure never erases loaded power/DC evidence.
- **Save candidate** adds or updates a local shortlist. Custom parcels have sequential, area-qualified default names, centroid coordinates, and an editable name before saving. Editing a boundary creates a new identity and invalidates the old locality. **Compare sites** includes location and read-only saved assumptions. Valid entries survive a corrupt neighbor; the original payload is quarantined under `sitecheck:shortlist:v1:recovery`. **Data & provenance → Candidate data in this browser** offers confirmed deletion of the shortlist and every recovery copy, which also contain precise site data.
- **Report** opens two A4 pages with a separately framed, keyed snapshot and every metric, including unknowns. Maximum-length CJK / unbroken candidate names wrap on screen and paper; large parcels retain ≥9pt text. A minimal report-only map and asynchronous PNG encoding avoid duplicating hidden hazard/power layers; unchanged snapshots are cached, with parcel/evaluation/assumption/basemap/language invalidation. Sources retain retrieval dates; comparison uses the separate **Evaluation date** label. Long expansion plans are summarized on paper and retained in full in the **Utility draft**. The draft carries the verdict/blockers; blocked sites visibly label capacity as **hypothetical**, also in report/comparison. Copy success/error and manual-copy instructions remain in the sticky toolbar. Reverse-location lookup is optional; runtime validation rejects malformed search/locality payloads through specific recovery states, never false verification or workspace failure. Text is never sent.
- The interface keeps only the essentials visible. Secondary explanations (thresholds, caveats, data-source notes, camera gestures) sit behind ⓘ info icons and open on hover or keyboard focus; they stay in the accessibility tree for screen readers.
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

Playwright starts and stops its own production preview on port **5191**, never the existing 4173 preview. Build before running it. To test another deployment, set `PLAYWRIGHT_BASE_URL=https://your-host.example npm run test:e2e`. Both required viewports exercise existing acceptance journeys and Round 6 Japan opening/flights, five offline regions, orbit, edited layouts, distinct disciplines, real road crossings/block picking, all nine irregular parcels, and mocked live Overpass success/failure/retry. Synthetic transport/failure fixtures are regression inputs, **not live demo evidence**. Round 6 PNGs are under 1 MB in `docs/screens/round6-*`; legacy test outputs go to ignored `test-results/`. Historical Round 5 evidence is retained, not regenerated.

Build-enforced gzip JavaScript budgets: **250,000 bytes entry shell**, **300,000 MapLibre vendor**, **16,000 map implementation**, **550,000 total**. MapLibre / map implementation load separately from the shell; optional dialogs remain lazy. Vite's uncompressed 500kB advisory is retained, not increased to hide size.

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

## 90-second demo

| Time | Action / message |
| --- | --- |
| 0–10s | Enter **5 MW in Hokkaido**; show Yu’s animated graph and the bundled candidate. Open it on the map. |
| 10–25s | Rotate the 3D campus; switch **Power → Civil** to show real power candidates, unknown utility capacity, terrain and existing-feature evidence. Zoning is **100% unknown**, neutral **5/10**. |
| 25–45s | Open Assumptions, choose **1kW rack-limited baseline**; in Test-fit enable **Edit layout**, switch B/C, move a hall and remove it: MW drops. Save the edited candidate, then restore default assumptions. Plant-limited layouts need not respond identically. |
| 45–60s | Select riverside: **Challenging / 68**, with **99.7% ≥3m mapped flooding**, maximum **3–<5m**. Show Civil flood volume and save. |
| 60–75s | **Japan → Ishikari**, evaluate/save, and compare three locations, existing-feature evidence and saved assumptions. |
| 75–90s | Reopen upland; open the two-page **Report / Utility draft**. Show source dates, explicit unknowns and edited-layout provenance; copy the draft, never send it. |

Production preview serves CSP/referrer headers and negotiates recursively generated gzip GeoJSON/metadata. `index.html` also carries applicable meta policies. Static deployments must configure compression and response-only protections such as `frame-ancestors` themselves. Bundled screening needs no backend. Optional AI interpretation, conversation, online research and voice require their local services and credentials.

This is first-pass screening, not an engineering design, municipal determination or utility response. Delivery evidence, assumptions and acceptance status are in [`docs/STATUS.md`](docs/STATUS.md).
