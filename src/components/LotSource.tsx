import { lotCount, approximateTotalLots } from '../../public/data/lots/manifest.json'
import { lotCredit, lotSourceUrl } from '../engine/lots'
import { text, type Lang } from '../types'

const percent = Math.round(100 * lotCount / approximateTotalLots)
export const lotCaption = text(`位置を重ねられる区域（印西市の約${percent}%の筆）だけを表示します。`, `Only mapped areas are shown, about ${percent}% of lots in Inzai.`)
export function LotSource({ lang }: { lang: Lang }) {
  return <p><a href={lotSourceUrl} target="_blank" rel="noreferrer">{lotCredit[lang]}</a></p>
}
