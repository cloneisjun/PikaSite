import { useState } from 'react'
import type { Assumptions, Evaluation, InquiryRecord, InquiryRecords, Lang, MunicipalData, SavedSite, Site } from '../types'
import { text } from '../types'
import { answerLog, conceptGrossFloorArea, emptyRecord, generateInquiries, INQUIRY_UI, inquiryDraft, inquiryProgress, isInzai, municipality, STATUS_LABELS, utility } from '../engine/inquiries'
import type { Inquiry } from '../engine/inquiries'
import { Modal } from './ui'
import { jstDate } from '../format'

export function RegulatorySources({ data, lang, expanded = false }: { data: MunicipalData | null; lang: Lang; expanded?: boolean }) {
  if (!data) return null
  const sources = [...new Map(data.rules.flatMap(rule => rule.sources).map(source => [source.url, source])).values()]
  return <details className="regulatory-sources" open={expanded}><summary>{INQUIRY_UI.sources[lang]}</summary>
    <p>{text('調査で収録した公式資料の抜粋。取得日は調査記録によるもので、現行版・引用の全条件・個別計画の適用は再確認が必要です。原文引用は日本語です。', 'Official-source research excerpts; retrieval dates come from the research record. Confirm the current version, full conditions and project applicability. Original quotations remain Japanese.')[lang]}</p>
    {sources.map(source => <p key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> · {source.retrievedAt}</p>)}
  </details>
}
export function SiteRuleChecks({ item, result, assumptions: a, lang, expanded = false }: { item: Inquiry; result: Evaluation; assumptions: Assumptions; lang: Lang; expanded?: boolean }) {
  if (!item.rules.length) return null
  const grossFloor = conceptGrossFloorArea(result), floors = a.facilityType === 'container' ? 1 : a.floors
  const checks = item.id === 'fire' ? [
    text(`蓄電池設置届（20kWh超）：${a.batteryKwh === undefined ? '確認 — 容量未入力' : a.batteryKwh > 20 ? '適用 — 20kWh超' : '不適用 — 20kWh以下（別の設備基準は要確認）'}。`,
      `Battery notification (>20kWh): ${a.batteryKwh === undefined ? 'confirm — capacity not entered' : a.batteryKwh > 20 ? 'applies — >20kWh' : 'does not apply — ≤20kWh; separate equipment standards require confirmation'}.`),
    text(`屋外蓄電池の原則3m：仮定${a.batteryBuildingM}m → ${a.batteryBuildingM >= 3 ? '距離条件を満たす' : '距離条件を満たさない'}。設備基準該当・例外・合算単位は確認。境界${a.batteryBoundaryM}mは法定値ではない。`,
      `Outdoor battery baseline 3m: assumed ${a.batteryBuildingM}m → ${a.batteryBuildingM >= 3 ? 'distance condition met' : 'distance condition not met'}. Confirm scope, exceptions and aggregation. Boundary ${a.batteryBoundaryM}m is not a statutory value.`),
  ] : item.id === 'fuel' ? [
    text(`燃料${a.fuelLitres ?? '未入力'}L vs 非水溶性第二石油類1,000L / 第三石油類2,000L：確認 — 品名・分類・同一場所の合算未確認。軽油条件なら200L以上は少量届出帯、1,000L以上は許可帯。`,
      `Fuel ${a.fuelLitres ?? 'not entered'}L vs non-water-soluble class II 1,000L / III 2,000L: confirm classification and same-place aggregation. Conditional diesel bands: ≥200L small-quantity notification, ≥1,000L permit.`),
    text(`軽油と仮定した数量比較：${a.fuelLitres === undefined ? '確認 — 未入力' : a.fuelLitres >= 1000 ? '1,000L以上（許可帯）' : a.fuelLitres >= 200 ? '200L以上1,000L未満（少量届出帯）' : '200L未満'}。分類・合算・別基準は要確認。`,
      `Conditional diesel quantity comparison: ${a.fuelLitres === undefined ? 'confirm — not entered' : a.fuelLitres >= 1000 ? '≥1,000L (permit band)' : a.fuelLitres >= 200 ? '≥200L, <1,000L (small-quantity notification band)' : '<200L'}. Confirm classification, aggregation and separate rules.`),
  ] : item.id === 'development' ? [
    text(`敷地${result.areaM2.toFixed(0)}m² vs 500m²：${result.areaM2 >= 500 ? '面積条件以上' : '面積条件未満'}。確認 — 法定開発区域≠敷地。市街化区域の開発許可と市要綱は別、調整区域は小規模除外なし。`,
      `Parcel ${result.areaM2.toFixed(0)}m² vs 500m²: ${result.areaM2 >= 500 ? 'above / equal threshold' : 'below threshold'}. Confirm: development area is not necessarily parcel area; urban-area permit and city guidance differ; controlled areas have no small-area exemption.`),
  ] : item.id === 'earthwork' ? [
    text(`切土${a.cutHeightM ?? '未入力'}m vs 崖2m超 / 盛土${a.fillHeightM ?? '未入力'}m vs 崖1m超：確認 — 崖の有無・工事面積・例外は不明。DEM高低差で代替しない。`,
      `Cut ${a.cutHeightM ?? 'not entered'}m vs cliff >2m / fill ${a.fillHeightM ?? 'not entered'}m vs cliff >1m: confirm cliff existence, works area and exceptions; DEM relief is not a substitute.`),
  ] : item.id === 'building' ? [text(`概念延べ面積${grossFloor.toFixed(0)}m² / ${floors}階：県本庁窓口の面積/階数条件（2,000m²超・5階以上）を${grossFloor > 2000 || floors >= 5 ? '満たす' : '満たさない'}。構造・用途・最終面積による担当は確認。`, `Concept gross floors ${grossFloor.toFixed(0)}m² / ${floors} floors: ${grossFloor > 2000 || floors >= 5 ? 'meets' : 'does not meet'} prefectural-headquarters size / floor routing (>2,000m² or ≥5 floors). Confirm structure, use and final floor area.`)] : [text('確認 — 地番・区域・用途・仕様による適用は窓口に照会。', 'Confirm — ask the office about lot, area, use and specification-dependent applicability.')]
  return <div className="site-rule-checks">{checks.map((check, index) => <p key={index}>{check[lang]}</p>)}
    <details open={expanded}><summary>{text('条文・具体的な基準・短い引用', 'Articles / concrete rules / short quotations')[lang]}</summary>
      {item.rules.map(rule => <section key={rule.id}><strong>{rule.topic}</strong><p className="small">{text('調査抜粋 — 現行版・全条件・適用は要確認', 'Research excerpt — confirm current version, full conditions and applicability')[lang]}</p><p>{rule.threshold}</p><p>{rule.finding}</p>{rule.sources.map((source, index) => <p key={index}><a href={source.url} target="_blank" rel="noreferrer">{source.title} · {source.section}</a><br />{source.quotes.map(q => `「${q}」`).join(' / ')} · {source.retrievedAt}</p>)}</section>)}
    </details>
  </div>
}
type Props = { site: Site; result: Evaluation; assumptions: Assumptions; records: InquiryRecords; saved: SavedSite[]; lang: Lang; data: MunicipalData | null; sourceError: boolean; onChange: (id: string, record: InquiryRecord) => void }
export function Inquiries({ site, result, assumptions, records, saved, lang, data, sourceError, onChange }: Props) {
  const [feedback, setFeedback] = useState('')
  const items = generateInquiries(site, result, assumptions, data)
  const previous = answerLog(saved, data).filter(entry => entry.candidate.site.id !== site.id && entry.officeKey === (entry.item.id === 'utility' ? utility(site).en : municipality(site).ja))
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); setFeedback(text('コピーしました', 'Copied')[lang]) }
    catch { setFeedback(text('コピー失敗。文面を選択して手動コピーしてください。', 'Copy failed. Select the draft and copy manually.')[lang]) }
  }
  return <section className="inquiries" data-testid="inquiries-tab">
    <h2>{INQUIRY_UI.title[lang]} · {inquiryProgress(items, records, lang)}</h2>
    <p className="notice info">{INQUIRY_UI.mock[lang]}</p>
    <p className="small">{data ? text('印西の公式出典の調査抜粋。現行法の認証・敷地別の行政回答ではありません。', 'Inzai official-source research excerpts; not certification of current law or a site-specific administrative reply.')[lang] : isInzai(site) && !sourceError ? text('印西の出典データを読み込み中。', 'Loading Inzai regulatory sources.')[lang] : INQUIRY_UI.generic[lang]}</p>
    {site.localityVerified === false && <p className="notice warning" role="alert">{text('所在地の逆引きを確認できません。入力/サンプル地域を使用しています。自治体と地番を窓口で確認してください。', 'Reverse locality could not be verified. Supplied / sample locality is used; confirm municipality and lot with the office.')[lang]}</p>}
    {sourceError && <p role="alert">{text('印西の出典データを読み込めません。汎用チェックリストを表示。再読込してください。', 'Inzai sources could not load. Generic checklist shown; reload to retry.')[lang]}</p>}
    <p className="small">{INQUIRY_UI.power[lang]}</p>
    {feedback && <p role="status">{feedback}</p>}
    {items.map(item => {
      const record = records[item.id] ?? emptyRecord()
      const update = (patch: Partial<InquiryRecord>) => onChange(item.id, { ...record, ...patch })
      return <details className="inquiry-card" key={item.id} data-testid={`inquiry-${item.id}`} open={item.id === 'fire'}>
        <summary><strong>{item.topic[lang]}</strong><span>{STATUS_LABELS[record.status][lang]}</span></summary>
        <p className="office-name">{item.office[lang]}</p>
        {item.official && <p><a href={item.official.url} target="_blank" rel="noreferrer">{text('公式窓口ページ', 'Official office page')[lang]}</a>{item.official.phone && ` · ${item.official.phone}`}</p>}
        {!!item.relatedOffices?.length && <details><summary>{text('条件で異なる窓口（担当は要確認）', 'Alternative offices by conditions — confirm responsibility')[lang]}</summary>{item.relatedOffices.map(office => <p key={office.id}><a href={office.url} target="_blank" rel="noreferrer">{office.name} {office.division}</a>{office.phone && ` · ${office.phone}`}</p>)}</details>}
        <p>{item.why[lang]}</p><p className="small">{item.law[lang]} · {text('適用・未収録基準は窓口確認', 'Confirm applicability and unrecorded rules with the office')[lang]}</p>
        <SiteRuleChecks item={item} result={result} assumptions={assumptions} lang={lang} />
        {item.questions.map((question, index) => <p key={index}>{question[lang]}</p>)}
        <p className="small">{text('通常の参考資料：', 'Typical reference documents: ')[lang]}{item.documents.map(d => d[lang]).join(' / ')}</p>
        <div className="inquiry-fields">
          <label>{text('状況', 'Status')[lang]}<select data-testid={`inquiry-status-${item.id}`} value={record.status} onChange={event => update({ status: event.target.value as InquiryRecord['status'], date: record.date || jstDate(new Date().toISOString()) })}>{Object.entries(STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label[lang]}</option>)}</select></label>
          <label>{text('回答/照会日', 'Answer / inquiry date')[lang]}<input type="date" value={record.date} onChange={event => update({ date: event.target.value })} /></label>
          <label>{text('担当（役割・識別子）', 'Owner (role / identifier)')[lang]}<input value={record.who} onChange={event => update({ who: event.target.value })} /></label>
        </div>
        <label>{text('回答記録', 'Recorded answer')[lang]}<textarea data-testid={`inquiry-answer-${item.id}`} rows={3} value={record.answer} onChange={event => update({ answer: event.target.value })} /></label>
        <label>{text('公開データと実回答の差', 'Gap between published data and actual reply')[lang]}<textarea rows={2} value={record.gap} onChange={event => update({ gap: event.target.value })} /></label>
        {item.id === 'utility' && <div className="inquiry-fields">{([
          ['capacityKva', text('回答の受電容量 (kVA)', 'Offered receiving capacity (kVA)')],
          ['energizationDate', text('回答の受電時期', 'Replied energization date')],
          ['contributionYen', text('工事費負担金 (円)', 'Construction contribution charge (JPY)')],
        ] as const).map(([key, label]) => <label key={key}>{label[lang]}<input type={key === 'energizationDate' ? 'date' : 'number'} min="0" step="any" value={record[key]} onChange={event => {
          if (!event.currentTarget.validity.valid) { setFeedback(text('回答値は0以上の有効な数値・日付を入力してください。', 'Enter a valid nonnegative reply value / date.')[lang]); return }
          setFeedback(''); update({ [key]: event.target.value })
        }} /></label>)}</div>}
        {previous.filter(entry => entry.item.id === item.id).map(entry => <p className="previous-answer" key={entry.candidate.site.id}>{text('過去の窓口回答（担当・適用は再確認）', 'Previous office answer — reconfirm responsibility / applicability')[lang]} · {entry.item.office[lang]} · {entry.record.date || '—'} · {entry.candidate.site.name[lang]}: {entry.record.answer} {entry.item.id === 'utility' && `${entry.record.capacityKva || '—'} kVA / ${entry.record.energizationDate || '—'} / ${entry.record.contributionYen || '—'} JPY`} {entry.record.gap}</p>)}
        {(['email', 'phone'] as const).map(kind => <details key={kind}><summary>{text(kind === 'email' ? '送信用メール下書き' : '電話台本', kind === 'email' ? 'Ready-to-send email draft' : 'Phone script')[lang]}</summary><button className="button secondary small-button" onClick={() => copy(inquiryDraft(item, site, result, assumptions, lang, kind === 'phone'))}>{text('コピー', 'Copy')[lang]}</button><textarea readOnly rows={12} aria-label={`${item.topic[lang]} ${kind}`} value={inquiryDraft(item, site, result, assumptions, lang, kind === 'phone')} /></details>)}
      </details>
    })}
    <RegulatorySources data={data} lang={lang} />
  </section>
}
export function AnswerLog({ saved, lang, onClose }: { saved: SavedSite[]; lang: Lang; onClose: () => void }) {
  const entries = answerLog(saved).sort((a, b) => `${a.officeKey}-${a.item.id}`.localeCompare(`${b.officeKey}-${b.item.id}`))
  return <Modal title={text('社内回答ログ', 'Workspace answer log')[lang]} lang={lang} onClose={onClose}><div className="dialog-content">
    <p>{text('会社の照会記録。別敷地への適用・有効性は再確認してください。', 'Company inquiry records. Reconfirm applicability and validity for another site.')[lang]}</p>
    {!entries.length && <p>{text('回答記録はまだありません。', 'No recorded answers yet.')[lang]}</p>}
    {entries.map(entry => <section className="inquiry-card" key={`${entry.candidate.site.id}-${entry.item.id}`}><h3>{entry.officeKey} · {entry.item.topic[lang]}</h3><p>{entry.candidate.site.name[lang]} · {entry.record.date || '—'} · {entry.record.who} · {STATUS_LABELS[entry.record.status][lang]}</p><p>{entry.record.answer}</p>{entry.item.id === 'utility' && <p>{text('電力会社回答：', 'Utility reply: ')[lang]}{entry.record.capacityKva || '—'} kVA / {entry.record.energizationDate || '—'} / {entry.record.contributionYen || '—'} JPY</p>}<p>{text('公開データとの差：', 'Published-data gap: ')[lang]}{entry.record.gap || '—'}</p></section>)}
  </div></Modal>
}
