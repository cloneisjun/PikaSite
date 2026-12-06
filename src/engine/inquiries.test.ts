import { fiveQuestions } from './diligence'
import { utilitySheet } from './utilitySheet'
import { inquiryIds, utilityRegion } from './inquiryState'
import { regionalSources, utilitySources } from '../data/utilitySources'
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { area, booleanWithin, polygon } from '@turf/turf'
import { DEFAULTS } from '../config'
import type { Assumptions, Evaluation, MunicipalData, Site } from '../types'
import { text } from '../types'
import { createTestFit, editLayout, separationBands, validateLayout } from './layout'
import { rectangle } from './geometry'
import { nextActions } from './nextActions'
import { emptyRecord, generateInquiries, inquiryCallRequest, inquiryDraft, inquiryProgress } from './inquiries'
import { hasRecordedAnswer, updateReply } from './inquiryAnswers'
import { stakeholderPacket, stakeholderPacketText } from './stakeholderPacket'

const site: Site = { id: 'inzai-upland', name: text('印西高台サンプル', 'Inzai upland sample'), location: text('印西市 鹿黒南付近', 'Near Kaguro-minami, Inzai'), polygon: rectangle([140.12, 35.8], 600, 400) }
const municipal: MunicipalData = JSON.parse(readFileSync(new URL('../../public/data/municipal/inzai.json', import.meta.url), 'utf8'))
function result(a: Assumptions = DEFAULTS): Evaluation {
  return {
    fit: createTestFit(site.polygon, a), score: 80, verdict: 'pass', completeness: 80, hazardCompleteness: 100,
    areaM2: area(site.polygon), evaluatedAt: '2026-12-05', knockouts: [], evidenceWarnings: [],
    nearest66: null, nearest154: null, nearestSupply: null, nearestLine: null, nearestDc: null,
    farmland: { state: 'unknown', areaM2: 0 }, earthworkLikely: false,
    categories: [{ id: 'regulation', weight: 10, score: 5, verdict: 'unknown', metrics: [{
      id: 'zoning', label: text('用途地域', 'Zoning'), value: text('不明', 'Unknown'), verdict: 'unknown', confidence: 'unknown',
      source: text('MLIT', 'MLIT'), sourceUrl: 'https://nlftp.mlit.go.jp/', retrievedAt: '2026-12-05', formula: text('', ''), detail: text('', ''),
    }] }],
  }
}
describe('site-specific inquiry work list', () => {
  it('derives the five statuses from screening and site replies', () => {
    const evaluation = result()
    const items = generateInquiries(site, evaluation, DEFAULTS)
    const questions = (records = {}) => fiveQuestions(evaluation, items, records, 'en')
    expect(questions().map(q => q.status)).toEqual(['unknown', 'unknown', 'partial', 'unknown', 'unknown'])
    const reply = { ...emptyRecord(), status: 'answered', answer: 'Site reply' }
    expect(questions({ development: reply })[3].detail).toContain(reply.answer)
    const rows = questions({ utility: { ...reply, capacityKva: '0' }, planning: reply, fiber: reply })
    expect(rows.map(q => q.status)).toEqual(['known', 'partial', 'partial', 'partial', 'known'])
    expect(rows[0].detail).toContain('0 kVA')
    expect(rows[3].open.map(i => i.id)).not.toContain('planning')
    expect(rows[3].open.map(i => i.id)).toContain('building')
    expect(rows[4].detail).toContain(reply.answer)
    expect(questions({ fiber: { ...emptyRecord(), status: 'answered' } })[4].status).toBe('unknown')
    expect(questions({ utility: { ...reply, contributionYen: '0' } })[0].status).toBe('partial')
  })
  it('produces a site-specific draft and a carrier inquiry', () => {
    const evaluation = result()
    const located = { ...site, reverseLocality: 'Site address' }
    for (const lang of ['ja', 'en'] as const) {
      const sheet = utilitySheet(located, evaluation, { ...DEFAULTS, supplyDate: '2028-04-01' }, lang)
      for (const value of ['Site address', '35.80000, 140.12000', '2028-04-01', evaluation.fit.voltage,
        Math.round(evaluation.fit.supplyKw) + ' kW', evaluation.fit.transformers + ' × ' + DEFAULTS.transformerMva + ' MVA',
        evaluation.fit.generators + ' × ' + DEFAULTS.generatorMw + ' MW', lang === 'ja' ? '位置図' : 'location map']) expect(sheet).toContain(value)
    }
    expect(utilitySheet(site, evaluation, DEFAULTS, 'en')).toContain('Desired start date\n\n')
    const fiber = generateInquiries(site, evaluation, DEFAULTS, municipal).find(i => i.id === 'fiber')
    expect(fiber?.office).toEqual(text('通信事業者', 'Carrier'))
    expect(fiber?.official).toBeUndefined()
    expect(fiber?.questions).toHaveLength(3)
    expect(utilitySources('kansai').regional?.guide).toBe('https://www.kansai-td.co.jp/application/consignment/low-pressure-supply-side.html')
  })
  it('orders next actions by knockout, utility need, zoning coverage and remaining inquiries', () => {
    const evaluation = result()
    const pending = ['fire', 'planning', 'utility']
    expect(nextActions(evaluation, pending)).toEqual(['parcel', 'draft', 'planning', 'contact', 'report'])
    evaluation.categories[0].metrics[0].knownFraction = 0.7
    expect(nextActions(evaluation, pending)).toEqual(['parcel', 'draft', 'contact', 'report'])
    evaluation.knockouts = [{ ...text('住居専用', 'Residential'), code: 'residential' }]
    expect(nextActions(evaluation, pending)).toEqual(['parcel', 'planning', 'draft', 'contact', 'report'])
    evaluation.knockouts[0].code = 'flood'
    expect(nextActions(evaluation, pending)).toEqual(['parcel', 'blocker', 'draft', 'contact'])
    evaluation.categories[0].metrics[0].knownFraction = 0.2
    expect(nextActions(evaluation, pending)).toEqual(['parcel', 'blocker', 'draft', 'planning', 'contact'])
    evaluation.knockouts = []
    evaluation.categories[0].metrics[0].knownFraction = 0.7
    evaluation.fit.itMw = 0
    expect(nextActions(evaluation, pending)).toEqual(['parcel', 'contact', 'report'])
    expect(nextActions(evaluation, [])).toEqual(['parcel', 'report', 'done'])
  })
  it('uses exact researched Inzai offices, articles and genuine site values without invented contacts', () => {
    const evaluation = result(), items = generateInquiries(site, evaluation, DEFAULTS, municipal)
    const fire = items.find(i => i.id === 'fire')!
    expect(fire.official?.division).toBe('予防課 建築設備係')
    expect(fire.official?.phone).toBe('0476-46-9974')
    expect(fire.rules.some(r => r.sources.some(s => s.section.includes('第13条')))).toBe(true)
    for (const unsupported of ['fire-21', 'development-R28', 'utilities-M03']) {
      expect(municipal.rules.map(rule => rule.id)).not.toContain(unsupported)
    }
    expect(municipal.rules.every(rule => rule.excerpt.en && rule.sources.every(s => s.retrievedAt === '2026-12-05'))).toBe(true)
    for (const lang of ['ja', 'en'] as const) {
      const draft = inquiryDraft(fire, site, evaluation, DEFAULTS, lang)
      expect(draft).toContain(evaluation.areaM2.toFixed(0))
      expect(draft).toContain(evaluation.fit.itMw.toFixed(2))
      expect(draft).toContain(String(Math.round(evaluation.fit.mva * 1000)))
      expect(draft).toContain(site.location[lang])
      expect(inquiryDraft(fire, site, evaluation, DEFAULTS, lang, true)).not.toEqual(draft)
    }
    const generic = generateInquiries({ ...site, id: 'parcel-test', location: text('所在地未確認', 'Location unknown') }, evaluation, DEFAULTS, municipal)
    expect(generic.every(i => !i.official && i.rules.length === 0)).toBe(true)
    expect(inquiryProgress(items, { fire: { ...emptyRecord(), status: 'answered', answer: 'Demo answer.', comparison: 'new_info' }, fuel: { ...emptyRecord(), status: 'asked' } }, 'en')).toBe(`1 of ${items.length} answered`)
  })
  it('addresses both local offices and checks land designations for every site', () => {
    const evaluation = result()
    evaluation.farmland = { state: 'detected', areaM2: 0 }
    for (const data of [municipal, null]) {
      const items = generateInquiries(site, evaluation, DEFAULTS, data)
      expect(items.map(item => item.id)).toEqual(inquiryIds(evaluation, DEFAULTS))
      for (const [id, roles] of [
        ['ordinance', ['city planning', 'natural environment']],
        ['farmland', ['agricultural committee', 'agricultural promotion']],
        ['forest', ['forestry']],
      ] as const) {
        const item = items.find(item => item.id === id)!
        for (const role of roles) expect(item.office.en.toLowerCase()).toContain(role)
        for (const value of [item.topic, item.office, item.why, ...item.questions]) {
          expect(value.ja).toMatch(/[ぁ-龯]/)
          expect(value.en).toMatch(/[a-z]/i)
        }
      }
      if (data) {
        expect(items.find(i => i.id === 'ordinance')?.relatedOffices?.[0].id).toBe('development-O15')
        expect(items.find(i => i.id === 'farmland')?.relatedOffices?.[0].id).toBe('development-O12')
      }
    }
  })
  it('offers regional sources for all ten utilities and national lists for unknown sites', () => {
    const regions = Object.keys(regionalSources) as (keyof typeof regionalSources)[]
    expect(regions).toHaveLength(10)
    for (const utilityArea of regions) {
      const sources = utilitySources(utilityRegion({ ...site, utilityArea }))
      expect(sources.regional).toEqual(regionalSources[utilityArea])
      expect(sources.regional?.guide).toMatch(/^https:/)
      expect(sources.regional?.demand).toMatch(/^https:/)
      expect(sources.regional?.generation).toMatch(/^https:/)
    }
    expect(utilityRegion(site)).toBe('kanto')
    const unknown = utilitySources(utilityRegion({ ...site, id: 'parcel-new' }))
    expect(unknown.regional).toBeUndefined()
    expect(Object.values(unknown.nationwide)).toHaveLength(2)
  })
  it('keeps each office call short and uses the same spoken questions for the agent', () => {
    const evaluation = { ...result(), earthworkLikely: true }
    const located = { ...site, reverseLocality: '鹿黒南 (12231)' }
    const items = generateInquiries(located, evaluation, DEFAULTS, municipal)
    expect(items).toHaveLength(13)
    for (const item of items) {
      for (const lang of ['ja', 'en'] as const) {
        const phone = inquiryDraft(item, located, evaluation, DEFAULTS, lang, true)
        const request = inquiryCallRequest(item, located, evaluation, lang)
        const questions = request.questions.map(q => q.text)
        const [greeting, ...rest] = phone.split('\n')
        expect(greeting).not.toContain('AI')
        expect(request.site.greeting).toContain('AI')
        expect(rest).toEqual([request.site.purpose, ...questions, request.site.closing])
        expect(request.site.purpose).toContain(lang === 'ja' ? '鹿黒南' : 'Kaguro-minami')
        expect(questions.length).toBeLessThanOrEqual(3)
        for (const question of questions) {
          expect(lang === 'ja' ? question.length : question.split(/\s+/).length).toBeLessThanOrEqual(lang === 'ja' ? 35 : 12)
        }
        expect(phone).not.toMatch(/12231|kVA|kWh|[()/（）／]/i)
        const agentScript = [request.site.greeting, ...rest].join('\n')
        expect(lang === 'ja' ? agentScript.length : agentScript.split(/\s+/).length).toBeLessThanOrEqual(lang === 'ja' ? 220 : 90)
      }
    }
  })
  it('generates water, grading and agricultural inquiries from actual flags / cooling rather than site ID', () => {
    const evaluation = result()
    expect(generateInquiries(site, evaluation, DEFAULTS).some(i => i.id === 'water')).toBe(true)
    expect(generateInquiries(site, evaluation, { ...DEFAULTS, coolingType: 'air' }).some(i => i.id === 'water')).toBe(false)
    expect(generateInquiries(site, evaluation, DEFAULTS).some(i => i.id === 'earthwork')).toBe(false)
    const changed = { ...evaluation, earthworkLikely: true, farmland: { state: 'detected' as const, areaM2: 2000 } }
    const items = generateInquiries(site, changed, DEFAULTS)
    expect(items.find(i => i.id === 'earthwork')).toBeDefined()
    expect(items.find(i => i.id === 'farmland')?.why.en).toContain('2000')
    const utility = items.find(i => i.id === 'utility')!
    expect(utility.why.en).toContain('generation-side')
    expect(utility.questions[0].en).toContain('contribution charge')
  })

  it('keeps an untagged answer as a draft and confirms it only once classified', () => {
    const date = '2026-12-05'
    const draft = updateReply({ ...emptyRecord(), status: 'asked' }, { answer: 'Demo reply' }, date)
    expect(draft.status).toBe('asked')
    expect(hasRecordedAnswer(draft)).toBe(false)
    const recorded = updateReply(draft, { comparison: 'differs' }, date)
    expect(recorded).toMatchObject({ status: 'answered', comparison: 'differs', date })
    expect(hasRecordedAnswer(recorded)).toBe(true)
  })

  it('keeps packet facts scoped to the office and distinguishes unknown quantities from measured zero', () => {
    const evaluation = result()
    const items = generateInquiries(site, evaluation, DEFAULTS, municipal)
    const fire = stakeholderPacketText(stakeholderPacket(items.find(item => item.id === 'fire')!, site, evaluation, DEFAULTS, 'en'))
    expect(fire).toContain('Battery: Not entered — confirm')
    expect(fire).toContain('Concept layout')
    expect(fire).not.toContain('Requested receiving capacity')
    const utility = stakeholderPacketText(stakeholderPacket(items.find(item => item.id === 'utility')!, site, evaluation, { ...DEFAULTS, supplyDate: '2028-04-01' }, 'en'))
    expect(utility).toContain('Requested energization date: 2028-04-01')
    expect(utility).toContain('No candidate in the available map data')
    expect(utility).toContain('OpenStreetMap candidates only')
    expect(utility).not.toContain('Assumed battery separation')
  })
})
describe('generic modular fit and fire separation', () => {
  const modular: Assumptions = { ...DEFAULTS, facilityType: 'container', minAreaHa: .05, targetMw: 1 }
  it('fits real Inzai narrow hall allocations instead of losing all modules to doubled perimeter aisles', () => {
    const samples: { id: string; rings: number[][][] }[] = JSON.parse(readFileSync(new URL('../../public/data/samples.json', import.meta.url), 'utf8'))
    const parcel = polygon(samples.find(sample => sample.id === 'inzai-upland')!.rings)
    const fit = createTestFit(parcel, modular)
    expect(fit.moduleCount).toBeGreaterThan(0)
    expect(fit.itMw).toBeCloseTo(fit.moduleCount! * .25)
    expect(validateLayout(parcel, modular, fit.features)).toBeUndefined()
    const edited = { ...fit.features, features: fit.features.features.filter(feature => feature.properties.role !== 'hall' || feature !== fit.features.features.find(f => f.properties.role === 'hall')) }
    const restored = createTestFit(parcel, modular, undefined, undefined, {}, { option: 'A', rotation: 0, edited: true, features: edited })
    expect(restored.edited).toBe(true)
    expect(restored.moduleCount).toBe(fit.moduleCount! - 1)
  })
  it('fits whole vendor-replaceable modules into a concave parcel with roads, plant and clearances', () => {
    const p = site.polygon.geometry.coordinates[0], x = (p[0][0] + p[1][0]) / 2, y = (p[0][1] + p[3][1]) / 2
    const irregular = polygon([[p[0], p[1], [p[1][0], y], [x, y], [x, p[2][1]], p[3], p[0]]])
    const fit = createTestFit(irregular, modular)
    expect(fit.moduleCount).toBeGreaterThan(0)
    expect(fit.itMw).toBeCloseTo(fit.moduleCount! * modular.modules[0].itKw / 1000)
    expect(fit.features.features.every(f => booleanWithin(f, irregular))).toBe(true)
    expect(validateLayout(irregular, modular, fit.features)).toBeUndefined()
    const halls = fit.features.features.filter(f => f.properties.role === 'hall')
    expect(halls.every(f => Math.abs(area(f) - modular.modules[0].lengthM * modular.modules[0].widthM) < .1)).toBe(true)
    expect(fit.floorAreaM2).toBeCloseTo(fit.hallFootprintM2)
    const largeClearance = { ...modular, modules: modular.modules.map(m => ({ ...m, clearanceM: 50 })) }
    expect(createTestFit(irregular, largeClearance).moduleCount ?? 0).toBeLessThan(fit.moduleCount!)
  })
  it('shows independent battery / fuel geometry and rejects separation violations during edits and regeneration', () => {
    const fit = createTestFit(site.polygon, DEFAULTS)
    expect(fit.features.features.some(f => f.properties.role === 'battery')).toBe(true)
    expect(fit.features.features.some(f => f.properties.role === 'fuel')).toBe(true)
    expect(separationBands(fit.features, DEFAULTS).features).toHaveLength(2)
    const impossible = { ...DEFAULTS, batteryBuildingM: 50 }
    const tight = rectangle([140.12, 35.8], 280, 220)
    const tightFit = createTestFit(tight, DEFAULTS)
    expect(validateLayout(tight, impossible, tightFit.features)?.en).toContain('separation')
    expect(createTestFit(tight, impossible).itMw).toBe(0)
    const hall = fit.features.features.find(f => f.properties.role === 'hall')!
    expect(editLayout(site.polygon, DEFAULTS, fit, { type: 'move', id: 'battery-0', to: hall.geometry.coordinates[0][0] }).reason).toBeDefined()
    expect(createTestFit(site.polygon, { ...DEFAULTS, facilityType: 'small', targetMw: 3 }).itMw).toBeLessThanOrEqual(5)
  })
})
