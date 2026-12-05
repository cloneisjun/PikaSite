import { useEffect, useRef, useState } from 'react'
import { centroid, distance } from '@turf/turf'
import type { Evaluation, Lang, LayoutInput, Text } from '../types'
import type { LayoutAction } from '../engine/layout'
import { ROLE_LABELS, tr } from '../i18n'

export function LayoutEditor({ result, lang, editing, setEditing, layout, reason, onAction, onOption, onReset }: {
  result: Evaluation; lang: Lang; editing: boolean; setEditing: (value: boolean) => void; layout: LayoutInput
  reason: Text | null; onAction: (action: LayoutAction) => void; onOption: (option: LayoutInput['option']) => void; onReset: () => void
}) {
  const modules = result.fit.features.features.filter(f => f.properties.role !== 'road')
  const [selected, setSelected] = useState('')
  const [second, setSecond] = useState('')
  const feedback = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (reason) feedback.current?.scrollIntoView({ block: 'nearest' }) }, [reason])
  useEffect(() => () => setEditing(false), [setEditing])
  const id = modules.some(f => f.properties.id === selected) ? selected : modules[0]?.properties.id ?? ''
  const other = modules.some(f => f.properties.id === second && f.properties.id !== id) ? second : modules.find(f => f.properties.id !== id)?.properties.id ?? ''
  const nudge = (axis: 1 | 3, direction: number) => {
    const feature = modules.find(f => f.properties.id === id)
    if (!feature) return
    const ring = feature.geometry.coordinates[0], [from, to] = [ring[0], ring[axis]]
    const step = direction * 5 / distance(from, to, { units: 'meters' })
    const center = centroid(feature).geometry.coordinates
    onAction({ type: 'move', id, to: [center[0] + (to[0] - from[0]) * step, center[1] + (to[1] - from[1]) * step] })
  }
  return <section className="layout-editor" data-testid="layout-editor">
    <div className="layout-editor-head"><label className="layout-edit-toggle"><input type="checkbox" checked={editing} onChange={e => setEditing(e.target.checked)} />{tr('editLayout', lang)}</label>
      <span className={`layout-state ${result.fit.edited ? 'edited' : ''}`} data-testid="layout-state">{tr(result.fit.edited ? 'editedLayout' : 'generatedLayout', lang)}</span></div>
    {reason && <p ref={feedback} className="layout-feedback error-text" role="status" data-testid="layout-feedback">{reason[lang]}</p>}
    <div className="layout-options">{(['A', 'B', 'C'] as const).map(option => <button key={option} aria-pressed={layout.option === option} onClick={() => onOption(option)}>{tr(`option${option}`, lang)}</button>)}</div>
    {editing && <>
      <p className="small">{tr('layoutDragHint', lang)}</p>
      <div className="layout-actions"><button onClick={() => onAction({ type: 'rotate', degrees: -15 })}>{tr('gridRotateLeft', lang)}</button><button onClick={() => onAction({ type: 'rotate', degrees: 15 })}>{tr('gridRotateRight', lang)}</button></div>
      <label>{tr('selectedModule', lang)}<select value={id} onChange={e => setSelected(e.target.value)}>{modules.map(f => <option key={f.properties.id} value={f.properties.id}>{ROLE_LABELS[f.properties.role][lang]} · {f.properties.id}</option>)}</select></label>
      <div className="layout-actions">{(['gridXBack', 'gridXForward', 'gridYBack', 'gridYForward'] as const).map((key, index) => <button key={key} disabled={!id} onClick={() => nudge(index < 2 ? 1 : 3, index % 2 ? 1 : -1)}>{tr(key, lang)}</button>)}</div>
      <label>{tr('secondModule', lang)}<select value={other} onChange={e => setSecond(e.target.value)}>{modules.filter(f => f.properties.id !== id).map(f => <option key={f.properties.id} value={f.properties.id}>{ROLE_LABELS[f.properties.role][lang]} · {f.properties.id}</option>)}</select></label>
      <div className="layout-actions"><button onClick={() => onAction({ type: 'swap', first: id, second: other })}>{tr('swapModules', lang)}</button><button onClick={() => onAction({ type: 'remove', id })} disabled={!modules.some(f => f.properties.id === id && f.properties.role === 'hall')}>{tr('removeHall', lang)}</button><button onClick={() => onAction({ type: 'add' })}>{tr('addHall', lang)}</button></div>
    </>}
    <button className="text-button" onClick={onReset}>{tr('resetLayout', lang)}</button>
  </section>
}
