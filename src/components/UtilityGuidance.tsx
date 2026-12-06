import { utilitySheet } from '../engine/utilitySheet'
import { regionalSources, UTILITIES, utilitySources } from '../data/utilitySources'
import { utilityRegion } from '../engine/inquiryState'
import { text, type Site, type Evaluation, type Assumptions, type Lang } from '../types'

export function UtilityGuidance({ site, lang, result, assumptions, copy }: { site: Site; lang: Lang; result: Evaluation; assumptions: Assumptions; copy: (value: string) => void }) {
  const region = utilityRegion(site)
  const { regional, nationwide } = utilitySources(region)
  const sheet = utilitySheet(site, result, assumptions, lang)
  const guide = text('申込みの案内ページ', 'Application guide')[lang]
  const guideLink = (region: keyof typeof regionalSources) => <a href={regionalSources[region].guide} target="_blank" rel="noopener noreferrer">{UTILITIES[region][lang]} · {guide}{region === 'tohoku' && text('（検討基準 PDF）', ' (study guidance PDF)')[lang]}</a>
  return <section>
    <h4>{text('供給側接続事前検討', 'Demand-side connection study')[lang]}</h4>
    {region ? guideLink(region) : <details><summary>{guide}</summary><ul>{(Object.keys(regionalSources) as (keyof typeof regionalSources)[]).map(key => <li key={key}>{guideLink(key)}</li>)}</ul></details>}
    <p>{text('公開されている空き容量は発電側が中心で、古いこともあります。需要側の見込みを確かめるには、事前検討を申し込むのが確実です（実務者によると、工事の要否の回答まで2週間程度）。', 'Public capacity data mostly covers generators and may be old. Request a study to check supply for this site. Practitioners report about two weeks for a reply on whether work is needed.')[lang]}</p>
    <p>{text('引き込み候補は、いまある送電線・変電所だけです。計画中・建設中の設備は入っていません。', 'Candidates use existing lines and substations. Planned facilities and those under construction are excluded.')[lang]} <a href={regional?.generation ?? nationwide.generation} target="_blank" rel="noopener noreferrer">{text('設備計画・系統情報', 'Grid plans and system information')[lang]}</a></p>
    <details><summary>{text('申込書に書く内容', 'What to put in the form')[lang]}</summary>
      <pre className="inquiry-readable-text">{sheet}</pre><button className="button secondary small-button" onClick={() => copy(sheet)}>{text('コピー', 'Copy')[lang]}</button>
    </details>
    <p>{text('参考（民間のサイト）', 'Reference (third-party sites)')[lang]} · <a href="https://10map.net/" target="_blank" rel="noopener noreferrer">{text('塔マップ', 'Tower Map')[lang]}</a> · <a href="https://grid-lab.sassor.com/capacity" target="_blank" rel="noopener noreferrer">{text('系統空容量マップ', 'Grid capacity map')[lang]}</a></p>
    {regional && <p><a className="button primary" href={regional.demand} target="_blank" rel="noopener noreferrer">{text('需要側マップを開く', 'Open the power supply map')[lang]}</a> · <a href={regional.generation} target="_blank" rel="noopener noreferrer">{text('発電側の空容量（参考）', 'Capacity for generators (reference)')[lang]}</a></p>}
    <p>{text('発電側の空容量が0でも、需要側に供給できないとは限りません。受け入れ余力は需要側マップと電力会社の回答で確認します。', 'A map may show zero room for power from generators. The site may still be able to draw power. Check the supply map and ask the utility how much it can supply.')[lang]}</p>
    <p><a href={nationwide.demand} target="_blank" rel="noopener noreferrer">{text('全国の需要側マップ', 'Supply maps for all regions')[lang]}</a> · <a href={nationwide.generation} target="_blank" rel="noopener noreferrer">{text('全国の発電側の空容量', 'Generator capacity maps for all regions')[lang]}</a></p>
    <p className="small">{text('同じ内容を多数の地点で一度に申し込むと、件数を調整される場合があります。候補を絞ってから申し込みます。', 'If you submit the same request for many sites at once, the utility may limit how many it reviews. Narrow down the sites before applying.')[lang]} <a href="https://www.kyuden.co.jp/td/application/retail/application.html" target="_blank" rel="noopener noreferrer">{text('九州電力送配電の案内', 'Kyushu utility guidance')[lang]}</a></p>
  </section>
}
