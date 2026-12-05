import { createServer, request as httpRequest } from 'node:http'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createAgentApi } from './agent-api'

const FAKE_KEY = `sk-test-${'x'.repeat(40)}`
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const structured = (value: unknown) => ({ status: 'completed', model: 'gpt-6.2-astra', output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: JSON.stringify(value) }] }] })
const PLAN = {
  replyLang: 'ja', understood: '海上・海底にデータセンターを建てられるかを知りたい。', siteKind: 'ocean', region: null, regionNote: '海域のデータは北九州市 響灘の沖合だけです。', mw: null, facility: null,
  items: [
    { title: '水深・海底', why: 'ポッドを置ける水深か。', check: 'seabed', query: '響灘 水深 海底地形' },
    { title: '漁業権', why: '漁業権と重なるか。', check: 'sea_use', query: '響灘 漁業権' },
    { title: '陸揚げと送電網', why: 'ケーブルを陸揚げできるか。', check: 'grid', query: '北九州 変電所 陸揚げ' },
  ],
}
const CONTEXT = { replyLang: 'ja', understood: PLAN.understood, siteKind: 'ocean', region: 'kitakyushu' }

describe('research routes', () => {
  let server: Server
  let port = 0
  const upstream = vi.fn<typeof fetch>()
  const logs: string[] = []
  let handler = createAgentApi({ key: FAKE_KEY, reason: null, log: message => logs.push(message), fetch: upstream })
  beforeAll(async () => {
    server = createServer((request, response) => handler(request, response, () => { response.statusCode = 418; response.end() }))
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
  })
  afterAll(() => new Promise<void>(resolve => server.close(() => resolve())))
  afterEach(() => { upstream.mockReset(); logs.length = 0; handler = createAgentApi({ key: FAKE_KEY, reason: null, log: message => logs.push(message), fetch: upstream }) })

  const post = (path: string, body: unknown) => new Promise<{ status: number; body: unknown }>((resolve, reject) => {
    const data = typeof body === 'string' ? body : JSON.stringify(body)
    const outgoing = httpRequest({ host: '127.0.0.1', port, path, method: 'POST', headers: { Host: `127.0.0.1:${port}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, incoming => {
      const chunks: Buffer[] = []
      incoming.on('data', chunk => chunks.push(chunk))
      incoming.on('end', () => { const raw = Buffer.concat(chunks).toString(); resolve({ status: incoming.statusCode ?? 0, body: raw ? JSON.parse(raw) : null }) })
    })
    outgoing.on('error', reject)
    outgoing.end(data)
  })

  it('plans research for the question and forces ocean sites onto the sea-area region', async () => {
    upstream.mockResolvedValueOnce(reply(structured(PLAN)))
    const result = await post('/api/agent/research/plan', { text: '海にデータセンター建てたいです。' })
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ version: 1, model: 'gpt-6.2-astra', siteKind: 'ocean', region: 'kitakyushu', items: [{ check: 'seabed' }, { check: 'sea_use' }, { check: 'grid' }] })
    const [url, init] = upstream.mock.calls[0]
    expect(url).toBe('https://api.openai.com/v1/responses')
    const sent = JSON.parse(init!.body as string)
    expect(sent).toMatchObject({ model: 'gpt-6.2-astra', store: false, input: '海にデータセンター建てたいです。', text: { format: { type: 'json_schema', strict: true } } })
    expect((init!.headers as Record<string, string>).Authorization).toBe(`Bearer ${FAKE_KEY}`)
    expect(logs.join('\n')).not.toContain(FAKE_KEY)
  })

  it('rejects a plan whose items fall outside the contract', async () => {
    upstream.mockResolvedValueOnce(reply(structured({ ...PLAN, items: [{ ...PLAN.items[0], check: 'astrology' }, PLAN.items[1]] })))
    expect((await post('/api/agent/research/plan', { text: '海に建てたい' })).body).toEqual({ error: 'invalid_output' })
  })

  it('researches one item with web search and keeps only public cited sources', async () => {
    upstream.mockResolvedValueOnce(reply({
      status: 'completed', model: 'gpt-6.2-astra',
      output: [
        { type: 'web_search_call', status: 'completed' },
        { type: 'message', content: [{ type: 'output_text', text: '響灘の沖合は水深20〜30 m程度とされています。', annotations: [
          { type: 'url_citation', url: 'https://www1.kaiho.mlit.go.jp/example', title: '海上保安庁' },
          { type: 'url_citation', url: 'http://127.0.0.1/secret', title: 'local' },
        ] }] },
      ],
    }))
    const result = await post('/api/agent/research/item', { text: '海に建てたい', plan: CONTEXT, item: PLAN.items[0] })
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ summary: expect.stringContaining('水深'), sources: [{ url: 'https://www1.kaiho.mlit.go.jp/example', title: '海上保安庁' }] })
    const sent = JSON.parse(upstream.mock.calls[0][1]!.body as string)
    expect(sent).toMatchObject({ tools: [{ type: 'web_search' }], tool_choice: 'required' })
  })

  it('refuses an item finding without a completed search or citations', async () => {
    upstream.mockResolvedValueOnce(reply({ status: 'completed', model: 'gpt-6.2-astra', output: [{ type: 'message', content: [{ type: 'output_text', text: 'uncited guess', annotations: [] }] }] }))
    expect((await post('/api/agent/research/item', { text: '海に建てたい', plan: CONTEXT, item: PLAN.items[0] })).body).toEqual({ error: 'invalid_output' })
  })

  it('answers from the evaluation and findings, dropping findings for unknown items', async () => {
    upstream.mockResolvedValueOnce(reply(structured({
      answer: '響灘の沖合なら、水深30 mの海底にポッド12基を置ける試算です。', nextSteps: ['漁協に相談する'],
      findings: [{ index: 0, status: 'answered', result: '水深30 m（仮定）。' }, { index: 9, status: 'open', result: 'ignored' }],
      inquiries: [{ who: '地元の漁業協同組合', channel: 'phone', purpose: '漁業権の範囲が非公開です。', questions: ['漁業権は設定されていますか。'] }],
    })))
    const site = { site: '響灘 沖合', kind: 'ocean', score: 62, ocean: { pods: 12, depthM: 30 } }
    const result = await post('/api/agent/research/answer', { text: '海に建てたい', plan: { ...CONTEXT, items: PLAN.items }, site, findings: [{ index: 0, summary: '水深は20〜30 m。', sources: [{ url: 'https://example.go.jp/a', title: 'a' }] }] })
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ answer: expect.stringContaining('ポッド12基'), findings: [{ index: 0, status: 'answered' }], inquiries: [{ channel: 'phone' }] })
    expect((result.body as { findings: unknown[] }).findings).toHaveLength(1)
    const input = JSON.parse(JSON.parse(upstream.mock.calls[0][1]!.body as string).input)
    expect(input.site).toEqual(site)
  })

  it('validates request bodies and stays off without a key', async () => {
    expect((await post('/api/agent/research/plan', { text: '' })).status).toBe(400)
    expect((await post('/api/agent/research/item', { text: 'x', plan: { ...CONTEXT, region: 'mars' }, item: PLAN.items[0] })).status).toBe(400)
    expect((await post('/api/agent/research/answer', { text: 'x', plan: { ...CONTEXT, items: PLAN.items }, site: { big: 'x'.repeat(13_000) }, findings: [] })).status).toBe(400)
    expect(upstream).not.toHaveBeenCalled()
    handler = createAgentApi({ key: null, reason: 'missing_key', log: () => {}, fetch: upstream })
    expect((await post('/api/agent/research/plan', { text: '海に建てたい' })).status).toBe(503)
  })

  it('reports an upstream failure without leaking the key', async () => {
    upstream.mockResolvedValueOnce(reply({ error: { code: 'invalid_api_key', message: `Incorrect API key provided: ${FAKE_KEY}` } }, 401))
    expect((await post('/api/agent/research/plan', { text: '海に建てたい' }))).toEqual({ status: 502, body: { error: 'upstream_error' } })
    expect(logs.join('\n')).toContain('invalid_api_key')
    expect(logs.join('\n')).not.toContain(FAKE_KEY)
  })
})
