import { useEffect, useRef, useState } from 'react'
import { area } from '@turf/turf'
import { DEFAULTS, FACILITY_MIN_HA } from '../config'
import { collectEvidence, REGIONS, samplePolygon, SAMPLES } from '../data'
import { evaluate } from '../engine/evaluate'
import { agentApiStatus, interpretWithAgentApi } from '../engine/agentApi'
import type { Assumptions, Evaluation, Evidence, Lang, Nearest, Sample, Text, UtilityArea, Verdict } from '../types'
import { text } from '../types'
import { PikaAvatar } from './PikaAvatar'
import { SiteBackdrop } from './SiteBackdrop'
import '../agent.css'

type StepKey = 'read' | 'plan' | 'region' | 'power' | 'hazards' | 'site' | 'regulation' | 'fit' | 'outreach'
type Phase = 'idle' | 'running' | 'done' | 'error'
type Request = { prompt: string; mw: number; region: string; matched: boolean; facilityType: Assumptions['facilityType'] }

const STEPS: { key: StepKey; agent: AgentKey | null; running: Text; done: Text }[] = [
  { key: 'read', agent: null, running: text('依頼を読んでいます…', 'Reading your request…'), done: text('依頼を読み取りました', 'Read your request') },
  { key: 'plan', agent: null, running: text('調査を計画しています…', 'Planning the search…'), done: text('調査を計画しました', 'Planned the search') },
  { key: 'region', agent: 'land', running: text('候補地域を探しています…', 'Finding candidate regions…'), done: text('候補地域を特定しました', 'Matched a region') },
  { key: 'power', agent: 'grid', running: text('送電線・変電所を確認中…', 'Checking power lines and substations…'), done: text('送電線・変電所を確認しました', 'Checked power lines and substations') },
  { key: 'hazards', agent: 'hazard', running: text('浸水・津波・土砂災害を確認中…', 'Checking flood, tsunami and landslide maps…'), done: text('災害リスクを確認しました', 'Checked hazard maps') },
  { key: 'site', agent: 'land', running: text('地形・敷地を確認中…', 'Checking terrain and parcel shape…'), done: text('地形・敷地を確認しました', 'Checked terrain and parcel') },
  { key: 'regulation', agent: 'land', running: text('用途地域を確認中…', 'Checking zoning…'), done: text('用途地域を確認しました', 'Checked zoning') },
  { key: 'fit', agent: 'grid', running: text('施設配置を試算中…', 'Test-fitting the facility…'), done: text('施設配置を試算しました', 'Test-fitted the facility') },
  { key: 'outreach', agent: 'outreach', running: text('自治体・事業者への問い合わせを作成中…', 'Drafting inquiries to departments…'), done: text('問い合わせを作成しました', 'Drafted inquiries to departments') },
]
type AgentKey = 'grid' | 'hazard' | 'land' | 'outreach'
const AGENTS: { key: AgentKey; name: Text; x: number; y: number }[] = [
  { key: 'grid', name: text('電力', 'Grid'), x: 46, y: 34 },
  { key: 'hazard', name: text('災害', 'Hazards'), x: 194, y: 34 },
  { key: 'land', name: text('土地・規制', 'Land & zoning'), x: 46, y: 146 },
  { key: 'outreach', name: text('問い合わせ', 'Outreach'), x: 194, y: 146 },
]
const REGION_WORDS: [string, RegExp][] = [
  ['ishikari', /hokkaido|ishikari|sapporo|北海道|石狩|札幌/i],
  ['inzai', /chiba|inzai|shiroi|千葉|印西|白井/i],
  ['tama', /tokyo|tama|sagamihara|東京|多摩|相模原/i],
  ['osaka', /osaka|ibaraki|keihanna|kyoto|大阪|茨木|京阪奈|京都/i],
  ['kitakyushu', /kyushu|fukuoka|kitakyushu|九州|福岡|北九州/i],
]
const SUGGESTIONS: Text[] = [
  text('北海道に5MWのデータセンターを建てたい', 'I would like to build a 5 MW data center in Hokkaido'),
  text('千葉の印西付近でコンテナ型データセンター', 'A container data center near Inzai, Chiba'),
  text('大阪近郊に30MWのAIデータセンター', 'A 30 MW AI data center near Osaka'),
]
const VERDICT: Record<Verdict, Text> = { pass: text('問題なし', 'Clear'), caution: text('要確認', 'Check'), fail: text('懸念あり', 'Issue'), unknown: text('不明', 'Unknown') }

export function parseRequest(prompt: string): Request {
  const number = (pattern: RegExp) => { const m = prompt.replace(/,/g, '').match(pattern); return m ? Number(m[1]) : null }
  const mw = number(/(\d+(?:\.\d+)?)\s*(?:mw|メガ|メガワット)/i)
    ?? (number(/(\d+(?:\.\d+)?)\s*million\s*(?:w|watts?)\b/i))
    ?? ((v => v === null ? null : v * 10)(number(/(\d+(?:\.\d+)?)\s*万\s*kw/i)))
    ?? ((v => v === null ? null : v / 100)(number(/(\d+(?:\.\d+)?)\s*万\s*w/i)))
    ?? ((v => v === null ? null : v / 1000)(number(/(\d+(?:\.\d+)?)\s*kw/i)))
  const hit = REGION_WORDS.find(([, pattern]) => pattern.test(prompt))
  return { prompt, mw: mw && mw > 0 ? Math.min(500, Math.round(mw * 10) / 10) : DEFAULTS.targetMw, region: hit?.[0] ?? 'ishikari', matched: !!hit, facilityType: /container|modular|コンテナ|モジュール/i.test(prompt) ? 'container' : /small|小規模/i.test(prompt) ? 'small' : 'campus' }
}

const km = (n: Nearest | null | undefined) => n ? `${n.km.toFixed(1)} km` : null
const kv = (n: Nearest | null | undefined) => { const v = n?.maxVoltage ?? n?.voltage; return v ? `${v >= 1000 ? Math.round(v / 1000) : v} kV` : '' }
const elapsed = (ms: number) => `${(ms / 1000).toFixed(1)}s`

export function AgentHome({ lang, onOpenSite, onSkip, onLang }: { lang: Lang; onOpenSite: (sample: Sample, assumptions: Assumptions) => void; onSkip: () => void; onLang: () => void }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [input, setInput] = useState('')
  const [request, setRequest] = useState<Request | null>(null)
  const [step, setStep] = useState(0)
  const [times, setTimes] = useState<Partial<Record<StepKey, number>>>({})
  const [result, setResult] = useState<{ evaluation: Evaluation; evidence: Evidence; sample: Sample; assumptions: Assumptions } | null>(null)
  const [error, setError] = useState(false)
  const [clock, setClock] = useState(0)
  const run = useRef(0)
  const activeRun = useRef<AbortController | null>(null)
  const started = useRef(0)
  const thread = useRef<HTMLDivElement>(null)
  const t = (value: Text) => value[lang]

  useEffect(() => () => { run.current++; activeRun.current?.abort() }, [])
  useEffect(() => {
    if (phase !== 'running') return
    const timer = setInterval(() => setClock(performance.now() - started.current), 100)
    return () => clearInterval(timer)
  }, [phase])
  useEffect(() => { thread.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [step, phase, result])

  const start = async (prompt: string) => {
    const trimmed = prompt.trim()
    if (!trimmed) return
    activeRun.current?.abort()
    const id = ++run.current
    let parsed = parseRequest(trimmed)
    setRequest(parsed); setInput(''); setPhase('running'); setStep(0); setTimes({}); setResult(null); setError(false)
    started.current = performance.now()
    const abort = new AbortController()
    activeRun.current = abort
    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(30000)])
    const apiStatus = await agentApiStatus(signal)
    const interpretation = apiStatus?.enabled ? await interpretWithAgentApi(trimmed, signal) : null
    if (id !== run.current) return
    // The primary surface handles screening; the map retains the other manual tools.
    const screen = interpretation?.commands.find(command => command.type === 'screen')
    const region = interpretation?.commands.find(command => command.type === 'region')
    const selected = interpretation?.commands.find(command => command.type === 'sample')
    const requestedSample = selected?.type === 'sample' ? SAMPLES.find(sample => sample.id === selected.id) : undefined
    const interpretedRegion = screen?.type === 'screen' ? screen.region : region?.type === 'region' ? region.id : requestedSample?.region
    if (interpretedRegion) parsed = { ...parsed, region: interpretedRegion, matched: true }
    if (screen?.type === 'screen' && screen.mw) parsed = { ...parsed, mw: screen.mw }
    setRequest(parsed)
    const sample = requestedSample ?? SAMPLES.find(s => s.region === parsed.region) ?? SAMPLES[0]
    const assumptions = { ...DEFAULTS, targetMw: parsed.mw, facilityType: parsed.facilityType, minAreaHa: FACILITY_MIN_HA[parsed.facilityType] }
    const done = new Set<StepKey>(['read', 'plan', 'region'])
    let failed = false
    let collected: Evidence | null = null
    const work = collectEvidence(samplePolygon(sample), stage => done.add(stage as StepKey), signal, false)
      .then(evidence => {
        collected = evidence
        done.add('power'); done.add('hazards'); done.add('site'); done.add('regulation')
        const evaluation = evaluate(samplePolygon(sample), assumptions, evidence)
        done.add('fit'); done.add('outreach')
        return evaluation
      })
    work.catch(() => { failed = true })
    for (let i = 0; i < STEPS.length; i++) {
      const key = STEPS[i].key
      setStep(i)
      const begin = performance.now()
      const minimum = key === 'read' ? 700 : key === 'outreach' ? 1400 : 900
      while (!done.has(key) || performance.now() - begin < minimum) {
        if (id !== run.current) { abort.abort(); return }
        if (failed || signal.aborted) break
        await new Promise(resolve => setTimeout(resolve, 60))
      }
      if (failed || signal.aborted) break
      setTimes(previous => ({ ...previous, [key]: performance.now() - begin }))
    }
    try {
      const evaluation = await work
      if (id !== run.current || !collected) return
      setResult({ evaluation, evidence: collected, sample, assumptions })
    } catch {
      if (id === run.current) setError(true)
    }
    if (id === run.current) { if (!failed) setStep(STEPS.length); setPhase(failed ? 'error' : 'done'); setClock(performance.now() - started.current) }
  }
  const reset = () => { activeRun.current?.abort(); run.current++; setPhase('idle'); setRequest(null); setResult(null); setStep(0) }

  const evaluation = result?.evaluation
  const asks = result ? outreach(result.evaluation, result.evidence, result.assumptions) : []
  const region = REGIONS.find(r => r.id === request?.region)
  const category = (id: string) => evaluation?.categories.find(c => c.id === id)
  const supply = evaluation ? evaluation.nearestSupply ?? evaluation.nearest66 ?? evaluation.nearest154 ?? evaluation.nearestLine : null
  const meta: Partial<Record<StepKey, string>> = request ? {
    read: `${request.mw} MW · ${region ? t(region.name) : ''}`,
    plan: lang === 'ja' ? '4エージェント並列' : '4 agents in parallel',
    region: result ? `${t(region?.name ?? text('', ''))} · ${(area(samplePolygon(result.sample)) / 10000).toFixed(1)} ha` : '',
    power: evaluation ? [km(supply) && `${km(supply)}${kv(supply) ? ` · ${kv(supply)}` : ''}`, `${result!.evidence.power.assets.features.length} ${lang === 'ja' ? '設備' : 'assets'}`].filter(Boolean).join(' · ') : '',
    hazards: evaluation ? t(VERDICT[category('hazards')?.verdict ?? 'unknown']) : '',
    site: evaluation ? t(VERDICT[category('site')?.verdict ?? 'unknown']) : '',
    regulation: evaluation ? t(VERDICT[category('regulation')?.verdict ?? 'unknown']) : '',
    fit: evaluation ? `${lang === 'ja' ? '最大' : 'up to'} ${evaluation.fit.itMw.toFixed(1)} MW` : '',
    outreach: evaluation ? (lang === 'ja' ? `${asks.length}件` : `${asks.length} departments`) : '',
  } : {}
  const activeAgent = phase === 'running' ? STEPS[step]?.agent : null
  const agentDone = (key: AgentKey) => STEPS.filter(s => s.agent === key).every(s => times[s.key] !== undefined)
  const status = phase === 'running' ? t(STEPS[step]?.running ?? STEPS[0].running) : phase === 'done' ? (lang === 'ja' ? '完了' : 'Done') : phase === 'error' ? (lang === 'ja' ? '調査を完了できませんでした' : 'Research could not finish') : ''

  return <div className={`agent-home agent-${phase}`} data-testid="agent-home">
    <SiteBackdrop quiet={phase !== 'idle'} />
    <header className="agent-top">
      <a className="agent-brand" href={import.meta.env.BASE_URL}><PikaAvatar />PikaSite</a>
      <div className="agent-top-actions">
        {phase !== 'idle' && <button className="agent-ghost" onClick={reset}>{lang === 'ja' ? '＋ 新しい調査' : '+ New search'}</button>}
        <button className="agent-ghost" onClick={onLang}>{lang === 'ja' ? 'English' : '日本語'}</button>
      </div>
    </header>

    {phase === 'idle' ? <section className="agent-hero">
      <PikaAvatar size="hero" />
      <h1>{lang === 'ja' ? '次のデータセンターを、どこに建てますか？' : 'Where will you build your next data center?'}</h1>
      <Composer value={input} onChange={setInput} onSubmit={() => void start(input)} lang={lang} big placeholder={t(SUGGESTIONS[0])} />
    </section> : <>
      <section className="agent-thread" ref={thread} aria-live="polite">
        <p className="agent-bubble">{request?.prompt}</p>
        <p className="agent-say">{lang === 'ja'
          ? `${region ? region.name.ja : ''}で${request?.mw} MWの用地を、電力・災害・土地・規制の4エージェントで同時に調べます。オンラインにない情報は、自治体や電力会社への問い合わせを作成します。`
          : `I'll screen land for a ${request?.mw} MW data center in ${region ? region.name.en : ''} with four agents working at once: grid, hazards, land and zoning, and outreach. For missing information, I'll prepare questions for the departments. Nothing is sent.`}
          {request && !request.matched && <em> {lang === 'ja' ? '（地域名が見つからなかったため北海道から始めます）' : '(No region named, so starting with Hokkaido.)'}</em>}</p>

        <div className={`agent-run ${phase}`}>
          <div className="agent-run-head"><span className={`agent-spinner ${phase}`} /><strong>{lang === 'ja' ? `データセンター用地 · ${request?.mw} MW` : `Data center sites · ${request?.mw} MW`}</strong><span className="agent-clock">{elapsed(clock)}</span></div>
          <div className="agent-run-body">
            <ol className="agent-steps">{STEPS.map((s, i) => {
              const state = i < step || phase === 'done' ? 'done' : i === step ? 'active' : 'todo'
              return <li key={s.key} className={state}><span className="agent-check" aria-hidden="true">{state === 'done' ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 12 4 4L19 6" /></svg> : null}</span><span className="agent-step-label">{t(state === 'done' ? s.done : s.running)}</span><span className="agent-step-meta">{state === 'done' ? (meta[s.key] || (times[s.key] ? elapsed(times[s.key]!) : '')) : ''}</span></li>
            })}</ol>
            <svg className="agent-graph" viewBox="0 0 240 180" role="img" aria-label={lang === 'ja' ? 'エージェントの稼働状況' : 'Agents at work'}>
              {AGENTS.map(a => <line key={a.key} x1="120" y1="90" x2={a.x} y2={a.y} className={activeAgent === a.key ? 'live' : agentDone(a.key) ? 'done' : ''} />)}
              <circle cx="120" cy="90" r="20" className="hub" /><text x="120" y="94" textAnchor="middle" className="hub-label">Pika</text>
              {AGENTS.map(a => <g key={a.key} className={`node ${activeAgent === a.key ? 'live' : agentDone(a.key) ? 'done' : ''}`}><circle cx={a.x} cy={a.y} r="13" /><text x={a.x} y={a.y + (a.y < 90 ? -20 : 30)} textAnchor="middle">{t(a.name)}</text></g>)}
            </svg>
          </div>
        </div>

        {phase === 'error' && error && <div role="alert">
          <p className="agent-say">{lang === 'ja' ? '評価を完了できませんでした。地図ツールで再試行してください。' : 'The evaluation could not finish. Try again in the map tool.'}</p>
          <button className="agent-ghost" data-testid="agent-skip" onClick={onSkip}>{lang === 'ja' ? '地図ツールへ' : 'Map tool'} →</button>
        </div>}
        {phase === 'done' && result && evaluation && <>
          <div className="agent-section-head"><h2>{lang === 'ja' ? '候補地' : 'Candidate sites'}</h2><span className="agent-count">1</span></div>
          <article className="agent-site">
            <div className="agent-site-top">
              <div><h3>{lang === 'ja' ? result.sample.ja.replace(/のサンプル区画$/, '') : result.sample.en}</h3><p>{lang === 'ja' ? result.sample.locationJa : result.sample.locationEn} · {(evaluation.areaM2 / 10000).toFixed(1)} ha · {lang === 'ja' ? '例示区画' : 'illustrative parcel'}</p></div>
              <div className={`agent-score ${evaluation.verdict}`}><strong>{Math.round(evaluation.score)}</strong><span>/100</span></div>
            </div>
            <dl className="agent-facts">
              <div><dt>{lang === 'ja' ? '電力' : 'Grid'}</dt><dd>{km(supply) ? `${km(supply)} ${lang === 'ja' ? 'の変電所・送電線' : 'to nearest supply'}${kv(supply) ? ` (${kv(supply)})` : ''}` : t(VERDICT.unknown)}</dd></div>
              <div><dt>{lang === 'ja' ? '災害' : 'Hazards'}</dt><dd className={category('hazards')?.verdict}>{t(VERDICT[category('hazards')?.verdict ?? 'unknown'])}</dd></div>
              <div><dt>{lang === 'ja' ? '用途地域' : 'Zoning'}</dt><dd className={category('regulation')?.verdict}>{t(VERDICT[category('regulation')?.verdict ?? 'unknown'])}</dd></div>
              <div><dt>{lang === 'ja' ? '配置' : 'Fit'}</dt><dd className={evaluation.fit.targetFits ? 'pass' : 'caution'}>{lang === 'ja' ? `最大 ${evaluation.fit.itMw.toFixed(1)} MW（目標 ${request?.mw} MW ${evaluation.fit.targetFits ? '達成' : '未達'}）` : `Up to ${evaluation.fit.itMw.toFixed(1)} MW (${request?.mw} MW target ${evaluation.fit.targetFits ? 'fits' : 'does not fit'})`}</dd></div>
            </dl>
            <button className="agent-primary" data-testid="agent-open-site" onClick={() => onOpenSite(result.sample, result.assumptions)}>{lang === 'ja' ? '地図で詳しく見る' : 'Open on the map'} →</button>
          </article>

          <div className="agent-section-head"><h2>{lang === 'ja' ? '公開情報では分からないことと、問い合わせ先' : 'What public data can\'t tell us, and who to ask'}</h2><span className="agent-count">{asks.length}</span></div>
          <ul className="agent-outreach">{asks.map(o => <li key={o.key} data-testid={`agent-ask-${o.key}`}>
            <div className="agent-ask-head"><span className={`agent-channel ${o.channel}`}>{o.channel === 'call' ? (lang === 'ja' ? '電話' : 'Call') : (lang === 'ja' ? 'メール' : 'Email')}</span><span className={`agent-state ${o.state}`}>{t(STATE[o.state])}</span></div>
            <dl className="agent-ask">
              <dt>{lang === 'ja' ? '誰に' : 'Who'}</dt><dd><strong>{t(o.who)}</strong></dd>
              <dt>{lang === 'ja' ? '趣旨' : 'Why'}</dt><dd>{t(o.purpose)}</dd>
              <dt>{lang === 'ja' ? '聞くこと' : 'Ask'}</dt><dd><ol>{o.questions.map(q => <li key={q.en}>{t(q)}</li>)}</ol></dd>
            </dl>
          </li>)}</ul>
          <p className="agent-note">{lang === 'ja' ? 'デモ：問い合わせは作成のみで、送信していません。回答が届くとレポートに追記されます。' : 'Demo: inquiries are drafted, not sent. When answers arrive, the agents add them to the report.'}</p>

          <p className="agent-say">{lang === 'ja'
            ? `${result.sample.locationJa}の区画は ${Math.round(evaluation.score)} 点。電力・災害は公開データで確認済みです。用途地域と受電容量は、自治体と電力会社への確認が必要です。問い合わせは未送信です。`
            : `The ${result.sample.locationEn} parcel scores ${Math.round(evaluation.score)}. Grid and hazards are checked against public data; zoning and grid capacity still require answers from the city and power utility. No inquiries have been sent.`}</p>
          <ul className="agent-follow">
            <li><button onClick={() => onOpenSite(result.sample, result.assumptions)}>↳ {lang === 'ja' ? '配置図とレポートを開く' : 'Open the layout and report'}</button></li>
            <li><a href={`${import.meta.env.BASE_URL}?workspace=research`}>{lang === 'ja' ? 'オンライン調査' : 'Web research'}</a></li>
            <li><button onClick={() => void start(lang === 'ja' ? `${request?.mw}MWのコンテナ型データセンターを${result.sample.locationJa}で` : `${request?.mw} MW container data center in ${result.sample.locationEn}`)}>↳ {lang === 'ja' ? 'コンテナ型で再試算' : 'Re-run as a container data center'}</button></li>
            <li><button onClick={reset}>↳ {lang === 'ja' ? '別の地域で探す' : 'Search another region'}</button></li>
          </ul>
        </>}
      </section>
      <div className="agent-dock">
        {status && <p className="agent-status"><span className={`agent-spinner ${phase}`} />{status}</p>}
        <Composer value={input} onChange={setInput} onSubmit={() => void start(input)} lang={lang} placeholder={lang === 'ja' ? 'PikaSiteに質問・指示…' : 'Ask PikaSite…'} />
      </div>
    </>}
  </div>
}

type Outreach = { key: string; who: Text; purpose: Text; questions: Text[]; channel: 'email' | 'call'; state: 'drafted' | 'scheduled' | 'waiting' }
const STATE: Record<Outreach['state'], Text> = { drafted: text('下書き済み', 'Drafted'), scheduled: text('架電予定', 'Call scheduled'), waiting: text('回答待ち · 3営業日', 'Awaiting reply · 3 business days') }
const UTILITY: Record<UtilityArea, Text> = {
  hokkaido: text('北海道電力ネットワーク', 'Hokkaido Electric Power Network'),
  kanto: text('東京電力パワーグリッド', 'TEPCO Power Grid'),
  kansai: text('関西電力送配電', 'Kansai Transmission and Distribution'),
  chubu: text('中部電力パワーグリッド', 'Chubu Electric Power Grid'),
  kyushu: text('九州電力送配電', 'Kyushu Electric Power Transmission and Distribution'),
}
export function outreach(evaluation: Evaluation, evidence: Evidence, assumptions: Assumptions): Outreach[] {
  const supply = evaluation.nearestSupply ?? evaluation.nearest66 ?? evaluation.nearest154 ?? evaluation.nearestLine
  const area = evidence.power.region?.utilityArea
  const utility = area ? UTILITY[area] : text('一般送配電事業者', 'the transmission and distribution utility')
  const mva = (assumptions.targetMw * assumptions.pue / assumptions.powerFactor).toFixed(1)
  const supplyJa = supply ? `地図上で最寄りの受電候補「${supply.name || '名称不明の設備'}」（${kv(supply) || '電圧不明'}、約${km(supply)}）またはその周辺の変電所` : '最寄りの変電所'
  const supplyEn = supply ? `the nearest supply candidate on the map, "${supply.name || 'unnamed asset'}" (${kv(supply) || 'voltage unknown'}, about ${km(supply)} away), or substations near it` : 'the nearest substation'
  const zoning = VERDICT[evaluation.categories.find(c => c.id === 'regulation')?.verdict ?? 'unknown']
  const water = assumptions.coolingType === 'water'
  const list: Outreach[] = [
    { key: 'power', channel: 'email', state: 'drafted',
      who: text(`${utility.ja}（系統連系の事前相談窓口）`, `${utility.en} (grid connection pre-consultation desk)`),
      purpose: text(`公開の系統図では、変電所の空き容量と受電できる時期は分かりません。ここが決まらないと、この区画で${assumptions.targetMw} MW（受電 約${mva} MVA）を動かせるか判断できません。`,
        `Public grid maps don't show spare substation capacity or when power can be delivered. Until that is known, we can't tell whether ${assumptions.targetMw} MW (about ${mva} MVA of supply) can run on this parcel.`),
      questions: [
        text(`${supplyJa}で、約${mva} MVAを受電できる空き容量はありますか。`, `Is there spare capacity for about ${mva} MVA at ${supplyEn}?`),
        text('受電できる最短の時期と、必要になる系統の増強工事を教えてください。', 'What is the earliest energization date, and what grid reinforcement would it need?'),
        text('正式な接続検討の申込方法・費用・回答までの期間を教えてください。', 'How do we apply for a formal connection study, and what are its cost and turnaround?'),
      ] },
    { key: 'zoning', channel: 'call', state: 'drafted',
      who: text('市役所 都市計画課・建築指導課（電話で事前相談を予約）', 'City hall, planning and building divisions (book a pre-consultation by phone)'),
      purpose: text(`公開の用途地域データで分かるのは指定の有無までです（今回の判定：${zoning.ja}）。データセンターを建てられるか、どの建物用途として扱うかは市の判断になります。`,
        `Public zoning data only shows the designation (result here: ${zoning.en}). Whether a data center may be built, and which building use it counts as, is the city's call.`),
      questions: [
        text('この区画の用途地域で、データセンターは建てられますか。建築基準法上どの用途として扱われますか。', 'Can a data center be built under this parcel\'s zoning, and which use class does it fall under?'),
        text('開発許可・農地転用・地区計画など、必要になる手続きはありますか。', 'Which procedures apply: development permit, farmland conversion, district plan?'),
        text('建蔽率・容積率・高さの制限を教えてください。', 'What are the coverage, floor-area and height limits?'),
      ] },
    { key: 'fire', channel: 'email', state: 'drafted',
      who: text('管轄の消防本部 予防課', 'Local fire department, prevention section'),
      purpose: text(`非常用発電機の燃料と蓄電池は危険物として規制される場合があり、必要な離隔や許可は消防との協議で決まります。今の配置図は、燃料 ${assumptions.fuelBoundaryM} m・蓄電池 ${assumptions.batteryBoundaryM} m の離隔を仮定して描いています。`,
        `Generator fuel and batteries can be regulated as hazardous materials, and the required separation and permits are settled with the fire department. The current layout assumes ${assumptions.fuelBoundaryM} m for fuel and ${assumptions.batteryBoundaryM} m for batteries.`),
      questions: [
        text('発電機の燃料タンクと蓄電池に必要な、建物・敷地境界からの離隔距離を教えてください。', 'What separation from buildings and the site boundary do the fuel tanks and batteries need?'),
        text('危険物施設としての許可や届出が必要になる量の目安を教えてください。', 'At what quantities do they need a hazardous-materials permit or filing?'),
        text('消火設備や消防車の進入路について、求められる要件はありますか。', 'What is required for fire suppression and fire-engine access?'),
      ] },
    { key: 'water', channel: 'email', state: 'drafted',
      who: text('市の上下水道の担当部署', 'City water and sewer department'),
      purpose: water
        ? text('水道管の口径や供給の余力は公開されていません。水冷で冷やす想定のため、受けられる水量で冷却方式が決まります。', 'Pipe sizes and spare supply aren\'t published. The design assumes water cooling, so the available supply decides the cooling method.')
        : text('水道管の口径や供給の余力は公開されていません。空冷の想定でも、管理棟の給水と雨水の排水先は確認が必要です。', 'Pipe sizes and spare supply aren\'t published. Even with air cooling, building water supply and stormwater discharge must be confirmed.'),
      questions: [
        text('冷却に必要な水量を、上水または工業用水で受けられますか。', 'Can mains or industrial water supply the cooling demand?'),
        text('引き込める水道管の位置と口径、負担金を教えてください。', 'Where is the nearest main, what is its size, and what connection fee applies?'),
        text('冷却排水や雨水を下水・河川に流せますか。条件はありますか。', 'Can cooling discharge and stormwater go to the sewer or a river, and on what terms?'),
      ] },
  ]
  if (evaluation.farmland?.state === 'detected') list.push({ key: 'farmland', channel: 'call', state: 'drafted',
    who: text('市の農業委員会', 'City agricultural committee'),
    purpose: text('区画に農地が含まれている可能性があります。転用できるかどうかは農業委員会の判断です。', 'The parcel may include farmland, and whether it can be converted is the committee\'s decision.'),
    questions: [
      text('この農地の区分と、転用できるかを教えてください。', 'What is this farmland\'s class, and can it be converted?'),
      text('転用許可の申請の流れと、かかる期間を教えてください。', 'What is the conversion permit process and how long does it take?'),
    ] })
  return list
}

function Composer({ value, onChange, onSubmit, lang, big, placeholder }: { value: string; onChange: (v: string) => void; onSubmit: () => void; lang: Lang; big?: boolean; placeholder: string }) {
  return <form className={`agent-composer ${big ? 'big' : ''}`} onSubmit={event => { event.preventDefault(); onSubmit() }}>
    <textarea data-testid="agent-prompt" aria-label={lang === 'ja' ? '依頼内容' : 'Your request'} value={value} placeholder={placeholder} rows={big ? 3 : 1}
      onChange={event => onChange(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); onSubmit() } }} />
    <button type="submit" className="agent-send" aria-label={lang === 'ja' ? '送信' : 'Send'} disabled={!value.trim()}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M12 19V5m-6 6 6-6 6 6" /></svg></button>
  </form>
}
