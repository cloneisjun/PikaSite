import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { excerpts } from './inzai-verified-excerpts.mjs'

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
  data.offices.forEach((office, index) => {
    const sources = (Array.isArray(office.source) ? office.source : [office.source]).map(source)
    const quoted = sources.flatMap(source => source.quotes).filter(quote => typeof quote === 'string').map(quote => quote.normalize('NFKC'))
    const phone = office.public_phone, email = office.public_email
    const digits = value => value.replace(/[^\d]/g, '')
    offices.push({
      id: `${topic}-${office.id ?? index}`, name: office.name,
      division: topic === 'development' && ['O06', 'O08'].includes(office.id) ? office.division.replace(/^県土整備部/, '') : office.division,
      url: office.official_page_url,
      ...(/^\+?[\d-]+$/.test(phone ?? '') && quoted.some(quote => digits(quote).includes(digits(phone))) ? { phone } : {}),
      ...(/^[\w.%+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email ?? '') && quoted.some(quote => quote.includes(email)) ? { email } : {}),
      sources,
    })
  })
  data.rules.forEach((rule, index) => {
    const id = `${topic}-${rule.id ?? index}`
    if (!Object.hasOwn(excerpts, id)) return
    const [ja, en, indices] = excerpts[id]
    rules.push({ id, topic: rule.topic, excerpt: { ja, en }, sources: (indices ? indices.map(i => rule.source[i]) : rule.source).map(source) })
  })
}
if (rules.some(rule => rule.sources.some(source => !source.url || !source.title || !source.retrievedAt))) throw new Error('Incomplete source metadata')
if (rules.length !== Object.keys(excerpts).length) throw new Error('An allowed Inzai excerpt lost its research source')
await mkdir('public/data/municipal', { recursive: true })
await writeFile('public/data/municipal/inzai.json', `${JSON.stringify({ municipality: '印西市', retrievedAt: '2026-12-05', offices, rules }, null, 2)}\n`)
console.log(`Prepared Inzai: ${offices.length} offices, ${rules.length} sourced rules; no downloaded documents bundled.`)
