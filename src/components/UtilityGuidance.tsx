import { utilitySources } from '../data/utilitySources'
import { utilityRegion } from '../engine/inquiryState'
import { text, type Site, type Lang } from '../types'

export function UtilityGuidance({ site, lang }: { site: Site; lang: Lang }) {
  const { regional, nationwide } = utilitySources(utilityRegion(site))
  return <section>
    {regional && <p><a className="button primary" href={regional.demand} target="_blank" rel="noopener noreferrer">{text('需要側マップを開く', 'Open the power supply map')[lang]}</a> · <a href={regional.generation} target="_blank" rel="noopener noreferrer">{text('発電側の空容量（参考）', 'Capacity for generators (reference)')[lang]}</a></p>}
    <p>{text('発電側の空容量が0でも、需要側に供給できないとは限りません。受け入れ余力は需要側マップと電力会社の回答で確認します。', 'A map may show zero room for power from generators. The site may still be able to draw power. Check the supply map and ask the utility how much it can supply.')[lang]}</p>
    <p><a href={nationwide.demand} target="_blank" rel="noopener noreferrer">{text('全国の需要側マップ', 'Supply maps for all regions')[lang]}</a> · <a href={nationwide.generation} target="_blank" rel="noopener noreferrer">{text('全国の発電側の空容量', 'Generator capacity maps for all regions')[lang]}</a></p>
    <p className="small">{text('同じ内容を多数の地点で一度に申し込むと、件数を調整される場合があります。候補を絞ってから申し込みます。', 'If you submit the same request for many sites at once, the utility may limit how many it reviews. Narrow down the sites before applying.')[lang]} <a href="https://www.kyuden.co.jp/td/application/retail/application.html" target="_blank" rel="noopener noreferrer">{text('九州電力送配電の案内', 'Kyushu utility guidance')[lang]}</a></p>
  </section>
}
