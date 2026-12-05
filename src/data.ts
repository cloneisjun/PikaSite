import { bbox, booleanPointInPolygon, centroid } from '@turf/turf'
import type { Feature, Polygon, Position } from 'geojson'
import sampleData from '../public/data/samples.json'
import type { Assets, Evidence, HazardKey, PixelSample, PowerData, RasterStats, Region, Sample, TerrainPoint, TileManifest, TileRecord, ZoningData } from './types'
import { text } from './types'
import { localProjection } from './engine/geometry'
import { decodeDem, summarizeRaster, summarizeTerrain } from './engine/raster'
import { validateGeoJSON } from './validation'
import { SCREENING } from './config'

export const SAMPLES: Sample[] = sampleData
export const TILE_LAYERS = {
  pale: { id: 'pale', base: 'https://cyberjapandata.gsi.go.jp/xyz', extension: 'png' },
  std: { id: 'std', base: 'https://cyberjapandata.gsi.go.jp/xyz', extension: 'png' },
  seamlessphoto: { id: 'seamlessphoto', base: 'https://cyberjapandata.gsi.go.jp/xyz', extension: 'jpg' },
  flood: { id: '01_flood_l2_shinsuishin_data', base: 'https://disaportaldata.gsi.go.jp/raster', extension: 'png' },
  surge: { id: '03_hightide_l2_shinsuishin_data', base: 'https://disaportaldata.gsi.go.jp/raster', extension: 'png' },
  tsunami: { id: '04_tsunami_newlegend_data', base: 'https://disaportaldata.gsi.go.jp/raster', extension: 'png' },
  debris: { id: '05_dosekiryukeikaikuiki', base: 'https://disaportaldata.gsi.go.jp/raster', extension: 'png' },
  steep: { id: '05_kyukeishakeikaikuiki', base: 'https://disaportaldata.gsi.go.jp/raster', extension: 'png' },
  landslip: { id: '05_jisuberikeikaikuiki', base: 'https://disaportaldata.gsi.go.jp/raster', extension: 'png' },
  dem: { id: 'dem_png', base: 'https://cyberjapandata.gsi.go.jp/xyz', extension: 'png' },
} as const
export type TileLayer = keyof typeof TILE_LAYERS
export const BASEMAP_MAX_ZOOM = { pale: 18, std: 18, seamlessphoto: 18 } as const
const hazardKeys: HazardKey[] = ['flood', 'surge', 'tsunami', 'debris', 'steep', 'landslip']

async function json<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.any([...(signal ? [signal] : []), AbortSignal.timeout(url.startsWith('/data/') ? 20000 : 6000)]) })
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`)
  return response.json() as Promise<T>
}

let manifestPromise: Promise<TileManifest> | undefined
let manifestFailures = 0
let manifestRetryAt = 0
export function retryTileManifest() {
  if (manifestFailures) { manifestPromise = undefined; manifestRetryAt = 0 }
}
export function tileManifest() {
  if (manifestFailures && Date.now() >= manifestRetryAt) { manifestPromise = undefined; manifestRetryAt = Infinity }
  return manifestPromise ??= json<{ retrievedAt: string; catalog: string; tiles: Record<string, [number, string, string | null]> }>('/data/tile-index.json')
    .then(index => ({
      ...index,
      tiles: Object.fromEntries(Object.entries(index.tiles).map(([key, [status, retrievedAt, error]]) => {
        const [layer, z, x, y] = key.split('/')
        return [key, { status, retrievedAt, url: tileUrl(layer as TileLayer, Number(z), Number(x), Number(y)),
          ...(status === 200 ? { path: `tiles/${key}.${TILE_LAYERS[layer as TileLayer].extension}` } : {}), ...(error ? { error } : {}) }]
      })),
    })).then(manifest => {
      manifestFailures = 0; manifestRetryAt = 0
      return manifest
    }).catch(error => {
      manifestRetryAt = Date.now() + Math.min(30000, 1000 * 2 ** Math.min(manifestFailures++, 5))
      throw error
    })
}
const tileBuffers = new Map<string, Promise<{ record: TileRecord; buffer?: ArrayBuffer }>>()
let externalServices = false
export function setExternalServices(enabled: boolean) { externalServices = enabled }

export function waitFor<T>(request: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(signal.reason)
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    request.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort))
  })
}

function tileUrl(layer: TileLayer, z: number, x: number, y: number) {
  const config = TILE_LAYERS[layer]
  return `${config.base}/${config.id}/${z}/${x}/${y}.${config.extension}`
}

export async function fetchTile(layer: TileLayer, z: number, x: number, y: number, signal?: AbortSignal, displayOnly = false) {
  const key = `${layer}/${z}/${x}/${y}`
  const url = tileUrl(layer, z, x, y)
  if (displayOnly && hazardKeys.includes(layer as HazardKey)) {
    try {
      const manifest = await tileManifest()
      // Only verified display tiles are requested. Unindexed areas are not evidence of safety.
      if (!manifest.tiles[key]) return { record: { url, status: -3, retrievedAt: manifest.retrievedAt, error: 'Outside verified overlay coverage; evaluate the parcel to query evidence.' } }
    } catch (error) {
      return { record: { url, status: 0, retrievedAt: new Date().toISOString(), error: String(error) } }
    }
  }
  let request = tileBuffers.get(key)
  if (!request) {
    const transportSignal = AbortSignal.timeout(6000)
    request = (async () => {
    try {
      const manifest = await waitFor(tileManifest(), transportSignal)
      const bundled = manifest.tiles[key]
      if (bundled?.status === 404) return { record: bundled }
      if (!bundled?.path && !externalServices) return { record: { url, status: -2, retrievedAt: new Date().toISOString(), error: 'External services disabled; no bundled tile.' } }
      const response = await fetch(bundled?.path ? `/data/${bundled.path}` : url, { signal: transportSignal })
      const record = bundled ?? { url, status: response.status, retrievedAt: new Date().toISOString() }
      if (response.status === 404 && !bundled?.path) return { record: { ...record, status: 404 } }
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`)
      return { record: { ...record, status: 200 }, buffer: await response.arrayBuffer() }
    } catch (error) {
      return { record: { url, status: 0, retrievedAt: new Date().toISOString(), error: error instanceof Error ? error.message : String(error) } }
    }
    })()
    tileBuffers.set(key, request)
    request.then(value => { if (!value.buffer && value.record.status !== 404) tileBuffers.delete(key) })
  }
  try { return await (signal ? waitFor(request, signal) : request) }
  catch (error) { return { record: { url, status: -1, retrievedAt: new Date().toISOString(), error: error instanceof Error ? error.message : String(error) } } }
}

type DecodedTile = { record: TileRecord; pixels?: Uint8ClampedArray }
export async function fetchDisplayTile(layer: TileLayer, z: number, x: number, y: number, signal: AbortSignal) {
  if (!['pale', 'std', 'seamlessphoto'].includes(layer)) return fetchTile(layer, z, x, y, signal, true)
  try {
  const manifest = await waitFor(tileManifest(), signal)
  for (const candidate of layer === 'seamlessphoto' ? [layer, 'pale'] as const : [layer]) {
    for (let sourceZ = z; sourceZ >= Math.max(4, z - 1); sourceZ--) {
      const factor = 2 ** (z - sourceZ), sourceX = Math.floor(x / factor), sourceY = Math.floor(y / factor)
      const record = manifest.tiles[`${candidate}/${sourceZ}/${sourceX}/${sourceY}`]
      if (!record?.path || record.status !== 200) continue
      const result = await fetchTile(candidate as TileLayer, sourceZ, sourceX, sourceY, signal, true)
      if (!result.buffer || factor === 1) return result
      const bitmap = await createImageBitmap(new Blob([result.buffer]))
      try {
        const canvas = new OffscreenCanvas(256, 256)
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Canvas 2D context unavailable')
        context.drawImage(bitmap, x % factor * 256 / factor, y % factor * 256 / factor, 256 / factor, 256 / factor, 0, 0, 256, 256)
        return { record: result.record, buffer: await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer() }
      } finally { bitmap.close() }
    }
  }
  // Never magnify a distant cartographic ancestor into parcel-scale labels.
  return fetchTile(layer === 'seamlessphoto' ? 'pale' : layer, z, x, y, signal, true)
  } catch (error) {
    return { record: { url: tileUrl(layer, z, x, y), status: signal.aborted ? -1 : 0, retrievedAt: new Date().toISOString(), error: error instanceof Error ? error.message : String(error) } }
  }
}
const decoded = new Map<string, Promise<DecodedTile>>()
export async function pixelTile(layer: TileLayer, z: number, x: number, y: number, signal: AbortSignal): Promise<DecodedTile> {
  const key = `${layer}/${z}/${x}/${y}`
  let request = decoded.get(key)
  if (!request) {
    request = (async () => {
      const { record, buffer } = await fetchTile(layer, z, x, y)
      if (!buffer) return { record }
      try {
        const bitmap = await createImageBitmap(new Blob([buffer]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
        const canvas = new OffscreenCanvas(256, 256)
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) throw new Error('Canvas 2D context unavailable')
        context.drawImage(bitmap, 0, 0)
        bitmap.close()
        return { record, pixels: context.getImageData(0, 0, 256, 256).data }
      } catch (error) {
        decoded.delete(key)
        tileBuffers.delete(key)
        return { record: { ...record, status: 0, error: error instanceof Error ? error.message : String(error) } }
      }
    })()
    decoded.set(key, request)
    request.then(value => { if (!value.pixels && value.record.status !== 404) decoded.delete(key) })
  }
  try { return await waitFor(request, signal) }
  catch { return { record: { url: tileUrl(layer, z, x, y), status: -1, retrievedAt: new Date().toISOString(), error: 'Consumer deadline or cancellation' } } }
}

export function worldPixel(position: Position, z: number): [number, number] {
  const [lon, lat] = position
  const size = 256 * 2 ** z
  return [(lon + 180) / 360 * size, (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * size]
}
function pixelLocation(x: number, y: number, z: number): Position {
  const size = 256 * 2 ** z
  return [x / size * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / size))) * 180 / Math.PI]
}

function rasterCells(site: Feature<Polygon>) {
  const [w, s, e, n] = bbox(site)
  const [minX, minY] = worldPixel([w, n], 16).map(Math.floor)
  const [maxX, maxY] = worldPixel([e, s], 16).map(Math.floor)
  const tileCount = (Math.floor(maxX / 256) - Math.floor(minX / 256) + 1) * (Math.floor(maxY / 256) - Math.floor(minY / 256) + 1)
  if (tileCount > 24) return []
  const step = Math.max(1, Math.ceil(Math.sqrt((maxX - minX + 1) * (maxY - minY + 1) / 60000)))
  const cells: { x: number; y: number; key: string; offset: number }[] = []
  for (let y = minY; y <= maxY; y += step) for (let x = minX; x <= maxX; x += step) {
    if (booleanPointInPolygon(pixelLocation(x + .5, y + .5, 16), site)) {
      cells.push({ x: Math.floor(x / 256), y: Math.floor(y / 256), key: `${Math.floor(x / 256)}/${Math.floor(y / 256)}`, offset: ((y % 256) * 256 + x % 256) * 4 })
    }
  }
  return cells
}

async function sampleHazard(layer: HazardKey, cells: ReturnType<typeof rasterCells>, signal: AbortSignal): Promise<RasterStats> {
  const tiles = new Map<string, DecodedTile>()
  const unique = [...new Map(cells.map(cell => [cell.key, cell])).values()]
  await Promise.all(unique.map(async cell => { tiles.set(cell.key, await pixelTile(layer, 16, cell.x, cell.y, signal)) }))
  const pixels: PixelSample[] = cells.map(cell => {
    const tile = tiles.get(cell.key)
    return tile?.pixels ? { status: 'ok', rgba: tile.pixels.subarray(cell.offset, cell.offset + 4) } : { status: tile?.record.status === 404 ? 'outside' : 'error' }
  })
  const stats = summarizeRaster(pixels, ['flood', 'surge', 'tsunami'].includes(layer))
  return {
    ...stats, urls: [...tiles.values()].map(tile => tile.record.url),
    retrievedAt: [...tiles.values()].map(tile => tile.record.retrievedAt).sort()[0] ?? new Date().toISOString(),
    reason: cells.length === 0 ? text('敷地が広すぎるか画素より小さいため未評価（上限24タイル）。', 'Site exceeds the 24-tile sampling limit or is smaller than a pixel.') : undefined,
  }
}

async function sampleTerrain(site: Feature<Polygon>, signal: AbortSignal) {
  const origin = centroid(site).geometry.coordinates
  const projection = localProjection(origin)
  const [w, s, e, n] = bbox(site)
  const [xmin, ymin] = projection.toXY([w, s])
  const [xmax, ymax] = projection.toXY([e, n])
  const spacing = Math.max((xmax - xmin) / 10, (ymax - ymin) / 10, 5)
  const points: (TerrainPoint & { location: Position })[] = []
  for (let y = 0; y <= 10; y++) for (let x = 0; x <= 10; x++) {
    const location = projection.toLonLat([xmin + x * spacing, ymin + y * spacing])
    if (booleanPointInPolygon(location, site)) points.push({ x, y, elevation: null, location })
  }
  const records = new Map<string, TileRecord>()
  let noData = 0
  await Promise.all(points.map(async p => {
    const [wx, wy] = worldPixel(p.location, 14)
    const tile = await pixelTile('dem', 14, Math.floor(wx / 256), Math.floor(wy / 256), signal)
    records.set(tile.record.url, tile.record)
    const offset = (Math.floor(wy % 256) * 256 + Math.floor(wx % 256)) * 4
    p.elevation = tile.pixels ? decodeDem(tile.pixels.subarray(offset, offset + 4)) : null
    if (tile.pixels && p.elevation === null) noData++
  }))
  return { ...summarizeTerrain(points, spacing), noData, urls: [...records.keys()], retrievedAt: [...records.values()].map(r => r.retrievedAt).sort()[0] ?? new Date().toISOString() }
}

const powerCache = new Map<string, Promise<Assets>>()
let regionsPromise: Promise<{ regions: Region[] }> | undefined
export async function loadPower(site: Feature<Polygon>, signal?: AbortSignal, allowLive = false, onPrimary?: (value: PowerData) => void): Promise<PowerData> {
  const [lon, lat] = centroid(site).geometry.coordinates
  let bundledRegion: Region | undefined
  try {
    regionsPromise ??= json<{ regions: Region[] }>('/data/power-manifest.json').catch(error => { regionsPromise = undefined; throw error })
    const manifest = await (signal ? waitFor(regionsPromise, signal) : regionsPromise)
    const region = manifest.regions.find(r => lon >= r.bbox[0] && lat >= r.bbox[1] && lon <= r.bbox[2] && lat <= r.bbox[3])
    bundledRegion = region
    if (region) {
      let request = powerCache.get(region.id)
      if (!request) {
        request = json<unknown>(`/data/${region.file}`).then(value => validateGeoJSON(value, 'power')).catch(error => { powerCache.delete(region.id); throw error })
        powerCache.set(region.id, request)
      }
      const roadFiles = region.roadFiles?.filter(({ bbox: [w, s, e, n] }) =>
        lon + .05 / Math.cos(lat * Math.PI / 180) >= w && lon - .05 / Math.cos(lat * Math.PI / 180) <= e && lat + .05 >= s && lat - .05 <= n) ?? []
      const roads = roadFiles.map(({ file }) => {
        let cached = powerCache.get(file)
        if (!cached) {
          cached = json<unknown>(`/data/${file}`).then(value => validateGeoJSON(value, 'power')).catch(error => { powerCache.delete(file); throw error })
          powerCache.set(file, cached)
        }
        return cached
      })
      const settledRoads = Promise.allSettled(roads)
      const primary = await (signal ? waitFor(request, signal) : request)
      if (roads.length) onPrimary?.({ assets: primary, region, state: 'bundled', retrievedAt: region.retrievedAt, roadsUnknown: true, roadsPending: true, roadReason: text('道路データ取得待ち（電力・既存DCデータは保持）。到着後に自動更新します。', 'Road shards pending (power / existing DC data retained). Updates automatically on arrival.') })
      const roadResults = await (signal ? waitFor(settledRoads, signal) : settledRoads)
      const collections = [primary, ...roadResults.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])]
      const failures = roadResults.flatMap(result => result.status === 'rejected' ? [String(result.reason)] : [])
      const features = [...new Map(collections.flatMap(collection => collection.features).map(feature => [feature.id ?? feature.properties.id ?? feature, feature])).values()]
      return { assets: { type: 'FeatureCollection', features }, region, state: 'bundled', retrievedAt: region.retrievedAt,
        roadsUnknown: failures.length > 0,
        ...(failures.length ? { roadReason: text(`道路データの一部を取得できません（電力データは保持）。道路距離は不明。再評価して再試行：${failures.join('; ')}`, `Some road shards failed (power data retained). Road distance unknown; evaluate again to retry: ${failures.join('; ')}`) } : {}),
      }
    }
    if (!allowLive || !externalServices) return {
      assets: { type: 'FeatureCollection', features: [] }, state: 'unavailable', retrievedAt: new Date().toISOString(),
      reason: text('未収録地域。外部データ利用を有効にして「公開OSMを取得」を選ぶと照会できます。未照会の設備は不明です。', 'Outside bundled power coverage. Enable external services and choose “Fetch public OSM” to query; unqueried assets remain unknown.'),
    }
    const b = `${lat - .12},${lon - .16},${lat + .12},${lon + .16}`
    const query = `[out:json][timeout:5];(node["power"="substation"](${b});way["power"="substation"](${b});way["power"="line"](${b});nwr["telecom"="data_center"](${b}););out geom;`
    type Element = { type: string; id: number; lon?: number; lat?: number; tags?: Record<string, string>; geometry?: { lon: number; lat: number }[] }
    const response = await json<{ elements: Element[]; remark?: string }>(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`, signal)
    if (response.remark) throw new Error(response.remark)
    const features: Assets['features'] = response.elements.flatMap(element => {
      const properties = { ...element.tags, id: `${element.type}/${element.id}` }
      if (element.type === 'node' && element.lon !== undefined && element.lat !== undefined) return [{ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [element.lon, element.lat] } }] as Assets['features']
      if (element.geometry && element.geometry.length >= 2) {
        const coordinates = element.geometry.map(p => [p.lon, p.lat])
        const closed = coordinates.length >= 4 && coordinates[0][0] === coordinates.at(-1)![0] && coordinates[0][1] === coordinates.at(-1)![1]
        return [{ type: 'Feature', properties, geometry: closed && element.tags?.power === 'substation' ? { type: 'Polygon', coordinates: [coordinates] } : { type: 'LineString', coordinates } }] as Assets['features']
      }
      return []
    })
    return { assets: { type: 'FeatureCollection', features }, state: 'live', retrievedAt: new Date().toISOString(), reason: text('未収録地域。実行時OSM取得（ノード・ウェイのみ、未網羅）。', 'Outside bundled coverage. Live OSM nodes/ways only; incomplete.') }
  } catch (error) {
    return {
      assets: { type: 'FeatureCollection', features: [] }, state: 'unavailable', retrievedAt: new Date().toISOString(),
      reason: bundledRegion
        ? text(`収録済み電力データを読み込めません。再評価して再試行：${error instanceof Error ? error.message : String(error)}`, `Bundled power data could not be loaded. Evaluate again to retry: ${error instanceof Error ? error.message : String(error)}`)
        : text(`電力データ取得失敗：${error instanceof Error ? error.message : String(error)}`, `Power data request failed: ${error instanceof Error ? error.message : String(error)}`),
    }
  }
}

let zoningPromise: Promise<ZoningData> | undefined
async function loadZoning(): Promise<ZoningData> {
  return zoningPromise ??= Promise.all([
    json<unknown>('/data/zoning.geojson').then(value => validateGeoJSON(value, 'zoning')),
    json<{ retrievedAt: string; vintage: string; source: string }>('/data/zoning-manifest.json'),
  ]).then(([features, metadata]) => ({ features, ...metadata })).catch(error => {
    zoningPromise = undefined
    return { features: { type: 'FeatureCollection', features: [] }, retrievedAt: new Date().toISOString(), vintage: 'unknown', source: 'MLIT A29', reason: text(`用途地域データ取得失敗：${error.message}`, `Zoning data request failed: ${error.message}`) }
  })
}

export async function collectEvidence(site: Feature<Polygon>, onProgress: (stage: string) => void, signal: AbortSignal, allowLive = false, onLate?: (evidence: Evidence) => void): Promise<Evidence> {
  const cells = rasterCells(site)
  const rasterSignal = AbortSignal.any([signal, AbortSignal.timeout(6500)])
  const now = new Date().toISOString()
  let current: Evidence = {
    power: { assets: { type: 'FeatureCollection', features: [] }, state: 'unavailable', retrievedAt: now, reason: text('電力データ取得待ち。未取得は不明です。', 'Power data pending; missing evidence is unknown.') },
    hazards: Object.fromEntries(hazardKeys.map(key => [key, { ...summarizeRaster([{ status: 'error' }]), retrievedAt: now }])) as Evidence['hazards'],
    terrain: { ...summarizeTerrain([], 10), retrievedAt: now },
    zoning: { features: { type: 'FeatureCollection', features: [] }, retrievedAt: now, vintage: 'unknown', source: 'MLIT A29', reason: text('用途地域取得待ち。', 'Zoning data pending.') },
    sampledAt: now, pending: ['power', 'hazards', 'site', 'regulation'],
  }
  let published = false
  const merge = (stage: string, patch: Partial<Evidence>) => {
    if (signal.aborted) return
    const pending = current.pending?.filter(key => key !== stage && !(stage === 'power' && key === 'roads')) ?? []
    if (patch.power?.roadsPending) pending.push('roads')
    current = { ...current, ...patch, sampledAt: new Date().toISOString(), pending }
    onProgress(stage)
    if (published) onLate?.(current)
  }
  const done = Promise.all([
    loadPower(site, signal, allowLive, power => merge('power', { power })).then(power => merge('power', { power })),
    Promise.all(hazardKeys.map(async key => [key, await sampleHazard(key, cells, rasterSignal)] as const)).then(entries => merge('hazards', { hazards: Object.fromEntries(entries) as Evidence['hazards'] })),
    sampleTerrain(site, rasterSignal).then(terrain => merge('site', { terrain })),
    waitFor(loadZoning(), signal).then(zoning => merge('regulation', { zoning })),
  ])
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await waitFor(Promise.race([done, new Promise<void>(resolve => { timer = setTimeout(resolve, SCREENING.evaluationBudgetMs) })]), signal)
    published = true
    return current
  } finally { clearTimeout(timer) }
}

export async function searchAddress(query: string, signal: AbortSignal) {
  type Address = { geometry: { coordinates: Position }; properties: { title: string; addressCode: string } }
  return json<Address[]>(`https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(query)}`, signal)
}

export async function reverseAddress(position: Position, signal: AbortSignal): Promise<string> {
  const data = await json<{ results?: { muniCd: string; lv01Nm: string } }>(`https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${position[1]}&lon=${position[0]}`, signal)
  if (!data.results) throw new Error('GSI reverse geocoder returned no address')
  return `${data.results.lv01Nm} (${data.results.muniCd})`
}
