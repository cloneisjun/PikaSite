# Data sources and refresh

**English** · [日本語](DATA.ja.md)

Bundled datasets are in `public/data/`; manifests retain original URLs, exact queries, bounding boxes, retrieval timestamps and coverage/status.

```sh
npm run fetch:power
npm run fetch:tiles
npm run fetch:zoning
```

- `fetch-power.mjs`: real OSM substations, lines, DC tags and regional roads, plus detailed sample-surroundings **all highway classes, buildings, railways and waterways**. Sends a User-Agent; retries transient failures with backoff and rejects incomplete results. Alternate Overpass endpoint supported. Detailed feature manifests preserve their actual queries and coverage.
- `fetch-tiles.mjs`: downloads **unmodified** GSI/hazard PNGs and aerial JPGs, deriving exact coverage from irregular polygon bounds. `--japan` refreshes native low-zoom national coverage; `--observed` acquires the actual navigation requests recorded in `public/data/navigation-tile-coverage.json`. Run `node scripts/prepare-data.mjs` afterwards. Acquisition/runtime share official layer IDs, URLs, extensions and sample zooms. Actual HTTP 404 coverage is separate from transport failures; successful/404 entries are reused.
- `fetch-zoning.mjs`: downloads official MLIT A29 archives, extracts their original **2019** GeoJSON, and spatially filters to demo-site neighborhoods. Requires the system `unzip` command. No invented zoning; uncovered locations are unknown. This historical dataset is not current legal confirmation.
- `samples.json`: nine different irregular, aerial/OSM-informed illustrative land blocks (including concave/elongated shapes), **not cadastral boundaries, vacancy, listings or ownership claims**. Each includes its boundary/current-use basis. Eight avoid mapped interior crossings/buildings; **Shiroi is explicitly the road-crossing caution example**. A tenth, **Hibikinada offshore**, is an illustrative sea-area polygon for the underwater data center concept, not a permitted, surveyed or fishing-rights-cleared area. `scripts/reshape-samples.mjs` records the reproducible geometry choices, not official cadastral data.
- `prepare-data.mjs` runs after acquisition and before builds: retain only used source properties/geometry types, round coordinates to six decimals, and partition roads into nearby 0.1° cells loaded per evaluated site. Regional power files are now approximately 0.17–0.79 MB uncompressed instead of 1.6–12.8 MB. Source IDs, exact original queries, vintage and acquisition dates remain in the data/manifests; this processing is not a new source retrieval. A compact tile index replaces the verbose provenance ledger at runtime. Successful bundled GeoJSON responses are validated before use; invalid data produces an explicit unavailable/retry state.

Attribution: [GSI](https://maps.gsi.go.jp/development/ichiran.html), [Hazard Map Portal](https://disaportal.gsi.go.jp/hazardmapportal/hazardmap/copyright/opendata.html), [MLIT National Land Numerical Information A29](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A29-v2_1.html), [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

## Adding a demo region

1. Add its stable region ID, bbox and **utilityArea** policy (`kanto`, `kansai`, `chubu`, `hokkaido`, `kyushu`) to `scripts/regions.mjs` and its marker metadata; add irregular illustrative polygons with real boundary/current-use notes to `public/data/samples.json`. Utility-area metadata, not sample IDs, selects voltage bands. New utility areas require a documented policy and regression coverage.
2. Add the relevant official A29 archive/prefecture to `scripts/fetch-zoning.mjs`. Retain the source vintage and mark genuinely uncovered zoning unknown; never copy another region's zoning.
3. Run all three acquisition commands. Check `power-manifest.json` links the region ID to the correct GeoJSON/bbox, zoning includes the sample neighborhood or an explicit unknown, and every required tile has a real source/status/date. Tile coverage derives from sample geometry, not an ID allowlist.
4. Build and run the full browser suite: the regional smoke check iterates **every sample**. Inspect evidence and site/overview imagery, confirm missing power is distinguished from a failed bundled download, and keep source attribution intact.
