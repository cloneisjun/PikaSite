import { readFile, mkdir, writeFile } from 'node:fs/promises'

const offices = [], rules = []
for (const topic of ['fire', 'development', 'utilities']) {
  const markdown = await readFile(`research/inzai/${topic}.md`, 'utf8')
  const block = markdown.match(/```json\s*([\s\S]*?)```/)
  if (!block) throw new Error(`Missing structured research: ${topic}`)
  const data = JSON.parse(block[1])
  const source = entry => {
    const document = data.sources?.[entry.document_id] ?? entry
    return {
      url: document.url, title: document.document_title ?? document.title,
      section: entry.section, quotes: entry.quotes ?? (Array.isArray(entry.quote) ? entry.quote : [entry.quote]),
      retrievedAt: document.retrieved_at ?? document.retrieved_on ?? data.retrieved_on ?? data.retrieval_date,
    }
  }
  data.offices.forEach((office, index) => offices.push({
    id: `${topic}-${office.id ?? index}`, name: office.name, division: office.division,
    url: office.official_page_url, ...(office.public_phone && office.public_phone !== 'not confirmed' ? { phone: office.public_phone } : {}),
    sources: (Array.isArray(office.source) ? office.source : [office.source]).map(source),
  }))
  data.rules.forEach((rule, index) => rules.push({
    id: `${topic}-${rule.id ?? index}`, topic: rule.topic,
    threshold: typeof rule.threshold_figure === 'string' ? rule.threshold_figure : JSON.stringify(rule.threshold_figure),
    finding: rule.screening ?? rule.finding ?? '個別計画への適用・例外は窓口確認 / Confirm applicability and exceptions with the office.',
    sources: rule.source.map(source),
  }))
}
if (rules.some(rule => rule.sources.some(source => !source.url || !source.title || !source.retrievedAt))) throw new Error('Incomplete source metadata')
await mkdir('public/data/municipal', { recursive: true })
await writeFile('public/data/municipal/inzai.json', `${JSON.stringify({ municipality: '印西市', retrievedAt: '2026-12-05', offices, rules }, null, 2)}\n`)
console.log(`Prepared Inzai: ${offices.length} offices, ${rules.length} sourced rules; no downloaded documents bundled.`)
