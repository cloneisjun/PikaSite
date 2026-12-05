import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { centroid } from '@turf/turf'
import type { Position } from 'geojson'
import type { Evaluation, Lang, Site } from '../types'
import { BATHY_CATALOG, BATHY_SOURCE, BATHY_SOURCE_RES_M, bathyGrid, seawaterPressure } from '../bathymetry'
import type { BathyGrid } from '../bathymetry'
import { OCEAN } from '../engine/ocean'

const SIZE_KM = 16, N = 129
type Cell = { depth: number | null; slope: number | null; shoreKm: number | null; score: number | null }
type Candidate = { label: string; r: number; c: number; lonlat: Position } & Cell

const GOOD = new THREE.Color('#2fb37a'), MID = new THREE.Color('#e7b647'), BAD = new THREE.Color('#d0544a'), LAND = new THREE.Color('#b9a98a'), LAND_HIGH = new THREE.Color('#8c8a6a')

/** Suitability 0–1: depth band, flatness and distance to shore (each a ramp), combined by the weakest. */
export function suitability(depth: number, slope: number, shoreKm: number) {
  const d = depth < OCEAN.shallowFailM || depth > OCEAN.deepFailM ? 0
    : depth < OCEAN.minDepthM ? (depth - OCEAN.shallowFailM) / (OCEAN.minDepthM - OCEAN.shallowFailM)
      : depth > OCEAN.maxDepthM ? (OCEAN.deepFailM - depth) / (OCEAN.deepFailM - OCEAN.maxDepthM) : 1
  const s = slope <= OCEAN.slopeOk ? 1 : slope >= OCEAN.slopeCaution ? 0 : (OCEAN.slopeCaution - slope) / (OCEAN.slopeCaution - OCEAN.slopeOk)
  const k = shoreKm <= 10 ? 1 : shoreKm >= 30 ? 0 : (30 - shoreKm) / 20
  return Math.min(d, s, k)
}

function analyse(grid: BathyGrid): Cell[] {
  const { n, cellM, elevation } = grid
  const shore = new Array<number>(n * n).fill(Infinity)
  const queue: number[] = []
  elevation.forEach((v, i) => { if (v !== null && v >= 0) { shore[i] = 0; queue.push(i) } })
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head], r = Math.floor(i / n), c = i % n
    for (const [dr, dc, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]) {
      const rr = r + dr, cc = c + dc
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue
      const j = rr * n + cc
      if (shore[i] + w < shore[j]) { shore[j] = shore[i] + w; queue.push(j) }
    }
  }
  return elevation.map((v, i) => {
    if (v === null || v >= 0) return { depth: null, slope: null, shoreKm: null, score: null }
    const r = Math.floor(i / n), c = i % n
    const at = (rr: number, cc: number) => elevation[Math.min(n - 1, Math.max(0, rr)) * n + Math.min(n - 1, Math.max(0, cc))] ?? v
    const gx = (at(r, c + 1) - at(r, c - 1)) / (2 * cellM), gy = (at(r + 1, c) - at(r - 1, c)) / (2 * cellM)
    const slope = Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI
    const shoreKm = Number.isFinite(shore[i]) ? shore[i] * cellM / 1000 : 30
    return { depth: -v, slope, shoreKm, score: suitability(-v, slope, shoreKm) }
  })
}

function pickCandidates(grid: BathyGrid, cells: Cell[]): Candidate[] {
  const order = cells.map((cell, i) => ({ cell, i })).filter(x => x.cell.score !== null && x.cell.score > 0 && (x.cell.shoreKm ?? 0) >= 1)
    // Ties at full score prefer Natick-like depth (≈36 m), then flatter, then nearer shore.
    .sort((a, b) => b.cell.score! - a.cell.score! || Math.abs(a.cell.depth! - 36) - Math.abs(b.cell.depth! - 36) || a.cell.slope! - b.cell.slope! || a.cell.shoreKm! - b.cell.shoreKm!)
  const out: Candidate[] = []
  for (const { cell, i } of order) {
    const r = Math.floor(i / grid.n), c = i % grid.n
    if (out.some(o => Math.hypot(o.r - r, o.c - c) * grid.cellM < 2500)) continue
    out.push({ ...cell, r, c, label: 'ABC'[out.length], lonlat: [grid.west + (grid.east - grid.west) * c / (grid.n - 1), grid.north - (grid.north - grid.south) * r / (grid.n - 1)] })
    if (out.length === 3) break
  }
  return out
}

function textSprite(text: string, color: string, background: string) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = '600 44px "Noto Sans JP", sans-serif'
  const w = Math.ceil(ctx.measureText(text).width * 1.15) + 48
  canvas.width = w; canvas.height = 72
  ctx.font = '600 44px "Noto Sans JP", sans-serif'
  ctx.fillStyle = background; ctx.beginPath(); ctx.roundRect(0, 0, w, 72, 14); ctx.fill()
  ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(text, 20, 38)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false }))
  sprite.scale.set(w / 72 * .36, .36, 1)
  sprite.renderOrder = 10
  return sprite
}

export function SeabedView({ site, evaluation, lang }: { site: Site; evaluation: Evaluation; lang: Lang }) {
  const ja = lang === 'ja'
  const host = useRef<HTMLDivElement>(null)
  const [grid, setGrid] = useState<BathyGrid | null>(null)
  const [failed, setFailed] = useState(false)
  const [exaggeration, setExaggeration] = useState(25)
  const [water, setWater] = useState(true)
  const [mode, setMode] = useState<'suit' | 'depth'>('suit')
  const [picked, setPicked] = useState<(Cell & { label?: string }) | null>(null)
  const focus = useRef<(c: Candidate) => void>(() => {})
  const center = useMemo(() => centroid(site.polygon).geometry.coordinates, [site])

  useEffect(() => {
    let live = true
    bathyGrid(center, SIZE_KM, N).then(g => { if (!live) return; if (g.elevation.every(v => v === null)) setFailed(true); else setGrid(g) }).catch(() => live && setFailed(true))
    return () => { live = false }
  }, [center])
  const cells = useMemo(() => grid ? analyse(grid) : [], [grid])
  const candidates = useMemo(() => grid ? pickCandidates(grid, cells) : [], [grid, cells])

  useEffect(() => {
    const el = host.current
    if (!el || !grid) return
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.setSize(el.clientWidth, el.clientHeight)
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0b1d2b')
    scene.fog = new THREE.Fog('#0b1d2b', 22, 48)
    const camera = new THREE.PerspectiveCamera(42, el.clientWidth / el.clientHeight, .05, 200)
    camera.position.set(-7.5, 7.5, 11)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true; controls.maxPolarAngle = Math.PI * .49; controls.minDistance = 2; controls.maxDistance = 40
    scene.add(new THREE.HemisphereLight('#dfeefa', '#2b2418', 1.6))
    const sun = new THREE.DirectionalLight('#ffffff', 1.8); sun.position.set(-6, 10, 4); scene.add(sun)

    const { n } = grid
    const half = SIZE_KM / 2
    const toXZ = ([lon, lat]: Position) => [(lon - grid.west) / (grid.east - grid.west) * SIZE_KM - half, (grid.north - lat) / (grid.north - grid.south) * SIZE_KM - half]
    const elevAt = (x: number, z: number) => {
      const c = Math.round((x + half) / SIZE_KM * (n - 1)), r = Math.round((z + half) / SIZE_KM * (n - 1))
      return grid.elevation[Math.min(n - 1, Math.max(0, r)) * n + Math.min(n - 1, Math.max(0, c))] ?? 0
    }
    // Seabed is exaggerated for readability; land is only ×2 so hills do not hide the sea.
    const y = (elev: number) => elev / 1000 * (elev > 0 ? 2 : exaggeration)

    const geometry = new THREE.PlaneGeometry(SIZE_KM, SIZE_KM, n - 1, n - 1)
    geometry.rotateX(-Math.PI / 2)
    const colors = new Float32Array(n * n * 3)
    const position = geometry.attributes.position
    const tmp = new THREE.Color()
    for (let i = 0; i < n * n; i++) {
      const elev = grid.elevation[i] ?? 0
      position.setY(i, y(Math.max(-150, Math.min(elev, 600))))
      const cell = cells[i]
      if (cell.score === null) tmp.copy(LAND).lerp(LAND_HIGH, Math.min(1, Math.max(0, elev / 300)))
      else if (mode === 'depth') tmp.setHSL(.56, .6, .8 - Math.min(cell.depth!, 80) / 80 * .6)
      else tmp.copy(cell.score! >= .99 ? GOOD : cell.score! > 0 ? MID.clone().lerp(GOOD, cell.score!) : BAD)
      colors.set([tmp.r, tmp.g, tmp.b], i * 3)
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    const terrain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, flatShading: false, side: THREE.DoubleSide }))
    scene.add(terrain)
    const grid3 = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.PlaneGeometry(SIZE_KM, SIZE_KM, 16, 16).rotateX(-Math.PI / 2)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .06 }))
    grid3.position.y = .002; scene.add(grid3)

    if (water) {
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(SIZE_KM, SIZE_KM).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3a8fc7', transparent: true, opacity: .28, roughness: .2, metalness: .1, depthWrite: false }))
      sea.position.y = .001; scene.add(sea)
    }
    // Candidate parcel draped on the seabed, with the pod cluster.
    const ring = site.polygon.geometry.coordinates[0].map(toXZ)
    const outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring.map(([x, z]) => new THREE.Vector3(x, y(elevAt(x, z)) + .03, z))), new THREE.LineBasicMaterial({ color: '#f0b43c', linewidth: 2 }))
    scene.add(outline)
    const [sx, sz] = toXZ(center)
    const seabedY = y(elevAt(sx, sz))
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, Math.abs(seabedY) + .6, 8), new THREE.MeshBasicMaterial({ color: '#f0b43c' }))
    pin.position.set(sx, seabedY + (Math.abs(seabedY) + .6) / 2, sz); scene.add(pin)
    const podMat = new THREE.MeshStandardMaterial({ color: '#f0b43c', emissive: '#6b4a0c' })
    for (let i = 0; i < 9; i++) {
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(.025, .09, 4, 8), podMat)
      pod.rotation.z = Math.PI / 2
      pod.position.set(sx + (i % 3 - 1) * .09, seabedY + .03, sz + (Math.floor(i / 3) - 1) * .07); scene.add(pod)
    }
    const siteLabel = textSprite(ja ? `候補区画（ポッド${evaluation.ocean?.pods ?? 0}基）` : `Parcel (${evaluation.ocean?.pods ?? 0} pods)`, '#2a1c02', '#f6cf5b')
    siteLabel.position.set(sx, .9, sz); scene.add(siteLabel)
    // Subsea cable → landing → substation.
    const landing = evaluation.ocean?.landing?.coordinates, sub = evaluation.nearestSupply?.coordinates
    if (landing && sub) {
      const pts = [[sx, sz], toXZ(landing), toXZ(sub)].map(([x, z]) => new THREE.Vector3(x, y(Math.max(elevAt(x, z), -400)) + .02, z))
      const curve = new THREE.CatmullRomCurve3([pts[0], pts[0].clone().lerp(pts[1], .5).setY(Math.min(pts[0].y, pts[1].y) + .01), pts[1], pts[2]])
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, .018, 6), new THREE.MeshBasicMaterial({ color: '#ff9f43' })))
      const subLabel = textSprite(ja ? '変電所' : 'Substation', '#ffffff', '#7a4a12'); subLabel.position.copy(pts[2]).setY(pts[2].y + .45); scene.add(subLabel)
      const landLabel = textSprite(ja ? '陸揚げ' : 'Landing', '#ffffff', '#7a4a12'); landLabel.position.copy(pts[1]).setY(pts[1].y + .45); scene.add(landLabel)
    }
    for (const cand of candidates) {
      const [x, z] = toXZ(cand.lonlat)
      const yy = y(-(cand.depth ?? 0))
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, Math.abs(yy) + .5, 8), new THREE.MeshBasicMaterial({ color: '#7cf0b8' }))
      stem.position.set(x, yy + (Math.abs(yy) + .5) / 2, z); scene.add(stem)
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(.22, .3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7cf0b8', side: THREE.DoubleSide }))
      ringMesh.position.set(x, yy + .02, z); scene.add(ringMesh)
      const label = textSprite(`${cand.label} · ${cand.depth!.toFixed(0)}m`, '#062a1a', '#7cf0b8'); label.position.set(x, .75, z); scene.add(label)
    }
    const north = textSprite(ja ? '北 ↑' : 'N ↑', '#d8e6ee', '#0b1d2bcc'); north.position.set(0, .3, -half - .4); scene.add(north)

    const marker = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 16), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
    marker.visible = false; scene.add(marker)
    const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2()
    let down = [0, 0]
    const onDown = (e: PointerEvent) => { down = [e.clientX, e.clientY] }
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return
      const rect = renderer.domElement.getBoundingClientRect()
      mouse.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1)
      raycaster.setFromCamera(mouse, camera)
      const hit = raycaster.intersectObject(terrain)[0]
      if (!hit) return
      const c = Math.round((hit.point.x + half) / SIZE_KM * (n - 1)), r = Math.round((hit.point.z + half) / SIZE_KM * (n - 1))
      marker.position.copy(hit.point); marker.visible = true
      setPicked(cells[r * n + c])
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)
    focus.current = cand => {
      const [x, z] = toXZ(cand.lonlat)
      controls.target.set(x, y(-(cand.depth ?? 0)), z)
      camera.position.set(x - 4.5, 5.5, z - 7)
      setPicked(cand)
    }
    controls.target.set(0, -.4, 0)
    camera.position.set(-6, 12, -15)
    let frame = 0
    const loop = () => { controls.update(); renderer.render(scene, camera); frame = requestAnimationFrame(loop) }
    loop()
    const resize = new ResizeObserver(() => { renderer.setSize(el.clientWidth, el.clientHeight); camera.aspect = el.clientWidth / el.clientHeight; camera.updateProjectionMatrix() })
    resize.observe(el)
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); controls.dispose()
      renderer.domElement.removeEventListener('pointerdown', onDown); renderer.domElement.removeEventListener('pointerup', onUp)
      scene.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Sprite) { o.geometry?.dispose(); const m = o.material as THREE.Material & { map?: THREE.Texture }; m.map?.dispose(); m.dispose() } })
      renderer.dispose(); el.removeChild(renderer.domElement)
    }
  }, [grid, cells, candidates, exaggeration, water, mode, site, evaluation, center, ja])

  const fmt = (cell: Cell | null) => cell?.depth == null ? null : {
    depth: `${cell.depth.toFixed(0)} m`, slope: `${cell.slope!.toFixed(1)}°`, shore: `${cell.shoreKm!.toFixed(1)} km`,
    pressure: `${seawaterPressure(cell.depth).atm.toFixed(1)} ${ja ? '気圧' : 'atm'}`, score: `${Math.round(cell.score! * 100)}`,
  }
  const info = fmt(picked)
  return <div className="seabed">
    <div className="seabed-canvas" ref={host} data-testid="seabed-canvas">
      {!grid && <div className="seabed-status" role="status">{failed ? (ja ? '海底地形データを取得できません（外部の公開サービスをONにしてください）' : 'Bathymetry unavailable (enable external public services)') : (ja ? '海底地形を読み込み中…' : 'Loading bathymetry…')}</div>}
      <p className="seabed-hint">{ja ? 'ドラッグで回転 · 右ドラッグで移動 · スクロールで拡大 · 海底をクリックすると水深と水圧' : 'Drag to orbit · right-drag to pan · scroll to zoom · click the seabed for depth and pressure'}</p>
    </div>
    <aside className="seabed-panel">
      <div className="seabed-legend">
        <div className="seabed-toggle" role="group" aria-label={ja ? '色分け' : 'Colour by'}>
          <button aria-pressed={mode === 'suit'} onClick={() => setMode('suit')}>{ja ? '適地' : 'Suitability'}</button>
          <button aria-pressed={mode === 'depth'} onClick={() => setMode('depth')}>{ja ? '水深' : 'Depth'}</button>
        </div>
        {mode === 'suit' ? <ul>
          <li><i style={{ background: '#2fb37a' }} />{ja ? `適地：水深${OCEAN.minDepthM}〜${OCEAN.maxDepthM}m・傾斜${OCEAN.slopeOk}°以下・岸から10km以内` : `Good: ${OCEAN.minDepthM}–${OCEAN.maxDepthM} m, ≤${OCEAN.slopeOk}°, ≤10 km from shore`}</li>
          <li><i style={{ background: '#e7b647' }} />{ja ? '条件つき（浅め・深め・やや傾斜）' : 'Conditional (shallow, deep or sloping)'}</li>
          <li><i style={{ background: '#d0544a' }} />{ja ? `不適：${OCEAN.shallowFailM}m未満・${OCEAN.deepFailM}m超・${OCEAN.slopeCaution}°超` : `Unsuitable: <${OCEAN.shallowFailM} m, >${OCEAN.deepFailM} m or >${OCEAN.slopeCaution}°`}</li>
          <li><i style={{ background: '#b9a98a' }} />{ja ? '陸地' : 'Land'}</li>
        </ul> : <p className="small">{ja ? '明るいほど浅く、暗いほど深い（0 m → 80 m以上）' : 'Lighter is shallower, darker is deeper (0 m → 80 m+)'}</p>}
        <label className="seabed-slider">{ja ? '高さの強調' : 'Vertical exaggeration'} <b className="mono">×{exaggeration}</b><input type="range" min={5} max={60} step={5} value={exaggeration} onChange={e => setExaggeration(Number(e.target.value))} /></label>
        <label className="seabed-check"><input type="checkbox" checked={water} onChange={e => setWater(e.target.checked)} />{ja ? '水面を表示' : 'Show sea surface'}</label>
      </div>
      <h3>{ja ? '平らで置きやすい地点（自動検出）' : 'Flat, easy-to-reach spots (auto)'}</h3>
      {candidates.length ? <ol className="seabed-candidates">{candidates.map(c => { const f = fmt(c)!; return <li key={c.label}><button onClick={() => focus.current(c)}>
        <span className="cand-badge">{c.label}</span><span><b>{ja ? '水深' : 'Depth'} {f.depth}</b><small>{ja ? '傾斜' : 'Slope'} {f.slope} · {ja ? '岸まで' : 'Shore'} {f.shore} · {f.pressure}</small></span><strong className="mono">{f.score}</strong></button></li> })}</ol>
        : grid && <p className="small">{ja ? 'この範囲に条件を満たす地点はありません。' : 'No spot in this area meets the criteria.'}</p>}
      <div className="seabed-info" aria-live="polite">{info ? <dl>
        <div><dt>{ja ? '水深' : 'Depth'}</dt><dd className="mono">{info.depth}</dd></div><div><dt>{ja ? '水圧' : 'Pressure'}</dt><dd className="mono">{info.pressure}</dd></div>
        <div><dt>{ja ? '傾斜' : 'Slope'}</dt><dd className="mono">{info.slope}</dd></div><div><dt>{ja ? '岸まで' : 'To shore'}</dt><dd className="mono">{info.shore}</dd></div>
        <div><dt>{ja ? '適地スコア' : 'Score'}</dt><dd className="mono">{info.score}/100</dd></div></dl> : <p className="small">{ja ? '海底をクリックすると、その地点の水深・水圧・傾斜が出ます。' : 'Click the seabed to read depth, pressure and slope.'}</p>}</div>
      <p className="small muted">{ja ? `表示範囲 ${SIZE_KM}km四方。元データは約${BATHY_SOURCE_RES_M / 1000}km格子の全球海底地形（${BATHY_SOURCE}）を補間したもので、岸近くの浅場や細かな岩は正確ではありません。既存の海底ケーブル・漁業権・航路は未表示（海しる接続後に追加）。` : `${SIZE_KM} km square. Interpolated from ~${BATHY_SOURCE_RES_M / 1000} km global bathymetry (${BATHY_SOURCE}); nearshore shallows and small rocks are not accurate. Existing cables, fishing rights and lanes are not shown yet (after MSIL).`} <a href={BATHY_CATALOG} target="_blank" rel="noreferrer">{ja ? '出典' : 'Source'} ↗</a></p>
    </aside>
  </div>
}
