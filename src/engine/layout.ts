import { area, booleanWithin, buffer, distance, polygon } from '@turf/turf'
import type { Feature, Polygon, Position } from 'geojson'
import type { Assumptions, LayoutProperties, TestFit, UtilityArea } from '../types'
import { text } from '../types'
import { orientedBounds, scaleParcel } from './geometry'
import { SCREENING } from '../config'

const ROLES: Record<LayoutProperties['role'], Pick<LayoutProperties, 'discipline' | 'color'>> = {
  hall: { discipline: 'building', color: '#80aaa8' },
  substation: { discipline: 'power', color: '#dcad65' },
  generator: { discipline: 'power', color: '#c6a575' },
  cooling: { discipline: 'cooling', color: '#7faac7' },
  admin: { discipline: 'building', color: '#b5c6c7' },
  road: { discipline: 'access', color: '#70818b' },
}

export function receivingVoltageMin(supplyKw: number): number {
  return supplyKw <= 0 ? 0 : supplyKw < 2000 ? 6600 : supplyKw < 10000 ? 22000 : supplyKw < 50000 ? 66000 : 154000
}

export function indicativeVoltage(supplyKw: number): string {
  const minimum = receivingVoltageMin(supplyKw)
  return minimum === 0 ? '—' : minimum === 6600 ? '6.6 kV' : minimum === 22000 ? '22 / 33 kV' : minimum === 66000 ? '66 / 77 kV' : '154 kV'
}

export function receivingVoltages(supplyKw: number, utilityArea?: UtilityArea): number[] {
  const minimum = receivingVoltageMin(supplyKw)
  if (!minimum) return []
  if (minimum === 6600) return [6600]
  if (minimum === 22000) return [22000, 33000, 20000]
  if (minimum === 66000) return utilityArea === 'kansai' || utilityArea === 'chubu' ? [77000] : [66000, 77000]
  return utilityArea === 'hokkaido' ? [187000] : utilityArea === 'kyushu' ? [110000, 220000] : [154000]
}

function yardGrid(yard: Feature<Polygon>, unitArea: number, reservedArea = 0) {
  const [a, b, , d] = yard.geometry.coordinates[0]
  const width = distance(a, b, { units: 'meters' })
  const depth = distance(a, d, { units: 'meters' })
  const usableDepth = Math.max(0, depth - reservedArea / width)
  const sides = [Math.sqrt(unitArea * 2), Math.sqrt(unitArea / 2)]
  const options = [sides, [...sides].reverse()].map(([w, h]) => ({ w, h, columns: Math.floor((width + 1e-6) / w), rows: Math.floor((usableDepth + 1e-6) / h) }))
  const { w, h, columns, rows } = options.sort((a, b) => b.columns * b.rows - a.columns * a.rows)[0]
  return { a, b, d, width, depth, w, h, columns, count: Math.max(0, Math.min(columns * rows, Math.floor((area(yard) - reservedArea + 1e-6) / unitArea))) }
}

export function equipmentEnvelopes(yard: Feature<Polygon>, unitArea: number, reservedArea = 0): Feature<Polygon>[] {
  const { a, b, d, width, depth, w, h, columns, count } = yardGrid(yard, unitArea, reservedArea)
  const at = (u: number, v: number) => [a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v]
  return Array.from({ length: count }, (_, i) => {
    const x = i % columns * w / width, y = Math.floor(i / columns) * h / depth
    return polygon([[at(x, y), at(x + w / width, y), at(x + w / width, y + h / depth), at(x, y + h / depth), at(x, y)]])
  })
}

function pack(site: Feature<Polygon>, assumptions: Assumptions, officialCoverage?: number, far?: number): TestFit {
  const a = assumptions
  const heights: Record<LayoutProperties['role'], number> = {
    hall: a.floors * a.floorHeightM, substation: a.substationHeightM, generator: a.generatorHeightM,
    cooling: a.coolingHeightM, admin: a.adminHeightM, road: a.roadSurfaceM,
  }
  const siteArea = area(site)
  const { angle: bestAngle, ring, projection } = orientedBounds(site)
  const rotate = (p: Position, angle: number): [number, number] => [p[0] * Math.cos(angle) - p[1] * Math.sin(angle), p[0] * Math.sin(angle) + p[1] * Math.cos(angle)]
  const inner = a.setbackM === 0 ? site : buffer(site, -a.setbackM, { units: 'meters', steps: 4 })
  const base: TestFit = {
    features: { type: 'FeatureCollection', features: [] }, hallFootprintM2: 0, floorAreaM2: 0, footprintM2: 0, innerAreaM2: inner ? area(inner) : 0,
    itMw: 0, mva: 0, supplyKw: 0, voltage: indicativeVoltage(0), transformers: 0, generators: 0,
    requiredAreaM2: null, requiredParcel: null, rackPotentialMw: 0, equipmentLimitMw: 0,
    targetFits: false, angle: bestAngle, reason: text('12枠の等面積配置と5枠の小規模配置では、道路で全棟を接続した設備一式を確認できません。セットバック・容積率・設備面積を含む概念探索の限界で、物理的・法的な開発不可の証明ではありません。', 'Neither the 12-slot grid nor compact five-module concept found a road-served full-plant layout within setbacks, FAR and plant-area assumptions. This is a concept-search limit, not proof of physical or legal impossibility.'),
  }
  if (!inner || area(inner) < 100) return base
  const rotated = ring.map(p => rotate(p, bestAngle))
  const xmin = Math.min(...rotated.map(p => p[0])) + a.setbackM
  const xmax = Math.max(...rotated.map(p => p[0])) - a.setbackM
  const ymin = Math.min(...rotated.map(p => p[1])) + a.setbackM
  const ymax = Math.max(...rotated.map(p => p[1])) - a.setbackM
  const allowedFootprint = Math.min(siteArea * (officialCoverage ?? a.coverage) / 100, area(inner))
  type Box = { x: number; y: number; w: number; h: number }
  const boxes = new WeakMap<Feature<Polygon>, Box>()
  const makeRectangle = (x: number, y: number, w: number, h: number): Feature<Polygon> => {
    const feature = polygon([[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]].map(p => projection.toLonLat(rotate(p, -bestAngle)))])
    boxes.set(feature, { x, y, w, h })
    return feature
  }
  const touches = (left: Feature<Polygon>, right: Feature<Polygon>) => {
    const p = boxes.get(left)!, q = boxes.get(right)!
    const overlapX = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)
    const overlapY = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y)
    return overlapX >= -.001 && overlapY >= a.roadWidthM / 2 || overlapY >= -.001 && overlapX >= a.roadWidthM / 2
  }
  const served = (candidates: Feature<Polygon>[], candidateRoads: Feature<Polygon>[]) => {
    let best = { slots: [] as Feature<Polygon>[], roads: [] as Feature<Polygon>[] }
    const remaining = new Set(candidateRoads)
    while (remaining.size) {
      const connected = [remaining.values().next().value!]
      remaining.delete(connected[0])
      for (let i = 0; i < connected.length; i++) for (const road of remaining) {
        if (touches(connected[i], road)) { connected.push(road); remaining.delete(road) }
      }
      const accessible = candidates.filter(slot => connected.some(road => touches(slot, road)))
      if (accessible.length > best.slots.length) best = { slots: accessible, roads: connected }
    }
    return best
  }
  let slots: Feature<Polygon>[] = []
  let roads: Feature<Polygon>[] = []
  // Disconnected road fragments never justify occupied modules.
  for (const scale of [1, .8, .6, .4]) {
    const cellW = Math.min((xmax - xmin - 3 * a.roadWidthM) / 4, (ymax - ymin - 2 * a.roadWidthM) / (3 * .75), Math.sqrt(allowedFootprint / (12 * .75))) * scale * .985
    const cellH = cellW * .75
    if (cellW * cellH < SCREENING.hallMinFootprintM2) continue
    const startX = (xmin + xmax - (4 * cellW + 3 * a.roadWidthM)) / 2
    const startY = (ymin + ymax - (3 * cellH + 2 * a.roadWidthM)) / 2
    const candidates: Feature<Polygon>[] = []
    const candidateRoads: Feature<Polygon>[] = []
    for (let row = 0; row < 3; row++) {
      const spine = makeRectangle(startX + cellW, startY + row * (cellH + a.roadWidthM), a.roadWidthM, cellH)
      if (booleanWithin(spine, inner)) candidateRoads.push(spine)
      for (let col = 0; col < 4; col++) {
        const candidate = makeRectangle(startX + col * (cellW + a.roadWidthM), startY + row * (cellH + a.roadWidthM), cellW, cellH)
        if (booleanWithin(candidate, inner)) candidates.push(candidate)
      }
      if (row < 2) {
        const road = makeRectangle(startX, startY + row * (cellH + a.roadWidthM) + cellH, 4 * cellW + 3 * a.roadWidthM, a.roadWidthM)
        if (booleanWithin(road, inner)) candidateRoads.push(road)
      }
    }
    const accessible = served(candidates, candidateRoads)
    if (accessible.slots.length > slots.length) { slots = accessible.slots; roads = accessible.roads }
    if (slots.length === 12) break
  }
  let compact = false
  if (slots.length < 5) {
    for (const [swap, hallWidthShare] of [[false, .35], [true, .35], [false, .5], [true, .5]] as const) {
      const width = (swap ? ymax - ymin : xmax - xmin) * .985
      const height = (swap ? xmax - xmin : ymax - ymin) * .985
      const col = (width - a.roadWidthM) * hallWidthShare
      const yardWidth = width - a.roadWidthM - col
      const availableHeight = height - 2 * a.roadWidthM
      const hallHeight = Math.max(SCREENING.hallMinFootprintM2 * 1.001 / col, (height - a.roadWidthM) * a.hallShare / 100)
      if (col * hallHeight < SCREENING.hallMinFootprintM2 || col * (height - hallHeight - a.roadWidthM) < SCREENING.adminMinFootprintM2 || availableHeight <= 0) continue
      const rect = (x: number, y: number, w: number, h: number) => swap
        ? makeRectangle((xmin + xmax - height) / 2 + y, (ymin + ymax - width) / 2 + x, h, w)
        : makeRectangle((xmin + xmax - width) / 2 + x, (ymin + ymax - height) / 2 + y, w, h)
      const right = col + a.roadWidthM
      const receivingH = availableHeight * .55, generatorH = availableHeight * .25, coolingH = availableHeight * .2
      const candidates = [
        rect(0, 0, col, hallHeight), rect(right, 0, yardWidth, receivingH),
        rect(right, receivingH + a.roadWidthM, yardWidth, generatorH),
        rect(right, receivingH + generatorH + 2 * a.roadWidthM, yardWidth, coolingH),
        rect(0, hallHeight + a.roadWidthM, col, height - hallHeight - a.roadWidthM),
      ]
      const candidateRoads = [
        rect(col, 0, a.roadWidthM, height), rect(0, hallHeight, col, a.roadWidthM),
        rect(right, receivingH, yardWidth, a.roadWidthM), rect(right, receivingH + generatorH + a.roadWidthM, yardWidth, a.roadWidthM),
      ]
      if (candidates.reduce((sum, f) => sum + area(f), 0) > allowedFootprint || ![...candidates, ...candidateRoads].every(f => booleanWithin(f, inner))) continue
      slots = candidates; roads = candidateRoads; compact = true; break
    }
  }
  if (slots.length < 5) return base
  const features: TestFit['features'] = { type: 'FeatureCollection', features: [] }
  const halls = compact ? 1 : Math.max(1, Math.min(slots.length - 4, Math.floor(slots.length * a.hallShare / 100)))
  const services: LayoutProperties['role'][] = ['substation', 'generator', 'cooling', 'admin']
  slots.forEach((slot, index) => {
    const role = index < halls ? 'hall' : services[(index - halls) % services.length]
    features.features.push({ ...slot, properties: { id: `${role}-${index}`, role, ...ROLES[role], height: heights[role] } })
  })
  roads.forEach((road, index) => features.features.push({ ...road, properties: { id: `road-${index}`, role: 'road', ...ROLES.road, height: heights.road } }))
  const rawHallFootprint = features.features.filter(f => f.properties.role === 'hall').reduce((sum, f) => sum + area(f), 0)
  const adminFloorArea = features.features.filter(f => f.properties.role === 'admin').reduce((sum, f) => sum + area(f), 0)
  const floorBudget = far !== undefined ? Math.max(0, siteArea * far / 100 - adminFloorArea) : Infinity
  const mwPerFloorM2 = a.whiteSpace / 100 / a.rackAreaM2 * a.rackKw / 1000
  const hallCoreArea = halls * a.floors * SCREENING.hallCoreM2PerFloor
  const availableHallFloor = Math.min(rawHallFootprint * a.floors, floorBudget)
  if (availableHallFloor < halls * a.floors * SCREENING.hallMinFootprintM2) return base
  const rackPotentialMw = Math.max(0, availableHallFloor - hallCoreArea) * mwPerFloorM2
  const yardArea = (role: LayoutProperties['role']) => features.features.filter(f => f.properties.role === role).reduce((sum, f) => sum + area(f), 0)
  const yards = (role: LayoutProperties['role']) => features.features.filter(f => f.properties.role === role)
  const generatorSlots = yards('generator').map(yard => yardGrid(yard, a.generatorAreaM2).count)
  const transformerSlots = (receivingMw: number) => yards('substation').map(yard =>
    yardGrid(yard, a.transformerAreaM2, receivingMw * a.switchgearM2PerMw * area(yard) / yardArea('substation')).count)
  const accommodated = (it: number) => {
    const receivingMw = it * a.pue
    const transformers = Math.ceil(receivingMw / a.powerFactor / a.transformerMva) + 1
    const generators = Math.ceil(receivingMw / a.generatorMw) + 1
    return transformers <= transformerSlots(receivingMw).reduce((sum, count) => sum + count, 0)
      && generators <= generatorSlots.reduce((sum, count) => sum + count, 0)
      && receivingMw * a.coolingM2PerMw <= yardArea('cooling')
  }
  let low = 0, high = rackPotentialMw
  for (let i = 0; i < 45; i++) {
    const mid = (low + high) / 2
    if (accommodated(mid)) low = mid
    else high = mid
  }
  if (low < .001) return { ...base, features: { type: 'FeatureCollection', features: [] } }
  const itMw = Math.floor(low * 1e6) / 1e6
  // Keep viable envelopes instead of shrinking high-density halls into micro-towers.
  const floorAreaM2 = availableHallFloor
  const hallScale = Math.sqrt(availableHallFloor / (rawHallFootprint * a.floors))
  const driveways: Feature<Polygon>[] = []
  features.features = features.features.map(f => {
    if (f.properties.role !== 'hall' || hallScale >= 1 - 1e-9) return f
    const slot = slots.find(slot => slot.geometry === f.geometry)!
    const box = boxes.get(slot)!
    const w = box.w * hallScale, h = box.h * hallScale
    const x = box.x + (box.w - w) / 2, y = box.y + (box.h - h) / 2
    const road = roads.find(road => touches(slot, road))!
    const r = boxes.get(road)!
    if (Math.abs(r.x + r.w - box.x) < .001) driveways.push(makeRectangle(box.x, y + (h - a.roadWidthM) / 2, x - box.x, a.roadWidthM))
    else if (Math.abs(box.x + box.w - r.x) < .001) driveways.push(makeRectangle(x + w, y + (h - a.roadWidthM) / 2, r.x - x - w, a.roadWidthM))
    else if (Math.abs(r.y + r.h - box.y) < .001) driveways.push(makeRectangle(x + (w - a.roadWidthM) / 2, box.y, a.roadWidthM, y - box.y))
    else driveways.push(makeRectangle(x + (w - a.roadWidthM) / 2, y + h, a.roadWidthM, r.y - y - h))
    return { ...makeRectangle(x, y, w, h), properties: f.properties }
  })
  driveways.forEach((road, index) => features.features.push({ ...road, properties: { id: `driveway-${index}`, role: 'road', ...ROLES.road, height: heights.road } }))
  const hallFootprintM2 = features.features.filter(f => f.properties.role === 'hall').reduce((sum, f) => sum + area(f), 0)
  const mva = itMw * a.pue / a.powerFactor
  for (const role of ['generator', 'substation'] as const) {
    const capacities = role === 'generator' ? generatorSlots : transformerSlots(itMw * a.pue)
    let remaining = role === 'generator' ? Math.ceil(itMw * a.pue / a.generatorMw) + 1 : Math.ceil(mva / a.transformerMva) + 1
    yards(role).forEach((yard, index) => {
      yard.properties.units = Math.min(capacities[index], remaining)
      remaining -= yard.properties.units
    })
  }
  return {
    ...base, reason: undefined, features, hallFootprintM2, floorAreaM2, rackPotentialMw, equipmentLimitMw: low,
    footprintM2: features.features.filter(f => f.properties.role !== 'road').reduce((sum, f) => sum + area(f), 0),
    itMw, mva, supplyKw: itMw * a.pue * 1000, voltage: indicativeVoltage(itMw * a.pue * 1000),
    transformers: mva > 0 ? Math.ceil(mva / a.transformerMva) + 1 : 0,
    generators: itMw > 0 ? Math.ceil(itMw * a.pue / a.generatorMw) + 1 : 0,
    targetFits: itMw >= a.targetMw,
  }
}

export function createTestFit(site: Feature<Polygon>, assumptions: Assumptions, officialCoverage?: number, far?: number): TestFit {
  const fit = pack(site, assumptions, officialCoverage, far)
  let low = 0
  let high = Math.max(1, Math.sqrt(assumptions.minAreaHa * 10000 / area(site)))
  const test = (scale: number) => {
    const parcel = scaleParcel(site, scale)
    return area(parcel) >= assumptions.minAreaHa * 10000 && pack(parcel, assumptions, officialCoverage, far).targetFits
  }
  let found = test(high)
  for (let i = 0; i < 24 && !found; i++) {
    low = high; high *= 1.4; found = test(high)
  }
  if (!found) return fit
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2
    if (test(mid)) high = mid
    else low = mid
  }
  const requiredParcel = scaleParcel(site, high)
  return { ...fit, requiredParcel, requiredAreaM2: area(requiredParcel) }
}
