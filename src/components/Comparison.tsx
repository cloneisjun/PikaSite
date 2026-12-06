import { lotText } from '../engine/lots'
import { lotsLabel } from '../engine/checklist'
import { useState } from 'react'
import type { Lang, SavedSite } from '../types'
import { CATEGORY_LABELS, tr, VERDICTS } from '../i18n'
import { Icon, Modal } from './ui'
import { jstDate } from '../format'
import { ASSUMPTION_FIELDS, PRIORITIES, priorityLabel } from '../config'
import { generateInquiries, inquiryProgress } from '../engine/inquiries'
import { hasRecordedUtilityValues } from '../engine/inquiryAnswers'
import { FACILITY_LABELS } from './FacilityEditor'

export function Comparison({ saved, onOpen, onRemove, onClose, lang }: { saved: SavedSite[]; onOpen: (site: SavedSite) => void; onRemove: (id: string) => void; onClose: () => void; lang: Lang }) {
  const [sort, setSort] = useState('score')
  const ordered = [...saved].sort((a, b) => sort === 'score' ? b.evaluation.score - a.evaluation.score : sort === 'capacity' ? b.evaluation.fit.itMw - a.evaluation.fit.itMw : b.savedAt.localeCompare(a.savedAt))
  const different = saved.some(s => (s.assumptions.scoringPriority ?? 'standard') !== (saved[0].assumptions.scoringPriority ?? 'standard')
    || ASSUMPTION_FIELDS.some(field => s.assumptions[field.key] !== saved[0].assumptions[field.key]))
  const rows = [
    { label: priorityLabel[lang], render: (s: SavedSite) => PRIORITIES[s.assumptions.scoringPriority ?? 'standard'][lang] },
    { label: lotsLabel[lang], render: (s: SavedSite) => lotText(s.evaluation.siteLots)[lang] },
    { label: lang === 'ja' ? '照会進捗' : 'Inquiry progress', render: (s: SavedSite) => inquiryProgress(generateInquiries(s.site, s.evaluation, s.assumptions), s.inquiries, lang) },
    { label: lang === 'ja' ? '施設タイプ' : 'Facility type', render: (s: SavedSite) => `${FACILITY_LABELS[s.assumptions.facilityType][lang]}${s.evaluation.fit.moduleCount !== undefined ? ` · ${s.evaluation.fit.moduleCount}` : ''}` },
    { label: lang === 'ja' ? '電力会社回答：容量/受電時期/負担金' : 'Utility reply: capacity / energization / charge', render: (s: SavedSite) => {
      const reply = s.inquiries?.utility
      return hasRecordedUtilityValues(reply) ? `${reply?.capacityKva || '—'} kVA / ${reply?.energizationDate || '—'} / ${reply?.contributionYen || '—'} JPY` : '— kVA / — / — JPY'
    } },
    { label: tr('summary', lang), render: (s: SavedSite) => <><span className={`badge ${s.evaluation.verdict}`}>{VERDICTS[s.evaluation.verdict][lang]}</span>{s.evaluation.knockouts[0] && <p className="comparison-primary-blocker">{s.evaluation.knockouts[0][lang]}</p>}</> },
    { label: tr('score', lang), render: (s: SavedSite) => <><strong className={`comparison-score mono ${s.evaluation.knockouts.length ? 'reference' : ''}`}>{s.evaluation.score}<small>/100</small></strong>{s.evaluation.knockouts.length > 0 && <p className="muted small">{tr('referenceScore', lang)}</p>}</> },
    { label: tr('capacity', lang), render: (s: SavedSite) => <><span className="mono">{s.evaluation.fit.itMw.toFixed(1)} MW</span>{s.evaluation.knockouts.length > 0 && <small>{tr('blockedCapacity', lang)}</small>}{s.evaluation.fit.platformWarning && <small>{s.evaluation.fit.platformWarning[lang]}</small>}</> },
    { label: lang === 'ja' ? '既存道路・建物' : 'Existing roads / buildings', render: (s: SavedSite) => s.evaluation.categories.find(c => c.id === 'site')?.metrics.find(m => m.id === 'existingFeatures')?.value[lang] ?? (lang === 'ja' ? '不明 — 現地確認' : 'Unknown — check on site') },
    { label: tr('layout', lang), render: (s: SavedSite) => tr(s.evaluation.fit.edited ? 'editedLayout' : 'generatedLayout', lang) },
    { label: tr('siteArea', lang), render: (s: SavedSite) => <span className="mono">{(s.evaluation.areaM2 / 10000).toFixed(2)} ha</span> },
    { label: tr('location', lang), render: (s: SavedSite) => s.site.location[lang] },
    { label: tr('completeness', lang), render: (s: SavedSite) => <span className="mono">{s.evaluation.completeness}%</span> },
    { label: tr('savedAssumptions', lang), render: (s: SavedSite) => <span className="scenario-summary">{s.assumptions.facilityType === 'container' ? `${s.evaluation.fit.moduleCount ?? 0} × ${s.assumptions.modules.find(m => m.id === s.assumptions.moduleId)!.itKw} kW` : `${s.assumptions.floors}F · ${s.assumptions.rackKw} kW/rack`} · PUE {s.assumptions.pue}<details><summary>{tr('viewSavedAssumptions', lang)}</summary>{ASSUMPTION_FIELDS.map(field => <div key={field.key}>{field.label[lang]}: {s.assumptions.facilityType === 'container' && field.key === 'floors' ? 1 : s.assumptions[field.key]} {field.unit}</div>)}</details></span> },
    ...Object.entries(CATEGORY_LABELS).map(([id, label]) => ({ label: label[lang], render: (s: SavedSite) => {
      const category = s.evaluation.categories.find(c => c.id === id)
      return category ? <><span className="mono">{category.score} / {category.weight}</span><small>{category.metrics.filter(m => m.partial || m.verdict === 'unknown').map(m => m.value[lang]).join(' · ')}</small></> : '—'
    } })),
    { label: tr('critical', lang), render: (s: SavedSite) => <span className="comparison-blockers">{s.evaluation.knockouts.length ? s.evaluation.knockouts.map(r => r[lang]).join(' ') : tr('noBlockers', lang)}</span> },
    { label: tr('evaluated', lang), render: (s: SavedSite) => `${jstDate(s.evaluation.evaluatedAt, lang)} JST` },
  ]
  return <Modal title={tr('comparison', lang)} lang={lang} onClose={onClose} className="comparison-dialog">
    <div className="dialog-content"><div className="comparison-tools"><p className="muted small">{tr('compareHint', lang)}</p><label>{tr('sort', lang)}<select value={sort} onChange={event => setSort(event.target.value)}><option value="score">{tr('sortScore', lang)}</option><option value="capacity">{tr('sortCapacity', lang)}</option><option value="recent">{tr('sortRecent', lang)}</option></select></label></div>
      {different && <div className="notice warning" role="status" data-testid="assumptions-differ">{tr('assumptionsDiffer', lang)}</div>}
      {ordered.length === 0 ? <div className="comparison-empty"><Icon name="compare" size={40} /><p>{tr('noSaved', lang)}</p></div> : <div className="comparison-table-wrap"><table className="comparison-table"><thead><tr><th>PikaSite</th>{ordered.map(s => <th key={s.site.id}><span>{s.site.name[lang]}</span><small>{s.site.location[lang]}</small><button className="icon-button" aria-label={`${tr('remove', lang)} ${s.site.name[lang]} ${s.site.location[lang]}`} onClick={() => onRemove(s.site.id)}><Icon name="close" size={14} /></button></th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.label}><th>{row.label}</th>{ordered.map(s => <td key={s.site.id}>{row.render(s)}</td>)}</tr>)}<tr><th /><>{ordered.map(s => <td key={s.site.id}><button className="button secondary small-button" aria-label={`${tr('openSite', lang)} ${s.site.name[lang]} ${s.site.location[lang]}`} onClick={() => onOpen(s)}>{tr('openSite', lang)}<Icon name="arrow" size={14} /></button></td>)}</></tr></tbody></table></div>}
    </div>
  </Modal>
}
