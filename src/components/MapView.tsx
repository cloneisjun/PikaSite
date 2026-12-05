import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import type { GeoJSONSource, Map as GLMap } from 'maplibre-gl'
import { area, bbox, buffer, centroid, difference, featureCollection, pointOnFeature, polygon } from '@turf/turf'
import type { FeatureCollection, Polygon, Position } from 'geojson'
import type { Assumptions, Discipline, Evaluation, Lang, LayoutProperties, PowerData, RasterStats, Site } from '../types'
import { BASEMAP_MAX_ZOOM, fetchDisplayTile, retryTileManifest, SAMPLES, type TileLayer } from '../data'
import { isExistingDc, parseVoltage } from '../engine/evaluate'
import { equipmentEnvelopes } from '../engine/layout'
import { DISCIPLINES, ROLE_LABELS, tr } from '../i18n'
import { Icon } from './ui'

export type DrawMode = 'none' | 'polygon' | 'rectangle' | 'edit'
export type Layers = { flood: boolean; surge: boolean; tsunami: boolean; landslide: boolean; lines: boolean; substations: boolean; dc: boolean }
export type MapHandle = { capture: () => Promise<string | null>; center: () => Position; focus: (site?: Site) => void; flyTo: (location: Position) => void; retryTiles: () => void }
type Props = {
  site: Site | null; vertices: Position[]; mode: DrawMode; power: PowerData | null; evaluation: Evaluation | null
  lang: Lang; basemap: 'pale' | 'std' | 'seamlessphoto'; layers: Layers; assumptions: Assumptions; flood?: RasterStats; external: boolean
  discipline: Discipline; setDiscipline: (value: Discipline) => void; onAerial: () => void
  onClick: (point: Position) => void; onMoveVertex: (index: number, position: Position) => void
  onCancel: () => void; onError: (message: 'tileError' | 'mapError') => void
}
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
let installed = false
let blank: Promise<ArrayBuffer> | undefined
function installProtocol(onError: () => void) {
  if (installed) return
  installed = true
  maplibregl.addProtocol('sitecheck', async (request, controller) => {
    const [layer, z, x, y] = request.url.replace('sitecheck://', '').split('/')
    try {
      const result = await fetchDisplayTile(layer as TileLayer, Number(z), Number(x), Number(y), controller.signal)
      if (result.buffer) return { data: result.buffer.slice(0) }
      if (![404, -1, -2, -3].includes(result.record.status)) onError()
    } catch {
      if (!controller.signal.aborted) onError()
    }
    blank ??= (() => {
      const canvas = new OffscreenCanvas(256, 256)
      canvas.getContext('2d')
      return canvas.convertToBlob({ type: 'image/png' }).then(blob => blob.arrayBuffer())
    })()
    return { data: (await blank).slice(0) }
  })
}
function setData(map: GLMap, id: string, data: Parameters<GeoJSONSource['setData']>[0]) {
  map.getSource<GeoJSONSource>(id)?.setData(data)
}
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function frame(map: GLMap, site: Site, tilted: boolean, duration = 850, overview?: Position) {
  map.stop()
  const [w, s, e, n] = bbox(site.polygon)
  const bounds = new maplibregl.LngLatBounds([w, s], [e, n])
  if (overview) bounds.extend([overview[0], overview[1]])
  const container = map.getContainer()
  const width = container.clientWidth
  const notes = container.parentElement?.querySelector('.map-bottom-stack')
  const overviewBottom = Math.max(300, notes ? container.getBoundingClientRect().bottom - notes.getBoundingClientRect().top + 60 : 0)
  if (overview) map.jumpTo({ pitch: 0, bearing: 0, padding: { left: 0, right: 0, top: 0, bottom: 0 } })
  const camera = map.cameraForBounds(bounds, {
    padding: { left: overview ? 100 : width * .23, right: overview ? 100 : width * .23, top: overview ? 195 : 120, bottom: overview ? overviewBottom : 185 },
    bearing: tilted ? -18 : 0, maxZoom: 18.5,
  })
  if (camera) map.flyTo({ ...camera, pitch: tilted ? 58 : 0, padding: { left: 0, right: 0, top: 0, bottom: 0 }, duration: reducedMotion() ? 0 : duration })
}

function campus(result: Evaluation, assumptions: Assumptions): FeatureCollection<Polygon, LayoutProperties> {
  const features: FeatureCollection<Polygon, LayoutProperties>['features'] = []
  for (const f of result.fit.features.features) {
    const p = f.properties
    const yard = ['generator', 'substation', 'cooling'].includes(p.role)
    features.push({ ...f, properties: { ...p, height: yard ? .45 : p.height } })
    if (!yard) continue
    const peers = result.fit.features.features.filter(item => item.properties.role === p.role)
    const index = peers.indexOf(f)
    const total = p.role === 'generator' ? result.fit.generators : p.role === 'substation' ? result.fit.transformers : peers.length * 4
    const count = Math.ceil(Math.max(0, total - index) / peers.length)
    if (p.role === 'generator' || p.role === 'substation') {
      const reserved = p.role === 'substation' ? result.fit.supplyKw / 1000 * assumptions.switchgearM2PerMw * area(f) / peers.reduce((sum, yard) => sum + area(yard), 0) : 0
      equipmentEnvelopes(f, p.role === 'generator' ? assumptions.generatorAreaM2 : assumptions.transformerAreaM2, reserved)
        .slice(0, p.units ?? 0).forEach((envelope, i) => features.push({
          ...envelope, properties: { ...p, id: `${p.id}-unit-${i}`, color: p.role === 'generator' ? '#9a7951' : '#bd873d' },
        }))
      continue
    }
    const columns = Math.max(1, Math.ceil(Math.sqrt(count * 1.3)))
    const rows = Math.max(1, Math.ceil(count / columns))
    const [a, b, , d] = f.geometry.coordinates[0]
    const at = (u: number, v: number) => [a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v]
    for (let i = 0; i < count; i++) {
      const col = i % columns, row = Math.floor(i / columns)
      const x0 = (col + .18) / columns, x1 = (col + .82) / columns
      const y0 = (row + .22) / rows, y1 = (row + .78) / rows
      features.push({ ...polygon([[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]]), properties: {
        ...p, id: `${p.id}-unit-${i}`, height: p.height, color: '#497b9b',
      } })
    }
  }
  return { type: 'FeatureCollection', features }
}

function moduleText(p: LayoutProperties, result: Evaluation, lang: Lang, compact = false) {
  const halls = result.fit.features.features.filter(f => f.properties.role === 'hall')
  const f = result.fit.features.features.find(f => f.properties.id === p.id)
  const peers = result.fit.features.features.filter(f => f.properties.role === p.role)
  const index = peers.findIndex(f => f.properties.id === p.id)
  const figure = p.role === 'hall' && f ? `${result.fit.itMw * area(f) / result.fit.hallFootprintM2} MW`
    : p.role === 'generator' ? `${p.units ?? 0} / ${result.fit.generators} N+1`
    : p.role === 'substation' ? `${p.units ?? 0} / ${result.fit.transformers} N+1 · ${result.fit.voltage}`
    : p.role === 'cooling' && f ? `${(result.fit.supplyKw / 1000 * area(f) / peers.reduce((sum, yard) => sum + area(yard), 0)).toFixed(1)} MW ${tr('allocatedLoad', lang)}`
    : `${f ? area(f).toFixed(0) : '—'} m²`
  const value = p.role === 'hall' ? `${parseFloat(figure).toFixed(1)} MW` : figure
  if (compact) {
    const name = p.role === 'hall' ? lang === 'ja' ? 'ホール' : 'Hall'
      : p.role === 'substation' ? lang === 'ja' ? '受電' : 'Receiving'
      : ROLE_LABELS[p.role][lang]
    return `${name}${peers.length > 1 ? ` ${index + 1}` : ''}`
  }
  return `${ROLE_LABELS[p.role][lang]}${p.role === 'hall' ? ` ${halls.findIndex(f => f.properties.id === p.id) + 1}` : ''} · ${value}`
}

async function reportCapture(source: GLMap, props: Props): Promise<string | null> {
  if (!props.site || !props.evaluation) return null
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-2000px;top:0;width:1200px;height:280px;pointer-events:none'
  document.body.append(host)
  let map: GLMap | undefined
  try {
    const style = source.getStyle()
    style.layers = style.layers.filter(layer => !layer.id.startsWith('connection'))
    map = new maplibregl.Map({ container: host, style, interactive: false, attributionControl: false, canvasContextAttributes: { preserveDrawingBuffer: true } })
    const captureMap = map
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error('Report map load deadline')), 3500)
      captureMap.once('load', () => { clearTimeout(timeout); resolve() })
    })
    const [w, s, e, n] = bbox(props.site.polygon)
    const camera = map.cameraForBounds([[w, s], [e, n]], { padding: { left: 60, right: 60, top: 25, bottom: 35 }, bearing: 0, maxZoom: 18.4 })
    if (!camera) throw new Error('Report camera unavailable')
    map.jumpTo({ ...camera, pitch: 0 })
    setData(map, 'site', props.site.polygon)
    setData(map, 'layout', campus(props.evaluation, props.assumptions))
    map.setPaintProperty('layout', 'fill-extrusion-height', ['get', 'height'])
    map.setPaintProperty('layout-muted', 'fill-extrusion-height', ['get', 'height'])
    map.setFilter('layout', null)
    map.setFilter('layout-muted', ['==', ['get', 'id'], '__none__'])
    await new Promise<void>(resolve => {
      const timeout = window.setTimeout(resolve, 2000)
      captureMap.once('idle', () => { clearTimeout(timeout); resolve() })
    })
    if (!map.isSourceLoaded('site') || !map.isSourceLoaded('layout')) throw new Error('Report geometry not ready')
    const vertices = props.site.polygon.geometry.coordinates[0].map(p => captureMap.project([p[0], p[1]]))
    if (vertices.some(p => p.x < 15 || p.x > 1185 || p.y < 15 || p.y > 265)) throw new Error('Report parcel outside frame')
    map.redraw()
    const output = document.createElement('canvas')
    output.width = 1200; output.height = 320
    const context = output.getContext('2d')
    if (!context) throw new Error('Report canvas unavailable')
    context.drawImage(map.getCanvas(), 0, 0, 1200, 280)
    const codes: Record<LayoutProperties['role'], string> = { hall: 'H', substation: 'R', generator: 'G', cooling: 'C', admin: 'A', road: '—' }
    context.font = 'bold 20px sans-serif'
    for (const feature of props.evaluation.fit.features.features.filter(f => f.properties.role !== 'road')) {
      const position = map.project(centroid(feature).geometry.coordinates as [number, number])
      const peers = props.evaluation.fit.features.features.filter(f => f.properties.role === feature.properties.role)
      const label = `${codes[feature.properties.role]}${peers.length > 1 ? peers.indexOf(feature) + 1 : ''}`
      const width = context.measureText(label).width + 12
      context.fillStyle = '#ffffffed'; context.fillRect(position.x - width / 2, position.y - 12, width, 25)
      context.fillStyle = '#20383f'; context.fillText(label, position.x - width / 2 + 6, position.y + 6)
    }
    context.fillStyle = '#fff'; context.fillRect(0, 280, 1200, 40)
    context.font = '20px sans-serif'
    let legendX = 20
    for (const role of Object.keys(codes) as LayoutProperties['role'][]) {
      const feature = props.evaluation.fit.features.features.find(f => f.properties.role === role)
      if (!feature) continue
      context.fillStyle = feature.properties.color; context.fillRect(legendX, 293, 15, 15)
      const label = `${codes[role]}: ${ROLE_LABELS[role][props.lang]}`
      context.fillStyle = '#20383f'; context.fillText(label, legendX + 22, 308)
      legendX += 44 + context.measureText(label).width
    }
    const center = map.getCenter()
    const metersPerPixel = 156543.03392 * Math.cos(center.lat * Math.PI / 180) / 2 ** (map.getZoom() + 1)
    const length = 50 / metersPerPixel
    context.fillStyle = '#ffffffed'; context.fillRect(1120 - length, 230, length + 40, 45)
    context.fillStyle = '#20383f'; context.fillRect(1135 - length, 240, length, 3)
    context.fillText('50 m', 1135 - length, 265)
    return output.toDataURL('image/png')
  } catch {
    return null
  } finally { map?.remove(); host.remove() }
}

export const MapView = forwardRef<MapHandle, Props>(function MapView(props, ref) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<GLMap | null>(null)
  const latest = useRef(props)
  latest.current = props
  const [ready, setReady] = useState(false)
  const [tilted, setTilted] = useState(false)
  const [overview, setOverview] = useState(false)
  const [inspection, setInspection] = useState<LayoutProperties | null>(null)
  const [mapFailed, setMapFailed] = useState(false)
  const [waterVisible, setWaterVisible] = useState(true)
  const [detailLimit, setDetailLimit] = useState(false)
  useImperativeHandle(ref, () => ({
    capture: () => mapRef.current ? reportCapture(mapRef.current, latest.current) : Promise.resolve(null),
    center() { const center = mapRef.current?.getCenter(); return center ? [center.lng, center.lat] : SAMPLES[0].center },
    focus(site) { if (mapRef.current && (site ?? latest.current.site)) frame(mapRef.current, (site ?? latest.current.site)!, !!latest.current.evaluation) },
    flyTo(location) { mapRef.current?.stop(); mapRef.current?.flyTo({ center: [location[0], location[1]], zoom: 15, pitch: 0, duration: reducedMotion() ? 0 : 800 }) },
    retryTiles() {
      retryTileManifest()
      for (const layer of ['pale', 'std', 'seamlessphoto', 'flood', 'surge', 'tsunami', 'debris', 'steep', 'landslip']) mapRef.current?.getSource<maplibregl.RasterTileSource>(layer)?.setTiles([`sitecheck://${layer}/{z}/{x}/{y}`])
    },
  }), [])
  useEffect(() => {
    if (!container.current) return
    installProtocol(() => latest.current.onError('tileError'))
    let map: GLMap
    try {
      map = new maplibregl.Map({
        container: container.current, center: [SAMPLES[0].center[0], SAMPLES[0].center[1]], zoom: 12.6, maxZoom: 19, minZoom: 4,
        canvasContextAttributes: { preserveDrawingBuffer: true }, attributionControl: false,
        style: { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#e5eceb' } }] },
      })
    } catch { setMapFailed(true); latest.current.onError('mapError'); return }
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'bottom-right')
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left')
    map.addControl(new maplibregl.AttributionControl({ compact: false, customAttribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noreferrer">国土地理院</a> · <a href="https://disaportal.gsi.go.jp/" target="_blank" rel="noreferrer">ハザードマップポータル</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>' }), 'bottom-right')
    map.on('error', () => latest.current.onError('tileError'))
    map.on('load', () => {
      for (const layer of ['pale', 'std', 'seamlessphoto', 'flood', 'surge', 'tsunami', 'debris', 'steep', 'landslip']) {
        const basemap = ['pale', 'std', 'seamlessphoto'].includes(layer)
        map.addSource(layer, { type: 'raster', tiles: [`sitecheck://${layer}/{z}/{x}/{y}`], tileSize: 256, minzoom: basemap ? 4 : 10, maxzoom: basemap ? BASEMAP_MAX_ZOOM[layer as keyof typeof BASEMAP_MAX_ZOOM] : 16 })
        map.addLayer({ id: layer, type: 'raster', source: layer, layout: { visibility: layer === 'pale' ? 'visible' : 'none' }, paint: { 'raster-opacity': basemap ? 1 : .6, 'raster-fade-duration': 0 } })
      }
      for (const id of ['assets', 'asset-points', 'site', 'setback', 'draft', 'connection', 'connection-endpoints', 'layout', 'water', 'water-edge']) map.addSource(id, { type: 'geojson', data: EMPTY })
      map.addLayer({ id: 'substation-area', type: 'fill', source: 'assets', filter: ['all', ['==', ['get', 'power'], 'substation'], ['==', ['geometry-type'], 'Polygon']], paint: { 'fill-color': '#c08e3c', 'fill-opacity': .23 } })
      map.addLayer({ id: 'power-lines', type: 'line', source: 'assets', filter: ['all', ['in', ['get', 'power'], ['literal', ['line', 'minor_line']]], ['==', ['geometry-type'], 'LineString']], paint: { 'line-color': ['case', ['>=', ['get', '_voltage'], 154000], '#9b5b98', ['>=', ['get', '_voltage'], 66000], '#ac7121', ['>', ['get', '_voltage'], 0], '#718a8d', '#9ca5ac'], 'line-width': 2.2, 'line-opacity': .85 } })
      map.addLayer({ id: 'substation-points', type: 'circle', source: 'asset-points', filter: ['==', ['get', 'kind'], 'substation'], paint: { 'circle-radius': 5, 'circle-color': '#a9742f', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } })
      map.addLayer({ id: 'dc-points', type: 'circle', source: 'asset-points', filter: ['in', ['get', 'kind'], ['literal', ['dc', 'dc-uncommissioned']]], paint: { 'circle-radius': 5, 'circle-color': ['case', ['==', ['get', 'kind'], 'dc'], '#346e9c', '#858d96'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } })
      map.addLayer({ id: 'site-fill', type: 'fill', source: 'site', paint: { 'fill-color': '#35877e', 'fill-opacity': .1 } })
      map.addLayer({ id: 'site-outline', type: 'line', source: 'site', paint: { 'line-color': '#12574f', 'line-width': 3 } })
      map.addLayer({ id: 'setback-line', type: 'line', source: 'setback', paint: { 'line-color': '#355e50', 'line-width': 1.5, 'line-dasharray': [3, 2] } })
      map.addLayer({ id: 'draft-line', type: 'line', source: 'draft', paint: { 'line-color': '#186b61', 'line-width': 2.5, 'line-dasharray': [2, 1] } })
      map.addLayer({ id: 'connection-casing', type: 'line', source: 'connection', paint: { 'line-color': '#fffdf5', 'line-width': 6, 'line-opacity': .9 } })
      map.addLayer({ id: 'connection-line', type: 'line', source: 'connection', paint: { 'line-color': '#855015', 'line-width': 3, 'line-dasharray': [3, 2] } })
      map.addLayer({ id: 'connection-endpoints', type: 'circle', source: 'connection-endpoints', paint: { 'circle-radius': 7, 'circle-color': '#855015', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } })
      for (const id of ['layout-muted', 'layout']) map.addLayer({ id, type: 'fill-extrusion', source: 'layout', paint: { 'fill-extrusion-color': id === 'layout' ? ['get', 'color'] : '#c1caca', 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': id === 'layout' ? .98 : .18 } })
      map.addLayer({ id: 'water-volume', type: 'fill-extrusion', source: 'water', paint: { 'fill-extrusion-color': '#087eee', 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-opacity': .55 } })
      map.addLayer({ id: 'water-top-edge', type: 'fill-extrusion', source: 'water-edge', paint: { 'fill-extrusion-color': '#075eb2', 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-base': ['max', 0, ['-', ['get', 'height'], .15]], 'fill-extrusion-opacity': 1 } })
      setReady(true)
    })
    map.on('click', event => {
      if (latest.current.mode !== 'none') { latest.current.onClick([event.lngLat.lng, event.lngLat.lat]); return }
      const hit = map.queryRenderedFeatures(event.point, { layers: ['layout', 'layout-muted'] })[0]
      const module = latest.current.evaluation?.fit.features.features.find(f => f.properties.id === String(hit?.properties?.id).split('-unit-')[0])
      setInspection(module?.properties ?? null)
    })
    map.on('moveend', () => {
      setTilted(map.getPitch() > 1)
      setDetailLimit(map.getZoom() >= 17 - .01)
      const site = latest.current.site
      if (!site || !container.current) return
      container.current.dataset.parcelScreen = JSON.stringify(site.polygon.geometry.coordinates[0].map(p => {
        const point = map.project([p[0], p[1]])
        return [point.x, point.y]
      }))
      container.current.dataset.cameraPitch = String(map.getPitch())
      container.current.dataset.cameraBearing = String(map.getBearing())
      container.current.dataset.cameraZoom = String(map.getZoom())
      container.current.dataset.basemapSourceMaxzoom = String(BASEMAP_MAX_ZOOM[latest.current.basemap])
      const campusPoints = latest.current.evaluation?.fit.features.features.flatMap(f => f.geometry.coordinates[0].map(p => map.project([p[0], p[1]]))) ?? []
      container.current.dataset.campusWidth = String(campusPoints.length ? (Math.max(...campusPoints.map(p => p.x)) - Math.min(...campusPoints.map(p => p.x))) / container.current.clientWidth : 0)
      container.current.dataset.siteId = site.id
      const nearest = latest.current.evaluation?.nearestSupply
      container.current.dataset.connectionScreen = JSON.stringify(nearest ? [centroid(site.polygon).geometry.coordinates, nearest.coordinates].map(p => {
        const point = map.project([p[0], p[1]]); return [point.x, point.y]
      }) : [])
    })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && latest.current.mode !== 'none') latest.current.onCancel()
      if (event.key === 'Enter' && ['polygon', 'rectangle'].includes(latest.current.mode)) {
        event.preventDefault()
        const center = map.getCenter(); latest.current.onClick([center.lng, center.lat])
      }
    }
    map.getCanvas().addEventListener('keydown', onKey)
    return () => { map.getCanvas().removeEventListener('keydown', onKey); map.remove(); mapRef.current = null }
  }, [])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const [selector, key] of [['.maplibregl-ctrl-zoom-in', 'zoomIn'], ['.maplibregl-ctrl-zoom-out', 'zoomOut'], ['.maplibregl-ctrl-compass', 'resetBearing'], ['.maplibregl-ctrl-attrib-button', 'attribution']] as const) {
      const control = container.current?.querySelector(selector)
      control?.setAttribute('title', tr(key, props.lang)); control?.setAttribute('aria-label', tr(key, props.lang))
    }
    map.getCanvas().setAttribute('aria-label', tr('mapLabel', props.lang))
  }, [ready, props.lang])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    map.stop()
    // A 256px source at z18 supplies MapLibre's 512px camera zoom 17.
    map.setMaxZoom(props.basemap === 'seamlessphoto' ? 19 : BASEMAP_MAX_ZOOM[props.basemap] - 1)
    for (const id of ['pale', 'std', 'seamlessphoto']) map.setLayoutProperty(id, 'visibility', props.basemap === id ? 'visible' : 'none')
    for (const key of ['flood', 'surge', 'tsunami'] as const) map.setLayoutProperty(key, 'visibility', props.layers[key] ? 'visible' : 'none')
    for (const id of ['debris', 'steep', 'landslip']) map.setLayoutProperty(id, 'visibility', props.layers.landslide ? 'visible' : 'none')
    for (const [layer, visible] of [['power-lines', props.layers.lines], ['substation-points', props.layers.substations], ['substation-area', props.layers.substations], ['dc-points', props.layers.dc]] as const) map.setLayoutProperty(layer, 'visibility', visible ? 'visible' : 'none')
  }, [ready, props.basemap, props.layers])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const layer of ['pale', 'std', 'seamlessphoto', 'flood', 'surge', 'tsunami', 'debris', 'steep', 'landslip']) {
      map.getSource<maplibregl.RasterTileSource>(layer)?.setTiles([`sitecheck://${layer}/{z}/{x}/{y}`])
    }
  }, [ready, props.external])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const assets = props.power?.assets.features ?? []
    setData(map, 'assets', { type: 'FeatureCollection', features: assets.filter(f => f.properties.power).map(f => ({ ...f, properties: { ...f.properties, _voltage: parseVoltage(f.properties.voltage) ?? 0 } })) })
    setData(map, 'asset-points', { type: 'FeatureCollection', features: assets.flatMap(asset => {
      const kind = asset.properties.power === 'substation' ? 'substation' : ['telecom', 'building', 'man_made', 'industrial'].some(key => asset.properties[key] === 'data_center') ? isExistingDc(asset, props.evaluation?.evaluatedAt ?? new Date().toISOString()) ? 'dc' : 'dc-uncommissioned' : null
      return kind ? [{ ...pointOnFeature(asset), properties: { kind } }] : []
    }) })
  }, [ready, props.power])
  const hasEvaluation = !!props.evaluation
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !container.current) return
    const notes = container.current.parentElement?.querySelector('.map-bottom-stack')
    let previousWidth = container.current.clientWidth, previousHeight = container.current.clientHeight, previousNotesHeight = notes?.clientHeight ?? 0
    const observer = new ResizeObserver(() => {
      if (!container.current || container.current.clientWidth === previousWidth && container.current.clientHeight === previousHeight && (notes?.clientHeight ?? 0) === previousNotesHeight) return
      previousWidth = container.current.clientWidth; previousHeight = container.current.clientHeight; previousNotesHeight = notes?.clientHeight ?? 0
      map.resize()
      if (props.site && latest.current.mode === 'none') frame(map, props.site, tilted, 0, overview ? props.evaluation?.nearestSupply?.coordinates : undefined)
    })
    observer.observe(container.current)
    if (notes) observer.observe(notes)
    return () => observer.disconnect()
  }, [ready, props.site, props.evaluation, overview, tilted])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !props.site || props.mode !== 'none') return
    setData(map, 'site', props.site.polygon)
    setInspection(null); setOverview(false)
    frame(map, props.site, hasEvaluation)
  }, [ready, props.site, hasEvaluation, props.mode])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || props.mode === 'none') return
    map.stop()
    map.jumpTo({ pitch: 0, bearing: 0 })
    setOverview(false); setInspection(null)
  }, [ready, props.mode])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    setData(map, 'site', props.site?.polygon ?? EMPTY)
    setData(map, 'setback', props.site ? buffer(props.site.polygon, -props.assumptions.setbackM, { units: 'meters', steps: 4 }) ?? EMPTY : EMPTY)
    setData(map, 'draft', props.vertices.length >= 2 && props.mode === 'polygon' ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: props.vertices } } : EMPTY)
    map.getCanvas().style.cursor = props.mode === 'polygon' || props.mode === 'rectangle' ? 'crosshair' : ''
    if (props.mode === 'polygon') map.doubleClickZoom.disable(); else map.doubleClickZoom.enable()
  }, [ready, props.site, props.vertices, props.mode, props.assumptions.setbackM])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const points = props.mode === 'edit' && props.site ? props.site.polygon.geometry.coordinates[0].slice(0, -1) : props.mode === 'polygon' ? props.vertices : []
    const markers = points.map((position, index) => {
      const element = document.createElement('button')
      element.className = 'vertex-marker'; element.textContent = String(index + 1)
      element.setAttribute('aria-label', `${tr('vertex', props.lang)} ${index + 1}`)
      element.addEventListener('click', event => event.stopPropagation())
      const marker = new maplibregl.Marker({ element, draggable: props.mode === 'edit' }).setLngLat([position[0], position[1]]).addTo(map)
      marker.on('dragend', () => { const p = marker.getLngLat(); latest.current.onMoveVertex(index, [p.lng, p.lat]) })
      return marker
    })
    return () => markers.forEach(marker => marker.remove())
  }, [ready, props.mode, props.site, props.vertices, props.lang])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const drawing = props.mode !== 'none'
    setData(map, 'layout', !drawing && props.evaluation ? campus(props.evaluation, props.assumptions) : EMPTY)
    const nearest = !drawing ? props.evaluation?.nearestSupply : null
    setData(map, 'connection', nearest && props.site ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [centroid(props.site.polygon).geometry.coordinates, nearest.coordinates] } } : EMPTY)
    setData(map, 'connection-endpoints', nearest && props.site ? { type: 'FeatureCollection', features: [centroid(props.site.polygon), { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: nearest.coordinates } }] } : EMPTY)
    const waterHeight = !drawing ? props.flood?.maxLower ?? 0 : 0
    setData(map, 'water', props.site && waterHeight > 0 ? { ...props.site.polygon, properties: { height: waterHeight } } : EMPTY)
    if (props.site && waterHeight > 0) {
      const inner = buffer(props.site.polygon, -1.2, { units: 'meters', steps: 4 })
      const edge = inner ? difference(featureCollection([props.site.polygon, inner])) : props.site.polygon
      setData(map, 'water-edge', edge ? { ...edge, properties: { height: waterHeight } } : EMPTY)
    } else setData(map, 'water-edge', EMPTY)
    const markers: maplibregl.Marker[] = []
    let waterLabel: HTMLDivElement | undefined
    let waterMarker: maplibregl.Marker | undefined
    if (props.site && props.flood && waterHeight > 0 && waterVisible) {
      waterLabel = document.createElement('div')
      waterLabel.className = 'water-caption'
      waterLabel.dataset.testid = 'water-volume'
      for (const [tag, label] of [['strong', `${waterHeight}–${props.flood.maxUpper ?? '∞'} m`], ['span', tr('waterVolume', props.lang)], ['small', tr('waterPartial', props.lang)]]) {
        const element = document.createElement(tag)
        element.textContent = label
        waterLabel.append(element)
      }
      const [w, , , n] = bbox(props.site.polygon)
      const anchor = props.site.polygon.geometry.coordinates[0].reduce((best, p) => (p[0] - w) ** 2 + (p[1] - n) ** 2 < (best[0] - w) ** 2 + (best[1] - n) ** 2 ? p : best)
      waterMarker = new maplibregl.Marker({ element: waterLabel, anchor: 'bottom-right', offset: [-10, -8] }).setLngLat([anchor[0], anchor[1]]).addTo(map)
      markers.push(waterMarker)
    }
    if (nearest && overview) {
      const element = document.createElement('div')
      element.className = 'supply-endpoint'
      element.dataset.testid = 'supply-endpoint'
      element.textContent = nearest.name || nearest.id
      markers.push(new maplibregl.Marker({ element, anchor: 'top', offset: [0, 12] }).setLngLat([nearest.coordinates[0], nearest.coordinates[1]]).addTo(map))
    }
    const labels: { element: HTMLButtonElement; priority: number }[] = []
    if (props.evaluation && props.mode === 'none') for (const f of props.evaluation.fit.features.features.filter(f => f.properties.role !== 'road')) {
      const element = document.createElement('button')
      element.className = `module-label ${props.discipline !== 'all' && props.discipline !== f.properties.discipline ? 'dimmed' : ''}`
      element.textContent = moduleText(f.properties, props.evaluation, props.lang, true)
      element.setAttribute('aria-label', moduleText(f.properties, props.evaluation, props.lang))
      element.title = moduleText(f.properties, props.evaluation, props.lang)
      element.setAttribute('data-module-id', f.properties.id)
      element.addEventListener('click', event => { event.stopPropagation(); setInspection(f.properties) })
      const p = centroid(f).geometry.coordinates
      markers.push(new maplibregl.Marker({ element, offset: [0, -10], opacity: 1, opacityWhenCovered: 1 }).setLngLat([p[0], p[1]]).addTo(map))
      labels.push({ element, priority: (props.discipline === f.properties.discipline ? 0 : 10) + (f.properties.role === 'hall' ? 1 : 0) })
    }
    const placeLabels = () => {
      if (waterLabel?.checkVisibility() && waterMarker) {
        const rect = waterLabel.getBoundingClientRect(), bounds = map.getContainer().getBoundingClientRect()
        const dx = Math.max(bounds.left + 12 - rect.left, Math.min(0, bounds.right - 12 - rect.right))
        const dy = Math.max(bounds.top + 180 - rect.top, Math.min(0, bounds.bottom - 220 - rect.bottom))
        if (Math.abs(dx) > .5 || Math.abs(dy) > .5) {
          const offset = waterMarker.getOffset()
          waterMarker.setOffset([offset.x + dx, offset.y + dy])
        }
      }
      const occupied: DOMRect[] = waterLabel?.checkVisibility() ? [waterLabel.getBoundingClientRect()] : []
      for (const { element } of [...labels].sort((a, b) => Number(b.element.matches(':focus')) - Number(a.element.matches(':focus')) || a.priority - b.priority)) {
        const rect = element.getBoundingClientRect()
        const overlaps = occupied.some(other => rect.left < other.right + 5 && rect.right + 5 > other.left && rect.top < other.bottom + 5 && rect.bottom + 5 > other.top)
        element.style.visibility = overlaps ? 'hidden' : 'visible'
        if (!overlaps) occupied.push(rect)
      }
    }
    map.on('render', placeLabels)
    placeLabels()
    let animation = 0
    if (props.evaluation && !reducedMotion()) {
      const started = performance.now()
      const rise = (now: number) => {
        const progress = Math.min(1, (now - started) / 850)
        for (const id of ['layout', 'layout-muted']) map.setPaintProperty(id, 'fill-extrusion-height', ['*', ['get', 'height'], 1 - (1 - progress) ** 3])
        if (progress < 1) animation = requestAnimationFrame(rise)
      }
      animation = requestAnimationFrame(rise)
    } else for (const id of ['layout', 'layout-muted']) map.setPaintProperty(id, 'fill-extrusion-height', ['get', 'height'])
    return () => { map.off('render', placeLabels); cancelAnimationFrame(animation); markers.forEach(marker => marker.remove()) }
  }, [ready, props.evaluation, props.site, props.assumptions, props.lang, props.flood, props.discipline, props.mode, overview, waterVisible])
  useEffect(() => {
    if (!ready) return
    for (const id of ['water-volume', 'water-top-edge']) mapRef.current?.setLayoutProperty(id, 'visibility', waterVisible ? 'visible' : 'none')
  }, [ready, waterVisible])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const discipline = props.discipline
    map.setFilter('layout', discipline === 'all' ? null : ['==', ['get', 'discipline'], discipline])
    map.setFilter('layout-muted', discipline === 'all' ? ['==', ['get', 'id'], '__none__'] : ['!=', ['get', 'discipline'], discipline])
    map.setPaintProperty('site-outline', 'line-width', discipline === 'civil' ? 5 : 3)
    map.setPaintProperty('setback-line', 'line-width', discipline === 'civil' ? 3 : 1.5)
  }, [ready, props.discipline])
  return <section className="map-stage" aria-label={tr('mapLabel', props.lang)}>
    <div ref={container} className={`map-canvas ${overview ? 'overview' : ''} ${tilted ? '' : 'flat'}`} data-testid="map" />
    {mapFailed && <div className="map-failed"><Icon name="hazards" size={32} /><p>{tr('mapError', props.lang)}</p></div>}
    <div className="map-view-tools">
      <button className="map-tool" aria-label={tr(tilted ? 'switch2d' : 'switch3d', props.lang)} onClick={() => { if (mapRef.current && props.site) frame(mapRef.current, props.site, mapRef.current.getPitch() <= 1) }}><Icon name="cube" />{tilted ? '2D' : '3D'}</button>
      <button className="map-tool icon-button" title={tr('focus', props.lang)} aria-label={tr('focus', props.lang)} onClick={() => { if (mapRef.current && props.site) { frame(mapRef.current, props.site, tilted); setOverview(false) } }}><Icon name="focus" /></button>
    </div>
    <div className="map-bottom-stack">
    <div className="map-layer-notes">
      {props.basemap !== 'seamlessphoto' && <button className="cartographic-note" onClick={props.onAerial}>{tr(detailLimit ? 'maxDetailReached' : 'cartographicZoom', props.lang)}</button>}
      {(props.layers.flood || props.layers.surge || props.layers.tsunami || props.layers.landslide) && <p className="overlay-coverage-note">{tr('overlayCoverage', props.lang)}</p>}
      {props.mode === 'none' && props.evaluation && props.evaluation.fit.features.features.length > 0 && <div className="map-layout-key"><i className="hall-key" />{ROLE_LABELS.hall[props.lang]}<i className="power-key" />{DISCIPLINES.power[props.lang]}<i className="cooling-key" />{DISCIPLINES.cooling[props.lang]}<span>┄ {tr('setback', props.lang)}</span>{(props.flood?.maxLower ?? 0) > 0 && <label><input type="checkbox" checked={waterVisible} onChange={event => setWaterVisible(event.target.checked)} />{tr('conceptWater', props.lang)}</label>}</div>}
    </div>
    {props.mode === 'none' && props.evaluation && <>
      {props.evaluation.fit.features.features.length > 0 ? <div className="discipline-dock">
        <div className="dock-heading"><span className="eyebrow">{tr('disciplineHint', props.lang)}</span><span className="concept-badge">{tr('concept', props.lang)}</span></div>
        <div className="discipline-buttons">{(Object.keys(DISCIPLINES) as Discipline[]).map(key => <button key={key} className={props.discipline === key ? 'selected' : ''} aria-pressed={props.discipline === key} onClick={() => props.setDiscipline(key)}><Icon name={key} size={17} />{DISCIPLINES[key][props.lang]}</button>)}</div>
        {props.discipline === 'civil' && <p className="small">{tr('civilHint', props.lang)}</p>}
        {props.discipline === 'access' && <p className="small">{tr('accessHint', props.lang)}</p>}
      </div> : <div className="discipline-dock no-layout" role="status">{tr('noLayout', props.lang)}</div>}
    </>}
    </div>
    {props.mode === 'none' && props.evaluation && <>
      <div className="camera-controls"><button className={!overview ? 'selected' : ''} onClick={() => { props.onAerial(); if (mapRef.current && props.site) frame(mapRef.current, props.site, true); setOverview(false) }}>{tr('siteView', props.lang)}</button><button className={overview ? 'selected' : ''} onClick={() => { if (mapRef.current && props.site) frame(mapRef.current, props.site, false, 850, props.evaluation?.nearestSupply?.coordinates); setOverview(true) }}>{tr('overview', props.lang)}</button><button onClick={props.onAerial}>{tr('aerialView', props.lang)}</button></div>
      {overview && props.evaluation.nearestSupply && <div className="connection-caption mono">{props.evaluation.nearestSupply.km.toFixed(2)} km · {props.evaluation.nearestSupply.voltage! / 1000} kV · {tr('candidateOnly', props.lang)}</div>}
    </>}
    {inspection && props.evaluation && props.mode === 'none' && <div className="module-inspection" role="status"><strong>{moduleText(inspection, props.evaluation, props.lang)}</strong><span>{inspection.height} m · {tr('conceptCapacity', props.lang)}</span><button className="icon-button" aria-label={tr('close', props.lang)} onClick={() => setInspection(null)}><Icon name="close" size={14} /></button></div>}
  </section>
})
