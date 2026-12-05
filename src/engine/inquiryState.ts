import type { Assumptions, Evaluation, InquiryRecords, Lang, Site, Text } from '../types'
import { text } from '../types'
import { hasRecordedAnswer } from './inquiryAnswers'

const UTILITIES: Record<string, Text> = {
  inzai: text('東京電力パワーグリッド株式会社', 'TEPCO Power Grid'),
  tama: text('東京電力パワーグリッド株式会社', 'TEPCO Power Grid'),
  osaka: text('関西電力送配電株式会社', 'Kansai Transmission and Distribution'),
  ishikari: text('北海道電力ネットワーク株式会社', 'Hokkaido Electric Power Network'),
  kitakyushu: text('九州電力送配電株式会社', 'Kyushu Electric Power Transmission and Distribution'),
  chubu: text('中部電力パワーグリッド株式会社', 'Chubu Electric Power Grid'),
}
export function municipality(site: Site): Text {
  if (site.municipality) return site.municipality
  if (site.municipalityCode && site.municipalityCode !== '12231') return text(`自治体コード${site.municipalityCode}（名称確認）`, `Municipality ${site.municipalityCode} — confirm name`)
  if (site.municipalityCode === '12231' || /^inzai-/.test(site.id)) return text('印西市', 'Inzai City')
  const ja = site.location.ja.match(/([^県都府道\s・]+[市町村])/)?.[1]
  return ja ? text(ja, site.location.en) : text('自治体未確認', 'Municipality unconfirmed')
}
export function utility(site: Site): Text {
  if (site.utilityArea) return UTILITIES[{ kanto: 'inzai', kansai: 'osaka', chubu: 'chubu', hokkaido: 'ishikari', kyushu: 'kitakyushu' }[site.utilityArea]]
  const region = site.id.startsWith('inzai-') || site.id === 'shiroi' ? 'inzai' : site.id === 'sagamihara' ? 'tama' : site.id === 'keihanna' ? 'osaka' : site.id
  return UTILITIES[region] ?? (site.municipalityCode?.startsWith('12') || site.municipalityCode?.startsWith('13') || site.municipalityCode?.startsWith('14') ? UTILITIES.inzai : text('地域の一般送配電事業者（供給区域を確認）', 'General transmission / distribution utility — confirm service area'))
}
export const isInzai = (site: Site) => municipality(site).ja === '印西市'
export function inquiryFlags(result: Evaluation, a: Assumptions) {
  return {
    fire: result.fit.features.features.some(f => ['battery', 'generator', 'fuel'].includes(f.properties.role)),
    water: (a.facilityType === 'container' ? a.modules.find(m => m.id === a.moduleId)?.cooling : a.coolingType) === 'water',
    earthwork: !!(result.earthworkLikely || result.fit.platformWarning || a.cutHeightM !== undefined || a.fillHeightM !== undefined),
    farmland: result.farmland?.state !== 'detected' || result.farmland.areaM2 > 0,
  }
}
export function inquiryIds(result: Evaluation, a: Assumptions) {
  const flags = inquiryFlags(result, a)
  return [...(flags.fire ? ['fire', 'fuel'] : []), ...(flags.water ? ['water'] : []), 'planning', 'building', 'development', ...(flags.earthwork ? ['earthwork'] : []), ...(flags.farmland ? ['farmland'] : []), 'utility', ...(!result.ocean ? ['lots'] : [])]
}
export function inquiryProgress(items: { id: string }[], records: InquiryRecords = {}, lang: Lang) {
  const done = items.filter(i => records[i.id]?.status === 'answered' && hasRecordedAnswer(records[i.id])).length
  return lang === 'ja' ? `${items.length}件中${done}件回答済み` : `${done} of ${items.length} answered`
}
