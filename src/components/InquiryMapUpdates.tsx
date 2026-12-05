import { useEffect, useRef, useState } from 'react'
import { bbox, pointOnFeature } from '@turf/turf'
import type { Map as GLMap } from 'maplibre-gl'
import type { InquiryMapUpdate } from '../engine/inquiryMap'
import type { Lang, Site } from '../types'
import { text } from '../types'
import { Icon } from './ui'
import './inquiryMap.css'

type Props = { map: GLMap; site: Site; update: InquiryMapUpdate; lang: Lang; onHide: () => void }
const labels = { differs: text('変更あり', 'Changed'), new_info: text('新しい情報', 'New information'), matches: text('予測と一致', 'Matches prediction') }

/** Every outline and pin is projected from the selected parcel, so it follows pan, tilt and zoom. */
export function InquiryMapUpdates({ map, site, update, lang, onHide }: Props) {
  const outline = useRef<SVGPathElement>(null)
  const connector = useRef<SVGPathElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLElement>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [replay, setReplay] = useState<number | null>(null)
  const answers = update.rows.filter(row => row.answer?.trim())
  const visible = replay === null ? answers : answers.slice(0, replay)
  const active = visible.find(row => row.id === selected) ?? visible.at(-1)
  const open = update.rows.length - visible.length
  const state = replay !== null ? 'replay' : update.state
  const complete = update.state === 'saved' && replay === null && visible.length > 0
  const changeKey = `${update.callId}:${active?.id}:${active?.answer}:${state}`

  useEffect(() => {
    const project = () => {
      const rings = site.polygon.geometry.coordinates.map(ring => ring.map(p => map.project([p[0], p[1]])))
      outline.current?.setAttribute('d', rings.map(ring => `M${ring.map(p => `${p.x},${p.y}`).join(' L')}Z`).join(' '))
      const center = pointOnFeature(site.polygon).geometry.coordinates
      const p = map.project([center[0], center[1]])
      if (pin.current) pin.current.style.transform = `translate(${p.x}px, ${p.y}px)`
      const panel = card.current
      if (panel) {
        const x = panel.offsetLeft + panel.offsetWidth / 2, y = panel.offsetTop + panel.offsetHeight
        connector.current?.setAttribute('d', `M${x},${y} C${x},${y + 35} ${p.x},${p.y - 65} ${p.x},${p.y}`)
      }
    }
    map.on('render', project)
    const observer = new ResizeObserver(project)
    if (card.current) observer.observe(card.current)
    project()
    return () => { map.off('render', project); observer.disconnect() }
  }, [map, site.polygon])

  useEffect(() => {
    const frame = () => {
      const [w, s, e, n] = bbox(site.polygon)
      const height = map.getContainer().clientHeight
      const mobile = window.innerWidth <= 600 && update.live
      map.fitBounds([[w, s], [e, n]], { padding: { left: 45, right: 45, top: Math.min(350, height * .48), bottom: mobile ? height * .38 : Math.min(170, height * .22) }, maxZoom: 18,
        pitch: 40, bearing: -18, duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000 })
    }
    frame()
    map.on('resize', frame)
    return () => { map.off('resize', frame) }
  }, [map, site.polygon, update.callId, update.live])

  useEffect(() => {
    if (replay === null) return
    const timer = setTimeout(() => setReplay(replay >= answers.length ? null : replay + 1), 1700)
    return () => clearTimeout(timer)
  }, [replay, answers.length])

  const heading = replay !== null ? text('保存済みの更新を再生中', 'Replaying saved update')
    : update.state === 'unsaved' ? text('保存待ちの回答', 'Answer waiting to be saved')
      : complete ? text('この候補地に回答を保存', 'Answer saved to this site')
        : visible.length ? text('通話から新しい回答', 'New answer from the call')
          : update.state === 'saved' ? text('新しい回答はありません', 'No new answers') : text('この候補地を確認中', 'Checking this site')

  return <div className={`inquiry-map-overlay ${complete ? 'is-saved' : ''} ${visible.length ? 'has-answer' : ''}`} data-testid="inquiry-map-update" data-state={state} data-site-id={site.id}>
    <svg className="inquiry-map-geometry" aria-hidden="true"><path ref={outline} className="inquiry-parcel-glow" fillRule="evenodd" /><path ref={connector} className="inquiry-map-connector" key={changeKey} /></svg>
    <div ref={pin} className="inquiry-site-anchor" data-testid="inquiry-map-pin">
      <div className="inquiry-site-pulse" key={changeKey}><i /><i /><span><Icon name={complete ? 'check' : 'phone'} size={19} /></span></div>
      <span className="inquiry-site-badge">{visible.length} / {update.rows.length} {text('回答', 'answered')[lang]}{open > 0 && <> · {open} {text('未確認', 'open')[lang]}</>}</span>
    </div>
    <section ref={card} className="inquiry-map-card" aria-label={text('地図上の情報更新', 'Site update on map')[lang]}>
      <div className="inquiry-map-kicker"><span className="inquiry-map-signal"><Icon name={complete ? 'check' : 'phone'} size={13} />{replay !== null ? 'REPLAY' : update.live && update.state === 'listening' ? 'LIVE' : complete ? 'SAVED' : 'CALL'}</span><span>{text('デモ通話の回答', 'DEMO CALL EVIDENCE')[lang]}</span>{!update.live && <button className="icon-button" onClick={onHide} aria-label={text('地図の更新表示を閉じる', 'Hide map update')[lang]}><Icon name="close" size={13} /></button>}</div>
      <h3 aria-live="polite">{heading[lang]}</h3>
      <div className="inquiry-map-site"><Icon name="pin" size={13} /><strong>{site.name[lang]}</strong><span>{update.topic[lang]}</span></div>
      <div className="inquiry-map-answer" key={changeKey}>
        {active ? <>
          <div className="inquiry-map-change"><span>{labels[active.comparison ?? 'new_info'][lang]}</span><span>{String(update.rows.findIndex(row => row.id === active.id) + 1).padStart(2, '0')}</span></div>
          <p className="inquiry-map-answer-text">{active.answer}</p>
          <details><summary>{text('質問と通話前の情報', 'Question & previous information')[lang]}</summary><p>{active.question}</p><p>{active.before ?? text('以前の情報は未保存', 'No earlier information retained')[lang]}</p></details>
        </> : <p className="inquiry-map-waiting">{text('回答が届くと、この敷地の情報に表示します。', 'Answers appear here, anchored to this parcel.')[lang]}</p>}
      </div>
      <div className="inquiry-map-questions" aria-label={text('質問ごとの状況', 'Question status')[lang]}>{update.rows.map((row, index) => {
        const known = visible.some(answer => answer.id === row.id)
        return <button key={row.id} disabled={!known} aria-label={`${index + 1}. ${row.question}`} aria-pressed={active?.id === row.id} className={known ? `known ${row.comparison ?? 'new_info'}` : 'open'} onClick={() => setSelected(row.id)}><Icon name={known ? 'check' : 'info'} size={12} />{String(index + 1).padStart(2, '0')}</button>
      })}<span>{open > 0 ? text(`${open}件は未確認のまま`, `${open} still open`)[lang] : text('すべて回答あり', 'All questions answered')[lang]}</span></div>
      <footer><span>{update.office[lang]}</span>{update.date && <time>{new Date(update.date).toLocaleDateString(lang === 'ja' ? 'ja-JP' : 'en-GB')}</time>}
        {update.state === 'saved' && answers.length > 0 && <button className="text-button" onClick={() => { setSelected(null); setReplay(replay === null ? 0 : null) }}>{(replay === null ? text('地図の更新を再生', 'Replay map update') : text('再生を終了', 'Stop replay'))[lang]}<Icon name="arrow" size={13} /></button>}
      </footer>
    </section>
  </div>
}
