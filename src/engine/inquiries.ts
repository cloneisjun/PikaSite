import type { Assumptions, Evaluation, InquiryRecord, Lang, MunicipalData, MunicipalOffice, MunicipalRule, SavedSite, Site, Text } from '../types'
import { text } from '../types'
import { SCREENING } from '../config'
import { area } from '@turf/turf'
import { inquiryFlags, isInzai, municipality, utility } from './inquiryState'
import type { VoiceRequest } from './voiceCalls'
import { hasRecordedAnswer } from './inquiryAnswers'
export { inquiryProgress, isInzai, municipality, utility } from './inquiryState'

export const INQUIRY_UI = {
  title: text('照会', 'Inquiries'),
  mock: text('通常の照会はお使いのメール・電話アプリで行います。PikaSiteはメール送信・実際の電話発信・資料の自動添付を行いません。', 'Your own mail and phone apps handle ordinary contact. PikaSite does not send email, dial real offices or attach documents automatically.'),
  generic: text('汎用チェックリスト — 自治体の規則は未収録', 'Generic checklist — municipal rules not yet loaded'),
  sources: text('法規制の出典 — 印西市', 'Regulatory sources — Inzai City'),
  power: text('公表される系統連系空容量は発電側です。需要側の公開参考図も供給承諾ではありません。本スクリーニングは候補を除外できますが、受電余力を証明しません。受電可能容量・受電時期・工事費負担金は電力会社の回答で確認します。', 'Published grid-connection spare capacity is generation-side. Demand-side reference maps are not supply approval either. Screening can rule areas out, but cannot prove receiving capacity. Capacity, energization and the construction contribution charge require the utility reply.'),
}
export const STATUS_LABELS = {
  'not-asked': text('未照会', 'Not asked'), asked: text('照会済み', 'Asked'),
  answered: text('回答済み', 'Answered'), blocked: text('保留', 'Blocked'),
}
export const emptyRecord = (): InquiryRecord => ({ status: 'not-asked', date: '', who: '', answer: '', gap: '', capacityKva: '', energizationDate: '', contributionYen: '' })
export type Inquiry = { id: string; topic: Text; office: Text; official?: MunicipalOffice; relatedOffices?: MunicipalOffice[]; why: Text; questions: Text[]; documents: Text[]; law: Text; rules: MunicipalRule[] }
export const conceptGrossFloorArea = (result: Evaluation) => result.fit.floorAreaM2 + result.fit.features.features.filter(f => f.properties.role === 'admin').reduce((sum, f) => sum + area(f), 0)
export function generateInquiries(site: Site, result: Evaluation, a: Assumptions, data?: MunicipalData | null): Inquiry[] {
  const city = municipality(site)
  const local = isInzai(site) ? data : null
  const sheet = text('設備仕様書（容量・数量・冷却方式）', 'Equipment specifications (ratings, quantities, cooling)')
  const drawing = text('PikaSite配置図・検討書（概念図。必要に応じ別途添付）', 'PikaSite layout and report (concept; attach separately as needed)')
  const items: Inquiry[] = []
  const flags = inquiryFlags(result, a)
  const grossFloor = conceptGrossFloorArea(result)
  const add = (id: string, topic: Text, division: Text, why: Text, questions: Text[], law: Text, officeId: string | null, ruleIds: string[]) => {
    const official = local?.offices.find(o => o.id === officeId)
    items.push({ id, topic, office: official ? text(`${official.name} ${official.division}`, `${official.name} ${official.division}`) : id === 'utility' ? utility(site) : text(`${city.ja} ${division.ja}`, `${city.en} ${division.en}`), official, why, questions, law, documents: [sheet, drawing], rules: local?.rules.filter(r => ruleIds.includes(r.id)) ?? [] })
  }
  if (flags.fire) {
    add('fire', text('消防一次確認・設備配置', 'Fire preliminary check / equipment siting'), text('消防本部 予防課', 'Fire HQ / prevention division'),
      text(`蓄電池${a.batteryKwh === undefined ? '容量未入力' : `${a.batteryKwh} kWh`}、発電機${result.fit.generators}台の概念計画。設備単位・種別は窓口確認。`, `Concept battery ${a.batteryKwh === undefined ? 'capacity not entered' : `${a.batteryKwh} kWh`}; ${result.fit.generators} generators. Confirm equipment grouping and type with the office.`),
      [text('蓄電池のkWh判定単位・出火/延焼防止証明・届出と屋外離隔の適用/例外は？', 'What battery kWh grouping, fire / propagation certification, notifications and outdoor separation / exceptions apply?'),
        text(`蓄電池：建物${a.batteryBuildingM}m / 境界${a.batteryBoundaryM}m、燃料：建物${a.fuelBuildingM}m / 境界${a.fuelBoundaryM}mの仮定でよいか？発電機・変電設備の届出、空地・保安距離の測定点も確認したい。`, `Are assumed battery-to-building / boundary ${a.batteryBuildingM} / ${a.batteryBoundaryM}m and fuel ${a.fuelBuildingM} / ${a.fuelBoundaryM}m sufficient? Confirm generator/transformer notifications and measurement points for open space and safety distances.`)],
      text('消防法・火災予防条例', 'Fire Service Act and local fire prevention ordinance'), 'fire-0', ['fire-2', 'fire-3', 'fire-5', 'fire-14'])
    add('fuel', text('危険物・燃料', 'Hazardous materials / fuel'), text('消防本部 危険物担当', 'Fire HQ / hazardous materials'),
      text(`燃料${a.fuelLitres ?? '未入力'}L、蓄電池${a.batteryKwh ?? '未入力'}kWh。品名・電解液・合算範囲は不明。`, `Fuel ${a.fuelLitres ?? 'not entered'}L, battery ${a.batteryKwh ?? 'not entered'}kWh. Fuel classification, electrolyte and aggregation scope unknown.`),
      [text('主・デイタンク・配管・電解液の合算範囲、指定数量、許可/少量届出、タンク区分、境界距離を確認したい。', 'Confirm aggregation of main / day tanks, piping and electrolyte, designated quantity, permits / small-quantity notification, tank classification and boundary distance.')],
      text('消防法・火災予防条例', 'Fire Service Act and local fire prevention ordinance'), 'fire-1', ['fire-15', 'fire-16', 'fire-17'])
  }
  if (flags.water) add('water', text('冷却水・給水', 'Cooling water / water supply'), text('水道担当', 'Water utility'),
    text(`${result.fit.itMw.toFixed(2)}MWの水冷計画。要求水量・近傍本管の引込可否・水圧は未確認。`, `Water-cooled ${result.fit.itMw.toFixed(2)}MW concept. Required water volume, nearby main connection and pressure unconfirmed.`),
    [text('地番に対応する水道事業者、本管位置・口径・引込可否、ピーク水量・圧力、冷却塔の協議と費用を確認したい。', 'Confirm the provider for this lot, main location / diameter / tap feasibility, peak volume / pressure, cooling tower consultation and charges.')],
    text('水道法', 'Waterworks Act'), 'utilities-O01', ['utilities-W02', 'utilities-W05', 'utilities-W08', 'utilities-W11'])
  add('planning', text('都市計画・用途', 'City planning / use'), text('都市計画担当', 'City planning division'),
    result.categories.find(c => c.id === 'regulation')!.metrics.find(m => m.id === 'zoning')!.value,
    [text('現行の区域区分・用途地域・地区計画、DCの用途分類、建蔽率/容積率、調整区域の立地可否は？', 'What current area classification, zoning / district plan, DC use class, coverage / FAR and controlled-area siting rules apply?')],
    text('都市計画法', 'City Planning Act'), 'development-O02', ['development-R10'])
  add('building', text('建築確認', 'Building confirmation'), text('建築担当', 'Building division'),
    text(`概念延床（ホール＋管理棟）${grossFloor.toFixed(0)}m²・${a.facilityType === 'container' ? 1 : a.floors}階。構造・用途・コンテナの建築物該当性は未確認。`, `Concept gross floors (halls + admin) ${grossFloor.toFixed(0)}m² / ${a.facilityType === 'container' ? 1 : a.floors} storeys. Structure, use and container building classification unconfirmed.`),
    [text('建築物の用途分類、確認申請の担当（市/県/指定機関）、構造・防火区画・接道、コンテナの扱いを確認したい。', 'Confirm use classification, authority (city / prefecture / designated body), structure, fire compartments, frontage and container treatment.')],
    text('建築基準法', 'Building Standards Act'), 'development-O03', ['development-R17', 'development-R18'])
  add('development', text('開発許可・事前協議', 'Development permit / prior consultation'), text('開発許可担当', 'Development permit division'),
    text(`敷地${result.areaM2.toFixed(0)}m²。開発区域・区画形質変更・適用除外は未確認。`, `Parcel ${result.areaM2.toFixed(0)}m². Development area, land alteration and exemptions unconfirmed.`),
    [text('開発区域の範囲、区域区分、開発許可・市要綱の協議、提出図書と手順は？', 'Confirm development-area extent, area classification, permit / municipal-guidance consultation, documents and procedure.')],
    text('都市計画法', 'City Planning Act'), 'development-O01', ['development-R02', 'development-R03', 'development-R07'])
  if (flags.earthwork) add('earthwork', text('造成・盛土/切土', 'Earthwork / cut and fill'), text('盛土・造成許可担当', 'Earthwork permit office'),
    text(`造成の一次確認（傾斜>${SCREENING.terrainCautionSlope}°・高低差>${SCREENING.terrainCautionReliefM}mは法定値ではない）。切土${a.cutHeightM ?? '未入力'}m / 盛土${a.fillHeightM ?? '未入力'}m。DEM高低差は造成高さではありません。`, `Preliminary earthwork screen (slope >${SCREENING.terrainCautionSlope}° / relief >${SCREENING.terrainCautionReliefM}m are not statutory thresholds). Cut ${a.cutHeightM ?? 'not entered'}m / fill ${a.fillHeightM ?? 'not entered'}m. DEM relief is not cut / fill height.`),
    [text('規制区域、造成断面・崖の高さ・工事区域面積での許可要否、開発許可のみなし許可と相談先を確認したい。', 'Confirm regulated area, permits by section / cliff height / works area, deemed permit under development approval and responsible office.')],
    text('宅地造成及び特定盛土等規制法', 'Act on Regulation of Residential Land Development and Specific Embankments'), null, ['development-R21', 'development-R22', 'development-R23', 'development-R24'])
  if (flags.farmland) add('farmland', text('農地転用', 'Farmland conversion'), text('農業委員会', 'Agricultural committee'),
    result.farmland?.state === 'detected' ? text(`OSM農地重複${result.farmland.areaM2.toFixed(0)}m²。法的な農地判定ではありません。`, `OSM farmland overlap ${result.farmland.areaM2.toFixed(0)}m²; not a legal farmland determination.`) : text('敷地内農地は不明（OSMは農地台帳ではない）。', 'Farmland inside parcel unknown; OSM is not a farmland register.'),
    [text('現況・登記・農用地区域、農地法4条/5条の許可か届出か、農振除外と受付先は？', 'Confirm current / registered farmland and agricultural-use area, Article 4 / 5 permit or notification, agricultural exclusion and submission office.')],
    text('農地法', 'Agricultural Land Act'), 'development-O09', ['development-R33', 'development-R34', 'development-R35'])
  add('utility', text('電力の供給側接続事前検討', 'Utility demand-side pre-consultation'), text('', ''), INQUIRY_UI.power,
    [text(`希望受電${Math.round(result.fit.mva * 1000)}kVA・${Math.round(result.fit.supplyKw)}kW・${result.fit.voltage}：受電可能容量、送電開始日、工事費負担金の概算/内訳/算定根拠を回答してください。`, `For ${Math.round(result.fit.mva * 1000)}kVA / ${Math.round(result.fit.supplyKw)}kW / ${result.fit.voltage}, please reply with offered capacity, energization date and contribution charge estimate / breakdown / basis.`),
      text('正式申込の経路、供給ルート・本線/予備線、段階増設、非常用発電機の非並列/並列に必要な追加検討は？', 'Confirm formal application route, supply / reserve circuits, phased growth and additional studies for non-parallel / parallel standby generation.')],
    text('電気事業法', 'Electricity Business Act'), 'utilities-O11', ['utilities-E03', 'utilities-M01', 'utilities-M02'])
  if (local) {
    const related: Record<string, string[]> = { building: ['development-O04', 'development-O05'], earthwork: ['development-O01', 'development-O06', 'development-O07'], water: ['utilities-O03', 'utilities-O08'] }
    for (const item of items) item.relatedOffices = local.offices.filter(o => related[item.id]?.includes(o.id) && o.id !== item.official?.id)
  }
  return items
}
export function inquiryDraft(item: Inquiry, site: Site, result: Evaluation, a: Assumptions, lang: Lang, phone = false) {
  const values = lang === 'ja'
    ? `所在地：${site.reverseLocality ?? site.location.ja}（${site.localityVerified ? 'GSI逆ジオコーディング。地番は要確認' : 'サンプル地域 / 所在地要確認'}）\n敷地：${result.areaM2.toFixed(0)}m² / IT：${result.fit.itMw.toFixed(2)}MW / 希望受電：${Math.round(result.fit.mva * 1000)}kVA（${Math.round(result.fit.supplyKw)}kW）、${result.fit.voltage}\n設備：${result.fit.moduleCount ?? 0}コンテナ、発電機${result.fit.generators}台、変圧器${result.fit.transformers}台、蓄電池${a.batteryKwh ?? '未入力'}kWh、燃料${a.fuelLitres ?? '未入力'}L\n希望受電時期：${a.supplyDate || '未定'} / 増設：${a.phasing || '未定'}`
    : `Location: ${site.reverseLocality ?? site.location.en} (${site.localityVerified ? 'GSI reverse locality; lot unverified' : 'sample locality / location unverified'})\nParcel: ${result.areaM2.toFixed(0)}m² / IT: ${result.fit.itMw.toFixed(2)}MW / receiving: ${Math.round(result.fit.mva * 1000)}kVA (${Math.round(result.fit.supplyKw)}kW), ${result.fit.voltage}\nEquipment: ${result.fit.moduleCount ?? 0} containers, ${result.fit.generators} generators, ${result.fit.transformers} transformers, battery ${a.batteryKwh ?? 'not entered'}kWh, fuel ${a.fuelLitres ?? 'not entered'}L\nRequested energization: ${a.supplyDate || 'not specified'} / phasing: ${a.phasing || 'not specified'}`
  const questions = item.questions.map(q => `- ${q[lang]}`).join('\n')
  const warning = result.knockouts.length ? text('候補は難しい判定。以下は仮想テストフィットで、設計・供給承諾ではありません。', 'Candidate is Challenging; figures below are hypothetical test fit, not design or supply approval.')[lang] : text('一次検討の概念・仮定値です。確定仕様・許可済みではありません。', 'Preliminary concept / assumptions, not final specifications or approvals.')[lang]
  return lang === 'ja'
    ? `${phone ? 'お電話失礼します。候補地の事前相談について、担当窓口でよろしいでしょうか。' : `件名：${municipality(site).ja} データセンター候補地 ${item.topic.ja}の事前相談\n${item.office.ja} 御中\n候補地の事前相談をお願いいたします。`}\n${warning}\n${values}\n該当理由：${item.why.ja}\n確認事項：\n${questions}\n参考資料（提出要否を確認し別途添付）：${item.documents.map(d => d.ja).join('、')}\n${phone ? '回答内容・担当部署・回答日を社内記録してよいでしょうか。必要な資料と次の手順を教えてください。' : '必要資料と手続、上記への回答をお願いいたします。送信者情報は送信前に記入してください。'}`
    : `${phone ? 'Hello, may I speak to the office responsible for preliminary site consultation?' : `Subject: ${municipality(site).en} data center site — ${item.topic.en}\nTo ${item.office.en}\nPlease advise on preliminary site consultation.`}\n${warning}\n${values}\nReason: ${item.why.en}\nQuestions:\n${questions}\nReference documents (confirm requirements; attach separately): ${item.documents.map(d => d.en).join(', ')}\n${phone ? 'May we record the answer, division and date in our internal log? Please advise on documents and next steps.' : 'Please reply with the requirements and answers above. Fill sender details before sending.'}`
}

export function inquiryCallRequest(item: Inquiry, site: Site, result: Evaluation, a: Assumptions, lang: Lang): VoiceRequest {
  const unknown = text('未入力', 'Not entered')[lang]
  const relevant: VoiceRequest['site'] = item.id === 'fire' || item.id === 'fuel'
    ? { generator_count: result.fit.generators, battery_kWh: a.batteryKwh ?? unknown, fuel_litres: a.fuelLitres ?? unknown, battery_building_m: a.batteryBuildingM, battery_boundary_m: a.batteryBoundaryM, fuel_building_m: a.fuelBuildingM, fuel_boundary_m: a.fuelBoundaryM }
    : item.id === 'utility' ? { requested_kVA: Math.round(result.fit.mva * 1000), indicative_voltage: result.fit.voltage, requested_energization: a.supplyDate || unknown, phasing: a.phasing || unknown }
      : {}
  const contextualRules: Record<string, string[]> = { fire: ['fire-2', 'fire-3'], fuel: ['fire-15', 'fire-16', 'fire-17'], development: ['development-R02', 'development-R03', 'development-R07'] }
  const prediction = item.rules.filter(rule => contextualRules[item.id]?.includes(rule.id)).map(rule => rule.excerpt[lang]).join(' ')
  return {
    office: item.official?.name ?? item.office[lang], division: item.official?.division ?? '', topic: item.topic[lang], language: lang,
    site: { name: site.name[lang], municipality: municipality(site)[lang], location: site.reverseLocality ?? site.location[lang], parcel_area_m2: Math.round(result.areaM2), proposed_use: text('データセンター', 'Data center')[lang], screening_context: item.why[lang], ...relevant },
    questions: item.questions.map((question, index) => ({ id: `${item.id}-${index + 1}`, text: question[lang], prediction: index === 0 && prediction ? `${text('引用上の一般則（敷地への適用は要確認）：', 'Quoted general rules (confirm for this site): ')[lang]}${prediction}` : null })),
    documents: item.documents.map(document => document[lang]),
  }
}

export function answerLog(saved: SavedSite[], data?: MunicipalData | null) {
  return saved.flatMap(candidate => generateInquiries(candidate.site, candidate.evaluation, candidate.assumptions, data).flatMap(item => {
    const record = candidate.inquiries?.[item.id]
    return record && hasRecordedAnswer(record) ? [{ candidate, item, record, officeKey: item.id === 'utility' ? utility(candidate.site).en : municipality(candidate.site).ja }] : []
  }))
}
