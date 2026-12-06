import { useLotEvaluation } from './components/useLotEvaluation'
import { lotCaption, LotSource } from './components/LotSource'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { area, centroid } from '@turf/turf'
import type { Position } from 'geojson'
import { DEFAULTS, HAZARD_CATALOG } from './config'
import { collectEvidence, dataUrl, loadPower, mergeAssets, REGIONS, reverseAddress, samplePolygon, searchAddress, setExternalServices, SAMPLES } from './data'
import { jstDate } from './format'
import { evaluate, intersectZoning } from './engine/evaluate'
import { evaluateOcean } from './engine/ocean'
import { bathyStats } from './bathymetry'
import { editLayout, validateLayout, type LayoutAction } from './engine/layout'
import { pickBlock } from './engine/features'
import { polygonFromVertices, rectangle } from './engine/geometry'
import { sampleShortName, tr } from './i18n'
import type { UiKey } from './i18n'
import { clearLocalSiteData, readExternalServices, readLanguage, readSaved, writeExternalServices, writeLanguage, writeSaved } from './storage'
import type { Assets, Assumptions, Discipline, Evidence, InquiryRecord, LayoutInput, PowerData, Sample, SavedSite, Site, Text } from './types'
import { text } from './types'
import { FLOOD_LEGEND } from './engine/raster'
import type { DrawMode, Layers, MapHandle } from './components/MapView'
import { PikaAvatar } from './components/PikaAvatar'
import { EvaluationPanel } from './components/EvaluationPanel'
import { CoordinateField, Icon, Modal, RecoveryBoundary, Tip } from './components/ui'
const LayoutEditor = lazy(() => import('./components/LayoutEditor').then(module => ({ default: module.LayoutEditor })))
import { useMunicipalData } from './components/useMunicipalData'
import { useVoiceAvailability } from './components/useVoiceAvailability'
import { AgentHome } from './components/AgentHome'
import { hasRecordedAnswer } from './engine/inquiryAnswers'
import { generateInquiries } from './engine/inquiries'
import { latestMapCall, type InquiryMapUpdate } from './engine/inquiryMap'
import { inquiryIds, inquiryProgress } from './engine/inquiryState'
const Inquiries = lazy(() => import('./components/Inquiries').then(module => ({ default: module.Inquiries })))
const AnswerLog = lazy(() => import('./components/Inquiries').then(module => ({ default: module.AnswerLog })))
const FacilityEditor = lazy(() => import('./components/FacilityEditor').then(module => ({ default: module.FacilityEditor })))

const AssumptionsEditor = lazy(() => import('./components/Assumptions').then(module => ({ default: module.AssumptionsEditor })))
const Comparison = lazy(() => import('./components/Comparison').then(module => ({ default: module.Comparison })))
const Report = lazy(() => import('./components/Report').then(module => ({ default: module.Report })))
const SeabedView = lazy(() => import('./components/SeabedView').then(module => ({ default: module.SeabedView })))
const MapView = lazy(() => import('./components/MapView').then(module => ({ default: module.MapView })))

export default function App() {
  const [languagePreference] = useState(readLanguage)
  const [lang, setLang] = useState(languagePreference.lang)
  const [agent, setAgent] = useState(() => location.hash === '#agent' || (new URLSearchParams(location.search).get('workspace') !== 'map' && location.hash !== '#map'))
  const [leftTab, setLeftTab] = useState<'sites' | 'layers'>('sites')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [parcelToolsOpen, setParcelToolsOpen] = useState(false)
  const parcelToolsToggle = useRef<HTMLButtonElement>(null)
  const [liveMapUpdate, setLiveMapUpdate] = useState<InquiryMapUpdate | null>(null)
  const [site, setSite] = useState<Site | null>(null)
  const [initialFocus] = useState(() => { const raw = new URLSearchParams(location.search).get('focus')?.split(',').map(Number); return raw?.length === 2 && raw.every(Number.isFinite) && Math.abs(raw[0]) <= 180 && Math.abs(raw[1]) <= 85 ? raw as [number, number] : undefined })
  const [view, setView] = useState(initialFocus ? 'research' : 'japan')
  const [layout, setLayout] = useState<LayoutInput>({ option: 'A', rotation: 0, edited: false })
  const [editingLayout, setEditingLayout] = useState(false)
  const [layoutReason, setLayoutReason] = useState<Text | null>(null)
  const removedHalls = useRef<NonNullable<LayoutInput['features']>['features']>([])
  const [blockMessage, setBlockMessage] = useState<Text | null>(null)
  const [blockLoading, setBlockLoading] = useState(false)
  const [evidence, setEvidence] = useState<Evidence | null>(null)
  const [power, setPower] = useState<PowerData | null>(null)
  const [assumptions, setAssumptions] = useState<Assumptions>({ ...DEFAULTS })
  const [mode, setMode] = useState<DrawMode>('none')
  const [vertices, setVertices] = useState<Position[]>([])
  const [rectangleHa, setRectangleHa] = useState(6)
  const [rectangleInput, setRectangleInput] = useState('6')
  const [rectangleValid, setRectangleValid] = useState(true)
  const [loading, setLoading] = useState(false)
  const [stages, setStages] = useState<string[]>([])
  const [notice, setNotice] = useState<UiKey | null>(null)
  const [basemap, setBasemap] = useState<'pale' | 'std' | 'seamlessphoto'>('pale')
  const [layers, setLayers] = useState<Layers>({ lots: false, slope: false, flood: false, surge: false, tsunami: false, landslide: false, lines: true, gsiLines: false, substations: true, dc: true })
  const [discipline, setDiscipline] = useState<Discipline>('all')
  const [modal, setModal] = useState<'assumptions' | 'compare' | 'report' | 'sources' | 'answers' | 'seabed' | null>(null)
  const [snapshot, setSnapshot] = useState<string | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [reportTab, setReportTab] = useState<'report' | 'draft'>('report')
  const [externalPreference] = useState(() => {
    const preference = readExternalServices()
    setExternalServices(preference.enabled)
    return preference
  })
  const [external, setExternal] = useState(externalPreference.enabled)
  const [boundaryEdited, setBoundaryEdited] = useState(false)
  const [initialStorage] = useState(readSaved)
  const [saved, setSaved] = useState(initialStorage.sites)
  const sequence = useRef(Math.max(0, ...initialStorage.sites.map(s => Number(s.site.name.en.match(/^Parcel (\d+)/)?.[1] ?? 0))) + 1)
  const [confirmClear, setConfirmClear] = useState(false)
  const [query, setQuery] = useState('')
  const [searchState, setSearchState] = useState<'idle' | 'loading' | 'empty' | 'error' | 'invalid'>('idle')
  const [addresses, setAddresses] = useState<Awaited<ReturnType<typeof searchAddress>>>([])
  const map = useRef<MapHandle>(null)
  const request = useRef(0)
  const controller = useRef<AbortController | null>(null)
  const searchController = useRef<AbortController | null>(null)
  const [roadExtras, setRoadExtras] = useState<{ parcel: Site['polygon']; roads: Assets }>()
  const parcel = site?.polygon
  const routeAssets = external && parcel === roadExtras?.parcel ? roadExtras?.roads : undefined
  const baseEvaluation = useMemo(() => site && evidence ? site.ocean ? evaluateOcean(site.polygon, assumptions, evidence) : evaluate(site.polygon, assumptions, evidence, layout, routeAssets) : null, [site, assumptions, evidence, layout, routeAssets])
  const result = useLotEvaluation(site, baseEvaluation)
  const needsRoads = external && !loading && !evidence?.power.roadsPending && evidence?.power.state === 'bundled'
    && result?.candidates?.some(route => route.roadKm == null)
  const bundledAssets = evidence?.power.assets
  useEffect(() => {
    if (!needsRoads || !parcel || !bundledAssets) return
    const controller = new AbortController()
    // The same local OSM query includes minor streets omitted by regional road shards.
    void loadPower(parcel, controller.signal, true, undefined, true).then(live => {
      if (controller.signal.aborted || live.state !== 'live') return
      const extra = live.assets.features.filter(f => f.properties.highway || f.properties.waterway)
      setRoadExtras({ parcel, roads: mergeAssets([bundledAssets, { type: 'FeatureCollection', features: extra }]) })
    })
    return () => controller.abort()
  }, [parcel, needsRoads, bundledAssets])
  const municipal = useMunicipalData(site)
  const voice = useVoiceAvailability()
  const inquiryRecords = saved.find(s => s.site.id === site?.id)?.inquiries ?? {}
  const inquiryItems = site && result ? generateInquiries(site, result, assumptions, municipal.data) : []
  const mapUpdate = liveMapUpdate?.siteId === site?.id ? liveMapUpdate : site && result
    ? latestMapCall(site.id, inquiryRecords, inquiryItems) : null
  const ids = result ? inquiryIds(result, assumptions) : []
  const pending = ids.filter(id => inquiryRecords[id]?.status !== 'answered' || !hasRecordedAnswer(inquiryRecords[id]))
  const progress = site && result ? inquiryProgress(ids.map(id => ({ id })), inquiryRecords, lang) : ''
  const drawingPolygon = useMemo(() => polygonFromVertices(vertices), [vertices])
  const drawnArea = drawingPolygon ? area(drawingPolygon) / 10000 : null
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = `PikaSite — ${tr('appTitle', lang)}`
  }, [lang])
  useEffect(() => {
    let active = true
    if (initialStorage.error || externalPreference.error || languagePreference.error) setNotice('storageError')
    loadPower(rectangle(SAMPLES[0].center, 280, 220), undefined, false).then(value => { if (active) setPower(value) })
    return () => { active = false }
  }, [initialStorage.error, externalPreference.error, languagePreference.error])
  useEffect(() => () => { controller.current?.abort(); searchController.current?.abort() }, [])
  useEffect(() => {
    if ((mode === 'none' && !parcelToolsOpen) || modal || drawerOpen) return
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (parcelToolsOpen) setParcelToolsOpen(false)
        else { setMode('none'); setVertices([]); setNotice(null) }
        parcelToolsToggle.current?.focus()
      }
    }
    document.addEventListener('keydown', cancel)
    return () => document.removeEventListener('keydown', cancel)
  }, [mode, modal, drawerOpen, parcelToolsOpen])

  const chooseDrawMode = (next: DrawMode) => {
    setMode(mode === next ? 'none' : next)
    setVertices([]); setBlockMessage(null); setNotice(null); setParcelToolsOpen(false)
    parcelToolsToggle.current?.focus()
  }

  const invalidate = (next: Site) => {
    controller.current?.abort()
    request.current++
    setSite(next); setView('site'); setEvidence(null); setLoading(false); setNotice(null)
    setLayout({ option: 'A', rotation: 0, edited: false }); setLayoutReason(null); removedHalls.current = []
  }
  const runEvaluation = async (initial: Site, nextAssumptions?: Assumptions, allowLive = external) => {
    let next = initial
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    const id = ++request.current
    setSite(next); setEvidence(null); setLoading(true); setStages([]); setMode('none'); setVertices([]); setNotice(null); setDiscipline('all')
    setView('site')
    if (nextAssumptions) setAssumptions(nextAssumptions)
    const signal = abort.signal
    if (allowLive) void reverseAddress(centroid(next.polygon).geometry.coordinates, AbortSignal.any([signal, AbortSignal.timeout(4500)])).then(address => {
      if (id !== request.current || signal.aborted) return
      const code = address.match(/\((\d{5})\)$/)?.[1]
      const city = code === '12231' ? text('印西市', 'Inzai City') : undefined
      setSite(previous => previous?.id === next.id ? { ...previous, reverseLocality: address, municipalityCode: code, municipality: city, localityVerified: true } : previous)
    }).catch(() => { if (id === request.current && !signal.aborted) setSite(previous => previous?.id === next.id ? { ...previous, localityVerified: false } : previous) })
    const started = performance.now()
    const complete = new Set<string>()
    let fast = false
    const presentation = (async () => {
      for (const stage of ['power', 'hazards', 'site', 'regulation', 'fit']) {
        while (!complete.has(stage)) {
          if (fast || id !== request.current || signal.aborted) return
          await new Promise(resolve => setTimeout(resolve, 25))
        }
        if (fast || id !== request.current || signal.aborted) return
        setStages(previous => [...previous, stage])
        if (performance.now() - started < 7500) await new Promise(resolve => setTimeout(resolve, 360))
      }
    })()
    const publish = (collected: Evidence) => {
      if (id !== request.current || signal.aborted) return
      setEvidence(collected); setPower(collected.power)
      const utilityArea = collected.power.region?.utilityArea
      if (utilityArea) setSite(previous => previous?.id === next.id ? { ...previous, utilityArea } : previous)
    }
    try {
      const collected = await collectEvidence(next.polygon, stage => complete.add(stage), signal, allowLive, publish)
      // A drawn parcel whose official DEM is (almost) all no-data / sea level is evaluated as an ocean site.
      const t = collected.terrain
      if (!next.ocean && next.id.startsWith('parcel-') && t.requested && ((t.noData ?? 0) + (t.points ?? []).filter(p => p.elevation !== null && p.elevation <= 1).length) / t.requested >= .9) {
        next = { ...next, ocean: true }
        if (id === request.current) setSite(next)
      }
      if (next.ocean) collected.bathy = await Promise.race([bathyStats(next.polygon), new Promise<undefined>(resolve => setTimeout(resolve, 6000))])
      if (next.ocean) evaluateOcean(next.polygon, nextAssumptions ?? assumptions, collected)
      else evaluate(next.polygon, nextAssumptions ?? assumptions, collected)
      complete.add('fit')
      fast = !!collected.pending?.length || performance.now() - started >= 7500
      if (!fast) await presentation
      if (id !== request.current) return
      setStages([...complete])
      publish(collected)
      setBasemap('seamlessphoto')
    } catch {
      if (id === request.current && !abort.signal.aborted) { abort.abort(); setNotice('evaluateError') }
    } finally { fast = true; if (id === request.current) setLoading(false) }
  }
  const chooseSample = (sample: Sample, nextAssumptions?: Assumptions) => {
    setDrawerOpen(false)
    setParcelToolsOpen(false)
    setModal(null)
    setBoundaryEdited(false)
    setLayout({ option: 'A', rotation: 0, edited: false }); setLayoutReason(null); setEditingLayout(false); removedHalls.current = []
    setBasemap('seamlessphoto')
    const currentUse = sample.id === 'tama' ? text('現況は運動場。再開発・管理者の権利は未確認。', 'Existing sports ground; redevelopment / administrator rights unverified.')
      : sample.id === 'sagamihara' ? text('現況は駐車場。再開発・管理者の権利は未確認。', 'Existing parking ground; redevelopment / administrator rights unverified.') : text('現況利用・取得・所有権は未確認。', 'Current use / acquisition / ownership unverified.')
    const ocean = sample.kind === 'ocean'
    const next: Site = { id: sample.id, name: text(sample.ja, sample.en), location: text(sample.locationJa, sample.locationEn), polygon: samplePolygon(sample),
      ...(ocean ? { ocean: true } : {}),
      boundaryBasis: sample.id === 'inzai-kaguro' ? text('登記所備付地図を加工した例示区画です。現況と出入りは現地で確認します。', sample.boundaryBasis ?? '') : ocean ? text('国土地理院の航空写真（z16）で響灘の防波堤の西側の開けた海面をなぞった例示区画。許可・測量・漁業権の調整済みの区域ではありません。', sample.boundaryBasis ?? '')
        : text(`GSI航空写真とOSMの道路・地物に沿った例示ブロック。地籍・空き地の証明ではありません。${currentUse.ja}`, `${sample.boundaryBasis ?? 'Illustrative GSI aerial / OSM block, not cadastral.'} ${currentUse.en}`) }
    void runEvaluation(next, nextAssumptions)
  }
  const toggleLanguage = () => {
    const next = lang === 'ja' ? 'en' : 'ja'
    setLang(next)
    try { writeLanguage(next) } catch { setNotice('languageSaveFailed') }
  }
  const openWorkspace = (showAgent: boolean) => {
    const url = new URL(location.href)
    url.searchParams.set('workspace', showAgent ? 'agent' : 'map')
    if (url.hash === '#agent' || url.hash === '#map') url.hash = ''
    history.replaceState(history.state, '', url)
    setAgent(showAgent)
  }
  const japan = () => {
    setParcelToolsOpen(false)
    map.current?.resetJapan()
    controller.current?.abort(); request.current++
    setView('japan'); setSite(null); setEvidence(null); setLoading(false); setMode('none'); setVertices([]); setBasemap('pale')
    setEditingLayout(false); setBlockMessage(null); setLayoutReason(null); setDiscipline('all')
  }
  const chooseRegion = (region: string) => {
    setDrawerOpen(false)
    setParcelToolsOpen(false)
    controller.current?.abort()
    const id = ++request.current
    setView(region); setSite(null); setEvidence(null); setLoading(false); setMode('none'); setVertices([]); setBasemap('pale'); setNotice(null); setBlockMessage(null)
    const sample = SAMPLES.find(sample => sample.region === region && sample.kind !== 'ocean')!
    loadPower(samplePolygon(sample), undefined, false).then(value => { if (request.current === id) setPower(value) })
  }
  const layoutAction = (action: LayoutAction, preview = false) => {
    if (!site || !result || !evidence) return
    const zoning = intersectZoning(site.polygon, evidence.zoning)
    const coverage = zoning.coverage ? Math.min(assumptions.coverage, zoning.coverage) : undefined
    let changed
    if (action.type === 'add' && removedHalls.current.length) {
      const next = { ...result.fit, features: { ...result.fit.features, features: [...result.fit.features.features, removedHalls.current.at(-1)!] } }
      const reason = validateLayout(site.polygon, assumptions, next.features, result.existing?.available, coverage, zoning.far)
      changed = reason ? { reason } : { features: next.features }
    } else changed = editLayout(site.polygon, assumptions, result.fit, action, result.existing?.available, coverage, zoning.far)
    setLayoutReason(changed.reason ?? null)
    if (!changed.features || preview) return
    if (action.type === 'remove') {
      const removed = result.fit.features.features.find(f => f.properties.id === action.id)
      if (removed) removedHalls.current.push(removed)
    } else if (action.type === 'add' && removedHalls.current.length) removedHalls.current.pop()
    setLayout(previous => ({ ...previous, features: changed.features, edited: true }))
  }
  const layoutTools = result ? <Suspense fallback={<p>{tr('loadingView', lang)}</p>}><LayoutEditor result={result} lang={lang} layout={layout} editing={editingLayout} setEditing={setEditingLayout} reason={layoutReason} onAction={layoutAction} onOption={option => {
    setLayout({ option, rotation: 0, edited: true }); setLayoutReason(null); removedHalls.current = []
  }} onReset={() => { setLayout({ option: 'A', rotation: 0, edited: false }); setLayoutReason(null); removedHalls.current = [] }} /></Suspense> : null
  const makeCustom = (polygon: Site['polygon']): Site => {
    const number = String(sequence.current++).padStart(2, '0')
    const [lon, lat] = centroid(polygon).geometry.coordinates
    const ha = (area(polygon) / 10000).toFixed(2)
    return {
      id: `parcel-${crypto.randomUUID()}`, name: text(`候補地 ${number} · ${ha} ha`, `Parcel ${number} · ${ha} ha`),
      location: text(`緯度 ${lat.toFixed(5)} · 経度 ${lon.toFixed(5)}（所在地未確認）`, `Lat ${lat.toFixed(5)} · lon ${lon.toFixed(5)} (address unverified)`), polygon,
    }
  }
  const placeRectangle = (position: Position) => {
    if (mode === 'rectangle' && !rectangleValid) { setNotice('invalidRectangle'); return }
    const width = Math.sqrt(rectangleHa * 10000 * 1.25)
    const next = { ...makeCustom(rectangle(position, width, width / 1.25)), boundaryBasis: text('ユーザー配置の長方形。地籍・所有境界ではありません。', 'Rectangle placed by user. Not cadastral or ownership boundaries.') }
    setBoundaryEdited(false); setBlockMessage(null)
    invalidate(next); setMode('none'); setVertices([])
    setPower(null)
  }
  const mapClick = (position: Position) => {
    if (mode === 'polygon') setVertices(previous => [...previous, position])
    else if (mode === 'rectangle') placeRectangle(position)
    else if (mode === 'block') {
      setBlockLoading(true); setBlockMessage(null)
      const id = request.current
      loadPower(rectangle(position, 100, 100), undefined, external).then(data => {
        if (request.current !== id) return
        setPower(data)
        const proposed = data.state === 'unavailable' || data.featuresUnknown
          ? { polygon: null, reason: data.featureReason ?? data.reason ?? text('現況データ不明。敷地を描画してください。', 'Existing-feature data unknown. Draw the parcel instead.') }
          : pickBlock(position, data.assets)
        if (proposed.polygon) { invalidate({ ...makeCustom(proposed.polygon), boundaryBasis: text('OSM道路・水路・鉄道で囲まれたブロック。地籍ではありません。筆界は登記所で確認します。', 'Road / waterway / railway-bounded OSM block, not cadastral. Check lot boundaries in the registry.') }); setMode('edit'); setBlockMessage(text('OSM道路ブロック。地籍ではありません。頂点を調整して評価してください。', 'OSM road-bounded block, not cadastral. Adjust vertices and evaluate.')) }
        else { setBlockMessage(proposed.reason ?? null); setMode('polygon'); setVertices([]) }
      }).finally(() => setBlockLoading(false))
    }
  }
  const importLabel = text('ファイルから区画を読み込む', 'Import site from file')[lang]
  const exportLabel = text('KMLで書き出す', 'Export KML')[lang]
  const fileInput = useRef<HTMLInputElement>(null)
  const importSequence = useRef(0)
  const importFile = async (file: File) => {
    const sequence = ++importSequence.current
    const current = request.current
    const { readSite, siteFileMessage } = await import('./engine/siteFile')
    try {
      const shape = await readSite(file)
      if (request.current !== current || sequence !== importSequence.current) return
      const next = makeCustom(shape)
      setBoundaryEdited(false); setBlockMessage(null); setPower(null); setParcelToolsOpen(false)
      setEditingLayout(false)
      invalidate(next)
      map.current?.focus(next)
      void runEvaluation(next)
    } catch (error) {
      if (request.current === current && sequence === importSequence.current) { setMode('none'); setBlockMessage(siteFileMessage(error)) }
    }
  }
  const downloadKml = async () => {
    if (!site) return
    const { exportKml } = await import('./engine/siteFile')
    const url = URL.createObjectURL(new Blob([exportKml(site, result, lang)], { type: 'application/vnd.google-earth.kml+xml' }))
    const link = document.createElement('a')
    link.href = url; link.download = site.name[lang] + '.kml'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const finishDrawing = () => {
    const polygon = polygonFromVertices(vertices)
    if (!polygon) { setNotice('invalidPolygon'); return }
    invalidate(makeCustom(polygon)); setBoundaryEdited(false); setBlockMessage(null); setVertices([]); setMode('none'); setNotice(null)
  }
  const editVertex = (index: number, position: Position | null) => {
    if (!site) return
    const points = site.polygon.geometry.coordinates[0].slice(0, -1)
    const next = points.flatMap((p, i) => i === index ? position ? [position] : [] : [p])
    const polygon = polygonFromVertices(next, site.polygon.geometry.coordinates.slice(1))
    if (!polygon) { setNotice('invalidPolygon'); return }
    invalidate(makeCustom(polygon)); setBoundaryEdited(true); setNotice(null)
  }
  const persist = (next: SavedSite[]) => {
    try { writeSaved(next); setSaved(next); setNotice(previous => previous === 'saveFailed' ? null : previous); return true }
    catch { setNotice('saveFailed'); return false }
  }
  const changeExternal = (enabled: boolean) => {
    setExternalServices(enabled)
    setExternal(enabled)
    if (!enabled) {
      searchController.current?.abort()
      setSearchState('idle')
      setAddresses([])
    }
    try { writeExternalServices(enabled) }
    catch { setNotice('preferenceSaveFailed') }
  }
  const save = () => {
    if (!site || !result || mode !== 'none') return
    const next = [...saved.filter(s => s.site.id !== site.id), { site, assumptions, evaluation: result, layout, inquiries: inquiryRecords, savedAt: new Date().toISOString() }]
    if (persist(next)) setNotice('savedToast')
  }
  const updateInquiry = (id: string, record: InquiryRecord) => {
    if (!site || !result) return false
    return persist([...saved.filter(s => s.site.id !== site.id), { site, assumptions, evaluation: result, layout, inquiries: { ...inquiryRecords, [id]: record }, savedAt: new Date().toISOString() }])
  }
  const changeFacility = (next: Assumptions) => {
    setAssumptions(next); setLayout({ option: 'A', rotation: 0, edited: false }); removedHalls.current = []; setLayoutReason(null)
  }
  const openSaved = (savedSite: SavedSite) => {
    setDrawerOpen(false)
    setParcelToolsOpen(false)
    setModal(null)
    setLayout(savedSite.layout ?? { option: 'A', rotation: 0, edited: false })
    setBasemap('seamlessphoto')
    void runEvaluation(savedSite.site, { ...DEFAULTS, ...savedSite.assumptions })
  }
  const search = async (event: React.FormEvent) => {
    event.preventDefault()
    searchController.current?.abort()
    if (!query.trim()) { setSearchState('invalid'); setAddresses([]); return }
    if (!external) { setNotice('enableForSearch'); return }
    const abort = new AbortController()
    searchController.current = abort
    setSearchState('loading'); setAddresses([])
    try {
      const found = await searchAddress(query.trim(), AbortSignal.any([abort.signal, AbortSignal.timeout(5000)]))
      if (!abort.signal.aborted) { setAddresses(found.slice(0, 6)); setSearchState(found.length ? 'idle' : 'empty') }
    } catch { if (!abort.signal.aborted) setSearchState('error') }
  }
  const openReport = async (tab: 'report' | 'draft' = 'report') => {
    if (mode !== 'none') return
    const id = request.current
    setCapturing(true)
    try {
      const image = await map.current?.capture() ?? null
      if (id !== request.current) return
      setSnapshot(image); setReportTab(tab); setModal('report')
    } finally { setCapturing(false) }
  }
  const dataLinks = [
    { href: dataUrl('power-manifest.json'), label: 'ledgerPower' },
    { href: dataUrl('tile-manifest.json'), label: 'ledgerTiles' },
    { href: dataUrl('zoning-manifest.json'), label: 'ledgerZoning' },
    { href: dataUrl('flood-legend.png'), label: 'ledgerLegend' },
    { href: HAZARD_CATALOG, label: 'ledgerCatalog' },
  ] satisfies { href: string; label: UiKey }[]
  return <main className="app-shell">
    {agent && <AgentHome lang={lang} onLang={toggleLanguage} onSkip={() => openWorkspace(false)} onOpenSite={(sample, next) => { openWorkspace(false); setAssumptions(next); chooseSample(sample, next) }} />}
    <header className="app-header" inert={agent || undefined} style={agent ? { display: 'none' } : undefined}><a className="brand" href={import.meta.env.BASE_URL} aria-label="PikaSite"><PikaAvatar /><strong>PikaSite</strong></a><nav className="workspace-nav" aria-label={lang === 'ja' ? 'ワークスペース' : 'Workspace'}><button data-testid="open-sites" aria-expanded={drawerOpen && leftTab === 'sites'} onClick={() => { setLeftTab('sites'); setParcelToolsOpen(false); setDrawerOpen(true) }}><Icon name="pin" size={17} />{tr('sites', lang)}</button><button data-testid="open-layers" aria-expanded={drawerOpen && leftTab === 'layers'} onClick={() => { setLeftTab('layers'); setParcelToolsOpen(false); setDrawerOpen(true) }}><Icon name="layers" size={17} />{tr('layers', lang)}</button></nav><div className="header-actions"><span className={`public-data ${external ? 'live' : ''}`} title={tr(external ? 'externalSummary' : 'bundledOnly', lang)}><span />{tr(external ? 'externalDataStatus' : 'dataStatus', lang)}</span><button className="back-to-pika" data-testid="open-agent" onClick={() => openWorkspace(true)}>{lang === 'ja' ? 'エージェント' : 'Agent'}</button><button className="language-toggle" aria-label={lang === 'ja' ? 'Switch to English' : '日本語に切り替え'} onClick={() => {
      const next = lang === 'ja' ? 'en' : 'ja'
      setLang(next)
      try { writeLanguage(next) } catch { setNotice('languageSaveFailed') }
    }}><Icon name="globe" size={15} /><span className={lang === 'ja' ? 'active' : ''}>JA</span><span className="language-separator">/</span><span className={lang === 'en' ? 'active' : ''}>EN</span></button></div></header>
    <div className={`workspace-grid ${site ? 'has-site' : 'map-first'}`} inert={agent || undefined} style={agent ? { display: 'none' } : undefined}>
      {drawerOpen && <Modal title={tr(leftTab === 'sites' ? 'sites' : 'layers', lang)} lang={lang} onClose={() => setDrawerOpen(false)} className="site-drawer">
      <aside className="sidebar">
        <div className="tabs sidebar-tabs"><button className={leftTab === 'sites' ? 'active' : ''} onClick={() => setLeftTab('sites')}><Icon name="pin" size={15} />{tr('sites', lang)}</button><button className={leftTab === 'layers' ? 'active' : ''} onClick={() => setLeftTab('layers')}><Icon name="layers" size={15} />{tr('layers', lang)}</button></div>
        <div className="sidebar-scroll">
          {leftTab === 'sites' ? <>
            <div className="section-label"><h3>{tr('samples', lang)}</h3><Tip label={tr('aboutSamples', lang)} placement="end"><p>{tr('regionHint', lang)}</p><p>{tr('illustrative', lang)}</p></Tip></div>
            <div className="sample-list"><section className="region-group ocean-group"><div className="region-list-heading ocean-heading">{lang === 'ja' ? '海底データセンター（構想）' : 'Underwater DC (concept)'}<span className="ocean-badge">NEW</span></div>{SAMPLES.filter(s => s.kind === 'ocean').map(sample => <button className={`sample-card ocean-card ${site?.id === sample.id ? 'selected' : ''}`} key={sample.id} aria-label={sample[lang]} data-testid={`sample-${sample.id}`} onClick={() => chooseSample(sample)}><span><strong>{lang === 'ja' ? '響灘 沖合' : 'Hibikinada offshore'}</strong><small>{lang === 'ja' ? '海域サンプル · 北九州市 響灘' : 'Sea-area sample · Kitakyushu'}</small></span><Icon name="chevron" size={13} /></button>)}</section>{REGIONS.map(region => <section className="region-group" key={region.id}><button className="region-list-heading" data-testid={`region-list-${region.id}`} title={tr('regionHint', lang)} onClick={() => chooseRegion(region.id)}>{region.name[lang]}<span>{SAMPLES.filter(s => s.region === region.id && s.kind !== 'ocean').length}</span></button>{SAMPLES.filter(s => s.region === region.id && s.kind !== 'ocean').map(sample => <button className={`sample-card ${site?.id === sample.id ? 'selected' : ''}`} key={sample.id} aria-label={sample[lang]} data-testid={`sample-${sample.id}`} onClick={() => chooseSample(sample)}><span><strong>{sampleShortName(sample, lang)}</strong><small>{lang === 'ja' ? sample.locationJa : sample.locationEn}</small></span><Icon name="chevron" size={13} /></button>)}</section>)}</div>
            <div className="section-label saved-heading"><h3>{tr('saved', lang)}</h3><span className="mono tiny">{saved.length}</span></div>
            {saved.length ? <div className="saved-list">{saved.map(s => <button key={s.site.id} aria-label={`${tr('openSite', lang)} ${s.site.name[lang]} ${s.site.location[lang]}`} onClick={() => openSaved(s)}><span className={`status-dot ${s.evaluation.verdict}`} /><span>{s.site.name[lang]}<small>{s.site.location[lang]}</small></span><strong className="mono">{s.evaluation.score}</strong></button>)}</div> : <p className="sidebar-hint saved-empty">{tr('noSaved', lang)}</p>}
          </> : <>
            <div className="section-label"><h3>{tr('basemap', lang)}</h3><Tip label={tr('aboutBasemap', lang)} placement="end" className="basemap-note">{tr('aerialFallback', lang)}</Tip></div><div className="basemap-options">{(['pale', 'std', 'seamlessphoto'] as const).map(key => <button className={basemap === key ? 'selected' : ''} key={key} aria-pressed={basemap === key} onClick={() => setBasemap(key)}><span className={`basemap-preview ${key}`} /><span>{tr(key, lang)}</span></button>)}</div>
            <div className="layer-list">{(Object.keys(layers) as (keyof Layers)[]).map(key => <div key={key}><label className="layer-row"><span className={`layer-swatch ${key}`} /><span>{tr(key === 'landslide' ? 'landslide' : key === 'substations' ? 'substations' : key, lang)}</span><input type="checkbox" disabled={key === 'gsiLines' && !external} checked={layers[key] && (key !== 'gsiLines' || external)} onChange={event => setLayers(previous => ({ ...previous, [key]: event.target.checked }))} /><span className="switch" /></label>
              {key === 'lots' && <p className="small">{lotCaption[lang]}</p>}
              {key === 'gsiLines' && <p className="small">{!external ? text('外部サービスをオンにすると表示できます。', 'Enable external services to show this layer.')[lang] : text('拡大すると表示されます。電圧の情報はありません。線の折れ点は鉄塔の位置とは限りません。', 'Zoom in to see the lines. Voltage is unknown. A bend in a line may not mark a tower.')[lang]}</p>}
              {key === 'lines' && layers.lines && <div className="line-legend"><span><i style={{ background: '#9b5b98' }} />≥154kV</span><span><i style={{ background: '#ac7121' }} />≥66kV</span><span><i style={{ background: '#718a8d' }} />&lt;66kV</span><span><i style={{ background: '#9ca5ac' }} />{tr('voltageUnknown', lang)}</span></div>}
              {(['flood', 'surge', 'tsunami'].includes(key) && layers[key]) && <div className="depth-legends"><div className="legend-caption"><span>{tr('depthPalette', lang)}</span><Tip label={tr('aboutHazards', lang)} placement="end"><p>{tr('coastalThresholds', lang)}</p><p>{tr('hazardLegend', lang)}</p></Tip></div><div className="flood-legend">{FLOOD_LEGEND.filter((_, index) => ![0, 2].includes(index)).map(bin => <span key={bin.rgb.join(',')} className={bin.lower >= 3 ? 'severe-bin' : ''}><i style={{ background: `rgb(${bin.rgb.join(',')})` }} /><b className="mono">{bin.upper === null ? '≥20' : `${bin.lower}–${bin.upper}`} m</b></span>)}</div><details><summary>{tr('alternatePalette', lang)}</summary><div className="flood-legend">{FLOOD_LEGEND.filter((_, index) => [0, 2].includes(index)).map(bin => <span key={bin.rgb.join(',')}><i style={{ background: `rgb(${bin.rgb.join(',')})` }} /><b className="mono">{bin.lower}–{bin.upper} m</b></span>)}</div></details></div>}
              {key === 'landslide' && layers.landslide && <div className="line-legend"><span><i style={{ background: '#f4d45a', height: 7 }} /><i style={{ background: '#df5948', height: 7 }} />{tr('warningZone', lang)}</span></div>}
              {key === 'dc' && layers.dc && <div className="line-legend" title={tr('dcUncommissioned', lang)}><span><i className="dc-dot" />{tr('dcExisting', lang)}</span><span><i className="dc-dot other" />{tr('dcOther', lang)}</span></div>}
            </div>)}</div>{layers.landslide && !layers.flood && !layers.surge && !layers.tsunami && <p className="sidebar-hint">{tr('hazardLegend', lang)}</p>}
          </>}
        </div>
<div className="drawer-actions"><button className="text-button" onClick={() => { setDrawerOpen(false); setModal('assumptions') }}><Icon name="settings" />{tr('assumptions', lang)}</button><button className="text-button" onClick={() => { setDrawerOpen(false); setModal('compare') }}><Icon name="compare" />{tr('compare', lang)} ({saved.length})</button></div>
        <div className="sidebar-footer">
          <div className="privacy-disclosure"><label><input type="checkbox" checked={external} onChange={event => changeExternal(event.target.checked)} />{tr('externalServices', lang)}</label><Tip label={tr('aboutExternal', lang)} placement="up end">{external ? <><p><b>{tr('externalSummary', lang)}</b></p><p>{tr('externalNotice', lang)}</p></> : <p>{tr('bundledOnly', lang)}</p>}</Tip></div>
          <button className="text-button" onClick={() => { setDrawerOpen(false); setModal('answers') }}><Icon name="report" size={15} />{lang === 'ja' ? '社内回答ログ' : 'Workspace answer log'}<Icon name="arrow" size={13} /></button>
          <button className="text-button" title={`GSI / OSM / MLIT · ${jstDate(power?.retrievedAt, lang)} JST`} onClick={() => { setDrawerOpen(false); setModal('sources') }}><Icon name="layers" size={15} />{tr('dataSources', lang)}<Icon name="arrow" size={13} /></button>
        </div>
      </aside>
      </Modal>}
      <div className="map-column">
        {notice && <div className={`toast ${notice === 'savedToast' ? 'success' : 'warning'}`} role="status"><Icon name={notice === 'savedToast' ? 'check' : 'info'} /><span>{tr(notice, lang)}</span>{notice === 'enableForSearch' && <button className="text-button" onClick={() => { setLeftTab('layers'); setParcelToolsOpen(false); setDrawerOpen(true); setNotice(null) }}>{tr('searchSettings', lang)}</button>}{notice === 'tileError' && <button className="text-button" onClick={() => { map.current?.retryTiles(); setNotice(null); if (site) void runEvaluation(site) }}>{tr('retry', lang)}</button>}<button className="icon-button" aria-label={tr('dismiss', lang)} onClick={() => setNotice(null)}><Icon name="close" size={14} /></button></div>}
        <div className="map-workspace">
        <div className="map-search">
        <form className="address-search" role="search" onSubmit={search}><Icon name="search" size={22} /><input placeholder={tr('search', lang)} aria-label={tr('search', lang)} value={query} onChange={event => { setQuery(event.target.value); if (!event.target.value) { searchController.current?.abort(); setAddresses([]); setSearchState('idle') } else if (event.target.value.trim() && searchState === 'invalid') setSearchState('idle') }} /><button type="submit" className="search-submit" aria-label={tr('searchButton', lang)} disabled={searchState === 'loading'}>{tr('searchButton', lang)}</button></form>
        {searchState !== 'idle' && <p className={`search-message ${searchState === 'error' || searchState === 'invalid' ? 'error-text' : ''}`} role="status">{tr(searchState === 'loading' ? 'searching' : searchState === 'empty' ? 'searchEmpty' : searchState === 'invalid' ? 'searchRequired' : 'searchError', lang)}</p>}
        {addresses.length > 0 && <div className="address-results">{addresses.map((address, i) => <button key={i} onClick={() => { map.current?.flyTo(address.geometry.coordinates); setAddresses([]); setVertices([]); setParcelToolsOpen(false); setMode('rectangle') }}><Icon name="pin" size={14} />{address.properties.title}</button>)}</div>}
        </div>
        <Suspense fallback={<div className="capture-status" role="status">{tr('loadingView', lang)}</div>}>
        {!agent && <MapView onSeabed={() => setModal('seabed')} inquiryUpdate={mapUpdate} initialFocus={initialFocus} ref={map} view={view} onRegion={chooseRegion} onSample={chooseSample} editingLayout={editingLayout} onMoveModule={(id, to, preview) => layoutAction({ type: 'move', id, to, snapToGrid: true }, preview)} terrain={evidence?.terrain} site={site} vertices={vertices} mode={mode} power={power} evaluation={result} lang={lang} layers={layers} basemap={basemap} discipline={discipline} setDiscipline={value => { setDiscipline(value); if (value === 'civil') setLayers(previous => ({ ...previous, slope: true })) }} assumptions={assumptions} flood={evidence?.hazards.flood} external={external} onAerial={() => setBasemap('seamlessphoto')} onClick={mapClick} onMoveVertex={editVertex} onCancel={() => { setMode('none'); setVertices([]); setNotice(null) }} onError={key => setNotice(previous => previous === key ? previous : key)} />}
        </Suspense>
        <div className="parcel-tools" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setParcelToolsOpen(false) }}>
          <span className="hover-tip japan-tip"><button className="map-tool" aria-label={tr('japanView', lang)} aria-describedby="national-coverage" onClick={japan}><Icon name="globe" size={16} />{tr('japanShort', lang)}</button><span id="national-coverage" role="tooltip" className="tip-bubble national-coverage">{tr('nationwideCoverage', lang)}</span></span>
          <button ref={parcelToolsToggle} className={`map-tool parcel-tools-toggle ${mode !== 'none' ? 'active' : ''}`} aria-expanded={parcelToolsOpen} aria-controls="parcel-tools-options" onClick={() => setParcelToolsOpen(open => !open)}><Icon name="draw" size={17} />{tr(mode === 'block' ? 'pickBlock' : mode === 'polygon' ? 'draw' : mode === 'rectangle' ? 'rectangle' : mode === 'edit' ? 'edit' : 'parcelTools', lang)}<Icon name="chevron" size={14} /></button>
          <input hidden type="file" ref={fileInput} accept=".kml,.kmz,.geojson,.json" onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void importFile(file)
          }} />
          <button className="map-tool file-tool" aria-label={importLabel} title={importLabel} onClick={() => fileInput.current?.click()}><Icon name="import" /><span>{importLabel}</span></button>
          {site && <button className="map-tool file-tool" aria-label={exportLabel} title={exportLabel} onClick={downloadKml}><Icon name="export" /><span>{exportLabel}</span></button>}
          {parcelToolsOpen && <div className="drawing-toolbar" id="parcel-tools-options" role="group" aria-label={tr('parcelTools', lang)}>
          <button className={`map-tool ${mode === 'block' ? 'active' : ''}`} aria-pressed={mode === 'block'} onClick={() => chooseDrawMode('block')}><Icon name="pin" size={17} />{tr('pickBlock', lang)}</button>
          <button className={`map-tool ${mode === 'polygon' ? 'active' : ''}`} aria-pressed={mode === 'polygon'} onClick={() => chooseDrawMode('polygon')}><Icon name="draw" size={17} />{tr('draw', lang)}</button>
          <button className={`map-tool ${mode === 'rectangle' ? 'active' : ''}`} aria-pressed={mode === 'rectangle'} onClick={() => chooseDrawMode('rectangle')}><Icon name="rectangle" size={17} />{tr('rectangle', lang)}</button>
          {site && <button className={`map-tool ${mode === 'edit' ? 'active' : ''}`} aria-pressed={mode === 'edit'} onClick={() => chooseDrawMode('edit')}><Icon name="edit" size={17} />{tr('edit', lang)}</button>}
          </div>}
        </div>
        {(mode === 'block' || blockLoading || blockMessage && mode !== 'polygon' && mode !== 'edit') && <div className="block-message" role="status">{blockLoading ? tr('blockLoading', lang) : blockMessage?.[lang] ?? tr('pickBlockHint', lang)}</div>}
        {(mode === 'polygon' || mode === 'rectangle') && <div className="draw-instructions">{blockMessage && <p className="block-message inline-block-message" role="status">{blockMessage[lang]}</p>}<p>{tr(mode === 'polygon' ? 'drawHint' : 'rectangleHint', lang)}</p>{mode === 'polygon' ? <><div className="draw-live"><span>{tr('liveArea', lang)}</span><strong className="mono">{drawnArea === null ? '—' : drawnArea.toFixed(2)} ha</strong><span className="tiny">{vertices.length} {tr(vertices.length === 1 ? 'vertexSingular' : 'vertices', lang)}</span></div><div className="draw-actions"><button className="button secondary small-button" disabled={!vertices.length} onClick={() => setVertices(previous => previous.slice(0, -1))}>{tr('undo', lang)}</button><button className="button primary small-button" disabled={vertices.length < 3} onClick={finishDrawing}>{tr('finish', lang)}<Icon name="check" size={15} /></button></div><button className="text-button center-vertex" onClick={() => map.current && mapClick(map.current.center())}>{tr('addCenter', lang)}</button></> : <><label className="rectangle-input">{tr('rectangleArea', lang)}<input type="number" value={rectangleInput} min={.1} max={100} step={.1} required aria-invalid={!rectangleValid} onChange={event => {
          setRectangleInput(event.target.value)
          const valid = event.currentTarget.validity.valid && Number.isFinite(event.currentTarget.valueAsNumber)
          setRectangleValid(valid)
          if (valid) { setRectangleHa(event.currentTarget.valueAsNumber); if (notice === 'invalidRectangle') setNotice(null) }
          else setNotice('invalidRectangle')
        }} />ha</label><button className="button primary small-button wide" disabled={!rectangleValid} onClick={() => map.current && placeRectangle(map.current.center())}>{tr('placeCenter', lang)}<Icon name="pin" size={15} /></button></>}<button className="draw-cancel icon-button" aria-label={tr('cancel', lang)} onClick={() => { setMode('none'); setVertices([]); setNotice(null) }}><Icon name="close" size={14} /></button></div>}
        {mode === 'edit' && site && <div className="vertex-editor">{blockMessage && <p className="block-message inline-block-message" role="status">{blockMessage[lang]}</p>}<p className="small">{tr('editHint', lang)}</p>
          {site.polygon.geometry.coordinates[0].slice(0, -1).map((position, index, list) => <div className="vertex-row" key={`${index}-${position.join(',')}`}>
            <span className="mono">{index + 1}</span>
            {position.map((coordinate, axis) => <CoordinateField key={axis} coordinate={coordinate} axis={axis} lang={lang} label={`${tr('vertex', lang)} ${index + 1} ${tr(axis ? 'latitude' : 'longitude', lang)}`} onCommit={value => { const changed = [...position]; changed[axis] = value; editVertex(index, changed) }} />)}
            <button className="icon-button" aria-label={`${tr('remove', lang)} ${tr('vertex', lang)} ${index + 1}`} disabled={list.length <= 3} onClick={() => editVertex(index, null)}><Icon name="close" size={13} /></button>
          </div>)}
          <button className="button secondary small-button wide" onClick={() => setMode('none')}>{tr('close', lang)}</button>
        </div>}
        {site && !result && !loading && mode === 'none' && <div className="site-ready-chip"><Icon name="site" /><span><b>{(area(site.polygon) / 10000).toFixed(2)} ha</b><small>{tr('siteArea', lang)}</small></span><button className="button primary small-button" onClick={() => runEvaluation(site)}>{tr('evaluate', lang)}<Icon name="arrow" size={14} /></button></div>}
        {power && power.state !== 'bundled' && <div className="power-coverage-notice"><Icon name="info" size={14} /><span>{power.reason?.[lang] ?? tr('dataFailed', lang)}{site && external && power.state !== 'live' && <button className="text-button" disabled={loading || evidence?.pending?.includes('power')} onClick={() => void runEvaluation(site, undefined, true)}>{tr('retry', lang)}</button>}</span></div>}
        {(evidence?.pending?.includes('power') || loading && external && site?.id.startsWith('parcel-') && power?.state !== 'bundled') && <div className="live-osm-loading" role="status">{tr('liveOsmLoading', lang)}</div>}
        {capturing && <div className="capture-status" role="status">{tr('snapshotLoading', lang)}</div>}
        </div>
      </div>
{site && <EvaluationPanel records={inquiryRecords} items={inquiryItems} external={external} needsLotCounts={ids.includes('lots') && !inquiryRecords.lots?.lots} pending={pending} inquiryProgress={progress} inquiries={target => site && result && <Suspense fallback={<p>{tr('loadingView', lang)}</p>}><Inquiries onMapUpdate={setLiveMapUpdate} target={target} key={site.id} site={site} result={result} assumptions={assumptions} records={inquiryRecords} saved={saved} lang={lang} data={municipal.data} sourceError={municipal.error} voiceService={voice.service} probeVoice={voice.probe} onSupplyDate={supplyDate => setAssumptions(current => ({ ...current, supplyDate }))} onChange={updateInquiry} /></Suspense>} layoutTools={site?.ocean ? undefined : <><Suspense fallback={<p>{tr('loadingView', lang)}</p>}><FacilityEditor values={assumptions} onChange={changeFacility} lang={lang} result={result} /></Suspense>{layoutTools}</>} site={site} result={result} assumptions={assumptions} lang={lang} loading={loading} stages={stages} boundaryEdited={boundaryEdited} drawing={mode !== 'none'} capturing={capturing} onRename={name => site && setSite({ ...site, name: text(name, name) })} onEvaluate={() => site && void runEvaluation(site)} onSample={() => chooseSample(SAMPLES[0])} onSave={save} onReport={() => void openReport()} onDraft={() => void openReport('draft')} onFlood={() => { setDrawerOpen(true); setLeftTab('layers'); setLayers(previous => ({ ...previous, flood: true })); map.current?.focus() }} onAssumptions={() => setModal('assumptions')} />}
    </div>
    <Suspense fallback={<div className="capture-status" role="status">{tr('loadingView', lang)}</div>}>
    {modal === 'assumptions' && <AssumptionsEditor values={assumptions} result={result} onChange={setAssumptions} onClose={() => setModal(null)} lang={lang} />}
    {modal === 'compare' && <RecoveryBoundary lang={lang} onClose={() => setModal(null)}><Comparison saved={saved} onOpen={openSaved} onRemove={id => { persist(saved.filter(s => s.site.id !== id)) }} onClose={() => setModal(null)} lang={lang} /></RecoveryBoundary>}
    {modal === 'seabed' && site && result && <Modal title={lang === 'ja' ? `海底3Dビュー · ${site.name.ja}` : `Seabed 3D · ${site.name.en}`} lang={lang} className="seabed-dialog" onClose={() => setModal(null)}><Suspense fallback={<div className="seabed-status">…</div>}><SeabedView site={site} evaluation={result} lang={lang} /></Suspense></Modal>}
    {modal === 'report' && site && result && <Report inquiries={inquiryRecords} municipal={municipal.data} site={site} result={result} evidence={evidence} assumptions={assumptions} onChange={setAssumptions} snapshot={snapshot} lang={lang} initialTab={reportTab} external={external} onClose={() => setModal(null)} />}
    {modal === 'answers' && <AnswerLog saved={saved} lang={lang} onClose={() => setModal(null)} />}
    </Suspense>
    {modal === 'sources' && <Modal title={tr('dataSources', lang)} lang={lang} onClose={() => setModal(null)} className="sources-dialog"><div className="dialog-content"><p>{tr('evidenceLed', lang)}</p><LotSource lang={lang} /><div className="source-links">{dataLinks.map(link => <a key={link.href} href={link.href} target="_blank" rel="noreferrer"><Icon name="report" />{tr(link.label, lang)}<Icon name="arrow" size={15} /></a>)}</div>
      {evidence && <div className="evidence-ledger">{Object.entries(evidence.hazards).map(([key, stats]) => <details key={key}><summary>{tr(key as 'flood' | 'surge' | 'tsunami' | 'debris' | 'steep' | 'landslip', lang)} · <span className="mono">{stats.known}/{stats.total}</span> · {tr(stats.state === 'ok' ? 'available' : stats.state === 'partial' ? 'partialData' : stats.state === 'outside' ? 'unpublished' : 'dataFailed', lang)}</summary>{stats.urls.map(url => <a key={url} href={url} target="_blank" rel="noreferrer">{url}</a>)}<p className="mono small">{jstDate(stats.retrievedAt, lang)} JST</p></details>)}</div>}
      <p className="small muted">{tr('disclaimer', lang)}</p><details className="local-data-controls"><summary>{tr('localData', lang)}</summary><p>{tr('clearDataWarning', lang)}</p>{confirmClear ? <button className="button secondary" onClick={() => {
        try { clearLocalSiteData(); setSaved([]); setConfirmClear(false); setNotice('dataCleared') }
        catch { setNotice('saveFailed') }
      }}>{tr('confirmClearData', lang)}</button> : <button className="button secondary" onClick={() => setConfirmClear(true)}>{tr('clearData', lang)}</button>}</details></div></Modal>}
  </main>
}
