import { centroid } from '@turf/turf'
import { text, type Assumptions, type Evaluation, type Lang, type Site } from '../types'

export function utilitySheet(site: Site, { fit }: Evaluation, assumptions: Assumptions, lang: Lang) {
  const [lon, lat] = centroid(site.polygon).geometry.coordinates
  const location = site.reverseLocality || site.location[lang]
  return [
    text('下書き：申込み前に内容を確認してください。', 'Draft — check before filing.'),
    text('所在地', 'Location'), location,
    text('区画の中心（緯度・経度）', 'Site center (latitude, longitude)'), lat.toFixed(5) + ', ' + lon.toFixed(5),
    text('希望契約電力', 'Requested contract power'), Math.round(fit.supplyKw) + ' kW',
    text('想定受電容量', 'Assumed receiving capacity'), Math.round(fit.mva * 1000) + ' kVA',
    text('想定受電電圧', 'Assumed receiving voltage'), fit.voltage && fit.voltage !== '—' ? fit.voltage : text('未定', 'Undecided'),
    text('使用開始希望日', 'Desired start date'), assumptions.supplyDate,
    text('主な設備', 'Main equipment'),
    text('変圧器', 'Transformers')[lang] + ' ' + fit.transformers + ' × ' + assumptions.transformerMva + ' MVA',
    text('発電機', 'Generators')[lang] + ' ' + fit.generators + ' × ' + assumptions.generatorMw + ' MW',
    text('位置図を添付してください。', 'Attach a location map.'),
  ].map(line => typeof line === 'string' ? line : line[lang]).join('\n')
}
