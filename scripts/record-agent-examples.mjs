// Records real research-agent runs for the example questions, so the agent screen can show them at once
// (and on GitHub Pages, which has no agent API). Needs a running `npm start` with the agent API connected.
// Usage: node scripts/record-agent-examples.mjs [baseUrl] [id ...]   (default http://127.0.0.1:5173, all examples)
// Naming ids (hokkaido, chiba) re-records only those and keeps the other saved runs.
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://127.0.0.1:5173'
const only = new Set(process.argv.slice(3))
export const EXAMPLES = [
  { id: 'hokkaido', lang: 'ja', prompt: '北海道に5MWのデータセンターを建てたい' },
  { id: 'chiba', lang: 'ja', prompt: '千葉の印西付近でコンテナ型データセンター' },
  { id: 'hokkaido', lang: 'en', prompt: 'I would like to build a 5 MW data center in Hokkaido' },
  { id: 'chiba', lang: 'en', prompt: 'A container data center near Inzai, Chiba' },
]

const status = await fetch(`${base}/api/agent/status`).then(r => r.json()).catch(() => null)
if (!status?.enabled) { console.error(`The agent API at ${base} is not connected; start npm start with a key first.`); process.exit(1) }

const browser = await chromium.launch()
const recorded = []
for (const example of EXAMPLES.filter(e => !only.size || only.has(e.id))) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript(lang => { localStorage.setItem('sitecheck:language:v1', lang); localStorage.setItem('sitecheck:external-services:v1', 'false') }, example.lang)
  const run = { ...example, recordedAt: new Date().toISOString(), plan: null, findings: {}, answer: null }
  page.on('response', async response => {
    const url = response.url()
    if (!url.includes('/api/agent/research/') || !response.ok()) return
    const body = await response.json().catch(() => null)
    if (url.endsWith('/plan')) run.plan = body
    else if (url.endsWith('/item')) run.findings[JSON.parse(response.request().postData() ?? '{}').item?.title] = body
    else if (url.endsWith('/answer')) run.answer = body
  })
  const started = Date.now()
  await page.goto(`${base}/?record=1#agent`)
  await page.getByTestId('agent-prompt').fill(example.prompt)
  await page.getByTestId('agent-prompt').press('Enter')
  await page.getByTestId('agent-open-site').waitFor({ timeout: 240_000 })
  await page.waitForTimeout(500)
  await page.close()
  if (!run.plan || !run.answer) { console.error(`${example.id}/${example.lang}: the AI did not return a plan and an answer; not saved.`); continue }
  // Findings keyed by item index, in the plan's order; a missing one stays null ("could not confirm").
  const findings = run.plan.items.map(item => run.findings[item.title] ?? null)
  recorded.push({ id: run.id, lang: run.lang, prompt: run.prompt, recordedAt: run.recordedAt, plan: run.plan, findings, answer: run.answer })
  console.log(`${example.id}/${example.lang}: ${findings.filter(Boolean).length}/${findings.length} cited findings, ${((Date.now() - started) / 1000).toFixed(0)} s`)
}
await browser.close()
const out = resolve(import.meta.dirname, '../src/data/agent-examples.json')
const kept = only.size ? JSON.parse(await readFile(out, 'utf8').catch(() => '[]')).filter(e => !recorded.some(r => r.id === e.id && r.lang === e.lang)) : []
const order = example => EXAMPLES.findIndex(e => e.id === example.id && e.lang === example.lang)
await writeFile(out, `${JSON.stringify([...kept, ...recorded].sort((a, b) => order(a) - order(b)), null, 1)}\n`)
console.log(`Saved ${recorded.length} examples to ${out}`)
