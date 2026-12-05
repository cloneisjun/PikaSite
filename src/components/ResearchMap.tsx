import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import type { GeoJSONSource } from 'maplibre-gl'
import type { FeatureCollection } from 'geojson'
import type { MapAction } from '../agent'
import type { Lang } from '../types'
import { BASEMAP_MAX_ZOOM, fetchDisplayTile, loadPower } from '../data'
import { rectangle } from '../engine/geometry'
import { Icon } from './ui'

let protocolInstalled = false
let blank: Promise<ArrayBuffer> | undefined
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
function install() {
  if (protocolInstalled) return
  protocolInstalled = true
  maplibregl.addProtocol('pika', async (request, controller) => {
    const [z, x, y] = request.url.replace('pika://', '').split('/').map(Number)
    const result = await fetchDisplayTile('pale', z, x, y, controller.signal)
    if (result.buffer) return { data: result.buffer.slice(0) }
    blank ??= new OffscreenCanvas(256, 256).convertToBlob({ type: 'image/png' }).then(blob => blob.arrayBuffer())
    return { data: (await blank).slice(0) }
  })
}
export default function ResearchMap({ focus, lang }: { focus: MapAction; lang: Lang }) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const marker = useRef<maplibregl.Marker | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const [layer, setLayer] = useState(focus.layer)
  const [coverage, setCoverage] = useState(false)
  const initial = useRef(focus)
  useEffect(() => {
    if (!container.current) return
    install()
    let instance: maplibregl.Map
    try {
      instance = new maplibregl.Map({ container: container.current, attributionControl: false, center: [initial.current.longitude ?? 138, initial.current.latitude ?? 37], zoom: initial.current.zoom ?? 5, maxZoom: 16, minZoom: 1, style: { version: 8, sources: {
        world: { type: 'geojson', data: '/data/world-land.geojson', attribution: 'Natural Earth' },
        pale: { type: 'raster', tiles: ['pika://{z}/{x}/{y}'], tileSize: 256, minzoom: 4, maxzoom: BASEMAP_MAX_ZOOM.pale, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">GSI</a>' },
        power: { type: 'geojson', data: EMPTY, attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>' },
      }, layers: [
        { id: 'ocean', type: 'background', paint: { 'background-color': '#e5ebe9' } },
        { id: 'land', type: 'fill', source: 'world', paint: { 'fill-color': '#f5f3eb' } },
        { id: 'boundaries', type: 'line', source: 'world', paint: { 'line-color': '#c7c9bd', 'line-width': .8 } },
        { id: 'detail', type: 'raster', source: 'pale', paint: { 'raster-fade-duration': 0 } },
        { id: 'power-lines', type: 'line', source: 'power', filter: ['all', ['in', ['get', 'power'], ['literal', ['line', 'minor_line']]], ['==', ['geometry-type'], 'LineString']], paint: { 'line-color': '#aa732b', 'line-width': 2 } },
        { id: 'substations', type: 'circle', source: 'power', filter: ['all', ['==', ['get', 'power'], 'substation'], ['==', ['geometry-type'], 'Point']], paint: { 'circle-radius': 5, 'circle-color': '#aa732b', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } },
      ] } })
    } catch { setError(true); return }
    map.current = instance
    instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')
    instance.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right')
    const pin = document.createElement('div'); pin.className = 'research-location-pin'; pin.setAttribute('aria-hidden', 'true')
    marker.current = new maplibregl.Marker({ element: pin }).setLngLat([initial.current.longitude ?? 138, initial.current.latitude ?? 37]).addTo(instance)
    instance.on('load', () => setReady(true))
    instance.on('error', () => setError(true))
    instance.on('moveend', () => { if (container.current) { container.current.dataset.longitude = String(instance.getCenter().lng); container.current.dataset.latitude = String(instance.getCenter().lat) } })
    const observer = new ResizeObserver(() => instance.resize()); observer.observe(container.current)
    return () => { observer.disconnect(); marker.current?.remove(); instance.remove(); map.current = null }
  }, [])
  useEffect(() => {
    if (!ready || !map.current || focus.longitude === null || focus.latitude === null) return
    map.current.flyTo({ center: [focus.longitude, focus.latitude], zoom: focus.zoom ?? 9, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1100 })
    marker.current?.setLngLat([focus.longitude, focus.latitude]); setLayer(focus.layer)
  }, [ready, focus])
  useEffect(() => {
    if (!ready || !map.current) return
    const current = map.current
    const abort = new AbortController(); setCoverage(false)
    for (const id of ['power-lines', 'substations']) current.setLayoutProperty(id, 'visibility', layer === 'power' ? 'visible' : 'none')
    if (layer === 'power' && focus.longitude !== null && focus.latitude !== null) {
      loadPower(rectangle([focus.longitude, focus.latitude], 200, 200), abort.signal, false).then(data => {
        if (abort.signal.aborted) return
        current.getSource<GeoJSONSource>('power')?.setData(data.state === 'bundled' ? data.assets : EMPTY); setCoverage(data.state === 'bundled')
      }).catch(() => { if (!abort.signal.aborted) setCoverage(false) })
    }
    return () => abort.abort()
  }, [ready, layer, focus.longitude, focus.latitude])
  return <>
    <div className="research-map-canvas" ref={container} data-testid="research-map" data-map-ready={ready} />
    <div className="research-map-controls"><button aria-label={lang === 'ja' ? '場所に戻る' : 'Recenter on location'} onClick={() => { if (focus.longitude !== null && focus.latitude !== null) map.current?.flyTo({ center: [focus.longitude, focus.latitude], zoom: focus.zoom ?? 9, duration: 0 }) }}><Icon name="focus" /></button><button aria-pressed={layer === 'power'} onClick={() => setLayer(layer === 'power' ? 'base' : 'power')}><Icon name="power" size={18} /><span className="sr-only">{lang === 'ja' ? '電力レイヤー' : 'Power layer'}</span></button></div>
    <p className="research-coverage" role="status">{error ? (lang === 'ja' ? '一部の地図データを表示できません。' : 'Some map data could not be loaded.') : layer === 'power' ? coverage ? (lang === 'ja' ? '同梱の電力設備データ。空き容量は未確認。' : 'Bundled grid assets. Available capacity is unconfirmed.') : (lang === 'ja' ? 'この地域の電力設備データはありません。' : 'No bundled grid coverage at this location.') : (lang === 'ja' ? '世界図は概略のみ。詳細データは日本の対象地域に限定。' : 'World overview; detailed coverage is limited to Japanese sample regions.')}</p>
  </>
}
