import { UTILITIES } from './data/utilitySources'
import type { Lang, SavedSite } from './types'
import { ASSUMPTION_FIELDS, DEFAULTS, WEIGHTS } from './config'
import { polygonFromVertices } from './engine/geometry'
import { capCategoryScore } from './engine/evaluate'
import { isCallRecord, isComparison } from './engine/inquiryAnswers'

const KEY = 'sitecheck:shortlist:v1'
const EXTERNAL_KEY = 'sitecheck:external-services:v1'
const LANGUAGE_KEY = 'sitecheck:language:v1'
export function readLanguage(): { lang: Lang; error: boolean } {
  try {
    const raw = localStorage.getItem(LANGUAGE_KEY)
    if (raw !== null && raw !== 'ja' && raw !== 'en') throw new Error('Invalid language preference')
    return { lang: raw === 'en' ? 'en' : 'ja', error: false }
  } catch { return { lang: 'ja', error: true } }
}
export function writeLanguage(lang: Lang) { localStorage.setItem(LANGUAGE_KEY, lang) }
export function readExternalServices(): { enabled: boolean; error: boolean } {
  try {
    const raw = localStorage.getItem(EXTERNAL_KEY)
    if (raw !== null && raw !== 'true' && raw !== 'false') throw new Error('Invalid external services preference')
    return { enabled: raw !== 'false', error: false }
  } catch {
    return { enabled: false, error: true }
  }
}
export function writeExternalServices(enabled: boolean) {
  localStorage.setItem(EXTERNAL_KEY, String(enabled))
}
export function clearLocalSiteData() {
  const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
  for (const key of keys) if (key === KEY || key?.startsWith(`${KEY}:recovery`)) localStorage.removeItem(key)
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const isText = (value: unknown) => isRecord(value) && typeof value.ja === 'string' && typeof value.en === 'string'
const isDate = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value))
const isVerdict = (value: unknown) => ['pass', 'caution', 'fail', 'unknown'].includes(String(value))
function isPolygon(value: unknown): boolean {
  if (!isRecord(value) || value.type !== 'Feature' || !isRecord(value.geometry) || value.geometry.type !== 'Polygon' || !Array.isArray(value.geometry.coordinates)) return false
  const rings: unknown[] = value.geometry.coordinates
  if (rings.length === 0) return false
  return rings.every(ring => {
    if (!Array.isArray(ring) || ring.length < 4 || !ring.every(p => Array.isArray(p) && p.length === 2 && p.every(finite))) return false
    const points = ring as number[][]
    const first = points[0], last = points.at(-1)!
    return first[0] === last[0] && first[1] === last[1] && polygonFromVertices(points.slice(0, -1)) !== null
  })
}
function isMetric(value: unknown): boolean {
  return isRecord(value) && typeof value.id === 'string' && ['label', 'value', 'detail', 'source', 'formula'].every(key => isText(value[key]))
    && isVerdict(value.verdict) && typeof value.sourceUrl === 'string' && typeof value.retrievedAt === 'string'
    && ['measured', 'estimated', 'unknown'].includes(String(value.confidence))
    && (value.partial === undefined || typeof value.partial === 'boolean')
    && (value.knownFraction === undefined || finite(value.knownFraction) && value.knownFraction >= 0 && value.knownFraction <= 1)
    && (value.knownVerdict === undefined || isVerdict(value.knownVerdict))
    && (value.scored === undefined || typeof value.scored === 'boolean')
    && (value.decisive === undefined || typeof value.decisive === 'boolean')
    && (value.reportValue === undefined || isText(value.reportValue))
}
function isNearest(value: unknown): boolean {
  return value === null || isRecord(value) && typeof value.name === 'string' && typeof value.id === 'string'
    && finite(value.km) && value.km >= 0 && (value.voltage === null || finite(value.voltage))
    && Array.isArray(value.coordinates) && value.coordinates.length === 2 && value.coordinates.every(finite)
    && (value.operator === undefined || typeof value.operator === 'string')
    && (value.outsideGuide === undefined || typeof value.outsideGuide === 'boolean')
}
function isLayoutFeatures(value: unknown): boolean {
  return isRecord(value) && value.type === 'FeatureCollection' && Array.isArray(value.features)
    && value.features.every(f => isPolygon(f) && isRecord(f) && isRecord(f.properties)
      && typeof f.properties.id === 'string' && ['hall', 'substation', 'generator', 'cooling', 'admin', 'road', 'battery', 'fuel'].includes(String(f.properties.role))
      && ['all', 'power', 'cooling', 'building', 'civil', 'access'].includes(String(f.properties.discipline))
      && finite(f.properties.height) && f.properties.height >= 0 && typeof f.properties.color === 'string')
}
export function isSaved(value: unknown): value is SavedSite {
  if (!isRecord(value) || !isRecord(value.site) || !isRecord(value.evaluation) || !isRecord(value.assumptions)) return false
  const { site, evaluation, assumptions } = value
  const fit = evaluation.fit
  if (!isRecord(fit) || !isRecord(fit.features) || !Array.isArray(fit.features.features)) return false
  return typeof site.id === 'string' && isText(site.name) && isText(site.location) && isPolygon(site.polygon) && (site.boundaryBasis === undefined || isText(site.boundaryBasis))
    && (site.municipality === undefined || isText(site.municipality)) && (site.municipalityCode === undefined || typeof site.municipalityCode === 'string')
    && (site.localityVerified === undefined || typeof site.localityVerified === 'boolean')
    && (site.reverseLocality === undefined || typeof site.reverseLocality === 'string')
    && (site.utilityArea === undefined || Object.hasOwn(UTILITIES, String(site.utilityArea)))
    && ['score', 'completeness', 'hazardCompleteness', 'areaM2'].every(key => finite(evaluation[key]) && evaluation[key] >= 0)
    && isVerdict(evaluation.verdict) && isDate(evaluation.evaluatedAt) && isDate(value.savedAt)
    && Array.isArray(evaluation.knockouts) && evaluation.knockouts.every(value => isText(value) && isRecord(value) && (value.summary === undefined || isText(value.summary)))
    && Array.isArray(evaluation.evidenceWarnings) && evaluation.evidenceWarnings.every(value => isText(value) && isRecord(value) && (value.summary === undefined || isText(value.summary)))
    && Array.isArray(evaluation.categories) && Object.keys(WEIGHTS).every(id => evaluation.categories instanceof Array && evaluation.categories.some(c => isRecord(c) && c.id === id))
    && evaluation.categories.every(c => isRecord(c) && Object.hasOwn(WEIGHTS, String(c.id)) && finite(c.score) && finite(c.weight) && isVerdict(c.verdict) && Array.isArray(c.metrics) && c.metrics.every(isMetric))
    && ['nearest66', 'nearest154', 'nearestLine', 'nearestSupply', 'nearestDc'].every(key => isNearest(evaluation[key]))
    && ['hallFootprintM2', 'floorAreaM2', 'footprintM2', 'innerAreaM2', 'itMw', 'mva', 'supplyKw', 'transformers', 'generators', 'rackPotentialMw', 'equipmentLimitMw'].every(key => finite(fit[key]) && fit[key] >= 0)
    && finite(fit.angle) && typeof fit.voltage === 'string' && typeof fit.targetFits === 'boolean'
    && (fit.requiredAreaM2 === null || finite(fit.requiredAreaM2) && fit.requiredAreaM2 > 0)
    && (fit.requiredParcel === null || isPolygon(fit.requiredParcel)) && (fit.reason === undefined || isText(fit.reason))
    && (fit.platformWarning === undefined || isText(fit.platformWarning))
    && (fit.accessWarning === undefined || isText(fit.accessWarning))
    && isLayoutFeatures(fit.features)
    && (fit.edited === undefined || typeof fit.edited === 'boolean')
    && (value.layout === undefined || isRecord(value.layout) && ['A', 'B', 'C'].includes(String(value.layout.option))
      && finite(value.layout.rotation) && typeof value.layout.edited === 'boolean'
      && (value.layout.features === undefined || isLayoutFeatures(value.layout.features)))
    && ASSUMPTION_FIELDS.every(field => { const n = assumptions[field.key]; return finite(n) && n >= field.min && n <= field.max })
    && (assumptions.scoringPriority === undefined || ['standard','power','hazards'].includes(String(assumptions.scoringPriority)))
    && typeof assumptions.supplyDate === 'string' && typeof assumptions.phasing === 'string'
    && ['campus', 'small', 'container'].includes(String(assumptions.facilityType))
    && ['air', 'water'].includes(String(assumptions.coolingType))
    && typeof assumptions.moduleId === 'string' && Array.isArray(assumptions.modules) && assumptions.modules.length > 0
    && assumptions.modules.every(m => isRecord(m) && typeof m.id === 'string' && isText(m.name)
      && ['lengthM', 'widthM', 'itKw'].every(key => finite(m[key]) && m[key] > 0) && finite(m.clearanceM) && m.clearanceM >= 0 && ['air', 'water'].includes(String(m.cooling)))
    && assumptions.modules.some(m => isRecord(m) && m.id === assumptions.moduleId)
    && ['batteryKwh', 'fuelLitres', 'cutHeightM', 'fillHeightM'].every(key => assumptions[key] === undefined || finite(assumptions[key]) && assumptions[key] >= 0)
    && (value.inquiries === undefined || isRecord(value.inquiries) && Object.values(value.inquiries).every(record =>
      isRecord(record) && ['not-asked', 'asked', 'answered', 'blocked'].includes(String(record.status))
      && (record.reason === undefined || typeof record.reason === 'string')
      && ['lots','owners'].every(key => record[key] === undefined || typeof record[key] === 'string' && /^\d*$/.test(record[key]))
      && ['date', 'who', 'answer', 'gap', 'capacityKva', 'energizationDate', 'contributionYen'].every(key => typeof record[key] === 'string')
      && (record.comparison === undefined || isComparison(record.comparison))
      && (record.agentCalls === undefined || Array.isArray(record.agentCalls) && record.agentCalls.every(isCallRecord))))
}
export function readSaved(): { sites: SavedSite[]; error: boolean } {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { sites: [], error: false }
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.sites)) throw new Error('Unsupported or malformed shortlist')
    const sites: SavedSite[] = []
    let error = false
    for (const entry of parsed.sites) {
      const migrated = isRecord(entry) && isRecord(entry.assumptions)
        ? { ...entry, assumptions: { ...DEFAULTS, ...entry.assumptions } } : entry
      if (isSaved(migrated)) {
        const evaluation = migrated.evaluation
        const categories = evaluation.categories.map(category => ({
          ...category, score: capCategoryScore(category.id, category.score, category.metrics, category.weight),
        }))
        const score = Math.min(evaluation.score, Math.round(categories.reduce((sum, category) => sum + category.score, 0)))
        const verdict = score < 50 ? 'fail' : evaluation.verdict === 'pass' && (score < 70 || categories.some(c => c.verdict === 'fail')) ? 'caution' : evaluation.verdict
        sites.push({ ...migrated, evaluation: { ...evaluation, categories, score, verdict } })
      }
      else error = true
    }
    return { sites, error }
  } catch {
    return { sites: [], error: true }
  }
}
export function writeSaved(sites: SavedSite[]) {
  const raw = localStorage.getItem(KEY)
  if (raw && readSaved().error) {
    const quarantine = `${KEY}:recovery`
    const previous = localStorage.getItem(quarantine)
    if (previous !== raw) localStorage.setItem(previous ? `${quarantine}:${crypto.randomUUID()}` : quarantine, raw)
  }
  localStorage.setItem(KEY, JSON.stringify({ version: 1, sites }))
}
