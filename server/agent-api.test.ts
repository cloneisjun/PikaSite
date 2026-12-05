import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, request as httpRequest } from 'node:http'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createAgentApi, readKeyFile } from './agent-api'
import type { AgentApiOptions } from './agent-api'

const FAKE_KEY = `sk-test-${'x'.repeat(40)}`
const output = (value: unknown, status = 'completed') => ({
  status, model: 'gpt-6.2-astra',
  output: [{ type: 'reasoning', summary: [] }, { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: JSON.stringify(value) }] }],
})
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('key file', () => {
  const directory = mkdtempSync(join(tmpdir(), 'pikasite-agent-'))
  const file = (name: string, content: string) => { const path = join(directory, name); writeFileSync(path, content, { mode: 0o600 }); return path }
  afterAll(() => rmSync(directory, { recursive: true, force: true }))

  it('reads OPENAI_API_KEY and nothing else', () => {
    expect(readKeyFile(file('plain.env', `OPENAI_API_KEY=${FAKE_KEY}\n`))).toBe(FAKE_KEY)
    expect(readKeyFile(file('export.env', `# comment\nOTHER=1\nexport OPENAI_API_KEY="${FAKE_KEY}"\r\n`))).toBe(FAKE_KEY)
    expect(readKeyFile(file('single.env', `OPENAI_API_KEY='${FAKE_KEY}'  `))).toBe(FAKE_KEY)
  })
  it('returns null for a missing file, a missing key or a malformed key', () => {
    expect(readKeyFile(join(directory, 'absent.env'))).toBeNull()
    expect(readKeyFile(file('other.env', 'OPENAI_ORG=1\n'))).toBeNull()
    expect(readKeyFile(file('empty.env', 'OPENAI_API_KEY=\n'))).toBeNull()
    expect(readKeyFile(file('space.env', 'OPENAI_API_KEY=sk-has a space in the middle of it\n'))).toBeNull()
  })
})

describe('agent API middleware', () => {
  let server: Server
  let port = 0
  let options: AgentApiOptions
  let handler: ReturnType<typeof createAgentApi>
  const logs: string[] = []
  const upstream = vi.fn<typeof fetch>()
  const configure = (overrides: Partial<AgentApiOptions> = {}) => {
    options = { key: FAKE_KEY, reason: null, log: message => logs.push(message), fetch: upstream, ...overrides }
    handler = createAgentApi(options)
  }

  beforeAll(async () => {
    server = createServer((request, response) => handler(request, response, () => { response.statusCode = 418; response.end('next') }))
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
  })
  afterAll(() => new Promise<void>(resolve => server.close(() => resolve())))
  afterEach(() => { upstream.mockReset(); logs.length = 0; configure() })
  configure()

  const call = (path: string, { method = 'GET', headers = {}, body }: { method?: string; headers?: Record<string, string>; body?: string } = {}) =>
    new Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: unknown }>((resolve, reject) => {
      const outgoing = httpRequest({ host: '127.0.0.1', port, path, method, headers: { Host: `127.0.0.1:${port}`, ...headers } }, incoming => {
        const chunks: Buffer[] = []
        incoming.on('data', chunk => chunks.push(chunk))
        incoming.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8')
          let parsed: unknown = text
          try { parsed = JSON.parse(text) } catch { /* plain text */ }
          resolve({ status: incoming.statusCode ?? 0, headers: incoming.headers, body: parsed })
        })
      })
      outgoing.on('error', reject)
      outgoing.end(body)
    })
  const interpret = (text: unknown, headers: Record<string, string> = {}) =>
    call('/api/agent/interpret', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ text }) })

  it('leaves every other path to the app', async () => {
    expect((await call('/')).status).toBe(418)
    expect((await call('/api/agents')).status).toBe(418)
  })

  it('reports status without the key', async () => {
    const response = await call('/api/agent/status')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ version: 1, enabled: true, model: 'gpt-6.2-astra', reason: null })
    expect(response.headers['cache-control']).toBe('no-store')
    expect(JSON.stringify(response)).not.toContain(FAKE_KEY)
  })

  it('asks gpt-6.2-astra with low reasoning, no storage and the strict schema, and returns validated commands', async () => {
    upstream.mockResolvedValue(reply(output({ replyLang: 'ko', commands: [{ type: 'region', id: 'inzai' }, { type: 'layers', keys: ['flood'], on: true }] })))
    const response = await interpret(' 인자이로 가서 홍수 켜줘 ')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ version: 1, model: 'gpt-6.2-astra', replyLang: 'ko', commands: [{ type: 'region', id: 'inzai' }, { type: 'layers', keys: ['flood'], on: true }] })
    const [url, init] = upstream.mock.calls[0]
    expect(url).toBe('https://api.openai.com/v1/responses')
    expect((init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${FAKE_KEY}`)
    const sent = JSON.parse(String(init?.body))
    expect(sent).toMatchObject({ model: 'gpt-6.2-astra', reasoning: { effort: 'low' }, store: false, input: '인자이로 가서 홍수 켜줘', text: { format: { type: 'json_schema', strict: true } } })
    expect(sent.instructions).toContain('ishikari')
    expect(JSON.stringify(response.body)).not.toContain(FAKE_KEY)
    expect(logs.join('\n')).not.toContain(FAKE_KEY)
    expect(logs.join('\n')).not.toContain('인자이')
  })

  it('rejects model output outside the allowlist, refusals and incomplete responses', async () => {
    upstream.mockResolvedValueOnce(reply(output({ replyLang: 'en', commands: [{ type: 'region', id: 'tokyo' }] })))
    expect(await interpret('fly to tokyo')).toMatchObject({ status: 502, body: { error: 'invalid_output' } })
    upstream.mockResolvedValueOnce(reply(output({ replyLang: 'en', commands: [] }, 'incomplete')))
    expect(await interpret('fly')).toMatchObject({ status: 502, body: { error: 'invalid_output' } })
    upstream.mockResolvedValueOnce(reply({ status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'no' }] }] }))
    expect(await interpret('fly')).toMatchObject({ status: 502, body: { error: 'invalid_output' } })
    upstream.mockResolvedValueOnce(reply({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: 'not json' }] }] }))
    expect(await interpret('fly')).toMatchObject({ status: 502, body: { error: 'invalid_output' } })
  })

  it('hides upstream error bodies, which can quote part of the key', async () => {
    upstream.mockResolvedValue(reply({ error: { message: `Incorrect API key provided: ${FAKE_KEY.slice(0, 12)}…`, type: 'invalid_request_error', code: 'invalid_api_key' } }, 401))
    const response = await interpret('help')
    expect(response).toMatchObject({ status: 502, body: { error: 'upstream_error' } })
    expect(JSON.stringify(response)).not.toContain('sk-test')
    expect(logs.join('\n')).toContain('HTTP 401 invalid_api_key')
    expect(logs.join('\n')).not.toContain('sk-test')
  })

  it('times out slow upstream calls', async () => {
    configure({ timeoutMs: 50 })
    upstream.mockImplementation((_url, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal!.reason))))
    expect(await interpret('help')).toMatchObject({ status: 504, body: { error: 'upstream_timeout' } })
  })

  it('validates the request before calling OpenAI', async () => {
    const post = (body: string, headers: Record<string, string> = { 'Content-Type': 'application/json' }) => call('/api/agent/interpret', { method: 'POST', headers, body })
    expect(await post('{"text":"help"}', { 'Content-Type': 'text/plain' })).toMatchObject({ status: 415, body: { error: 'unsupported_media_type' } })
    expect(await post('{bad')).toMatchObject({ status: 400, body: { error: 'invalid_request' } })
    expect(await post(JSON.stringify({ text: 'help', extra: true }))).toMatchObject({ status: 400 })
    expect(await post(JSON.stringify({ text: 'a'.repeat(201) }))).toMatchObject({ status: 400 })
    expect(await post(JSON.stringify({ text: 'a'.repeat(3000) }))).toMatchObject({ status: 413, body: { error: 'payload_too_large' } })
    expect(await call('/api/agent/interpret')).toMatchObject({ status: 405, headers: { allow: 'POST' } })
    expect(await call('/api/agent/status', { method: 'POST' })).toMatchObject({ status: 405, headers: { allow: 'GET' } })
    expect(await call('/api/agent/other')).toMatchObject({ status: 404, body: { error: 'not_found' } })
    expect(upstream).not.toHaveBeenCalled()
  })

  it('answers same-machine, same-origin callers only', async () => {
    const origin = `http://127.0.0.1:${port}`
    upstream.mockImplementation(async () => reply(output({ replyLang: 'en', commands: [{ type: 'help' }] })))
    expect((await interpret('help', { Origin: origin, 'Sec-Fetch-Site': 'same-origin' })).status).toBe(200)
    expect((await call('/api/agent/status', { headers: { Host: `localhost:${port}` } })).status).toBe(200)
    const hostile: Record<string, string>[] = [
      { Host: 'attacker.example' },
      { Host: `pikasite.example:${port}` },
      { Origin: 'http://attacker.example' },
      { Origin: `http://localhost:${port}` },
      { Origin: 'null' },
      { 'Sec-Fetch-Site': 'cross-site' },
    ]
    for (const headers of hostile) {
      expect(await interpret('help', headers), JSON.stringify(headers)).toMatchObject({ status: 403, body: { error: 'forbidden' } })
    }
    expect(upstream).toHaveBeenCalledTimes(1)
  })

  it('limits the request rate', async () => {
    let time = 1_000_000
    configure({ rate: { windowMs: 60_000, max: 2, concurrent: 2 }, now: () => time })
    upstream.mockImplementation(async () => reply(output({ replyLang: 'en', commands: [] })))
    expect((await interpret('a')).status).toBe(200)
    expect((await interpret('b')).status).toBe(200)
    const limited = await interpret('c')
    expect(limited).toMatchObject({ status: 429, body: { error: 'rate_limited' }, headers: { 'retry-after': '60' } })
    time += 60_001
    expect((await interpret('d')).status).toBe(200)
  })

  it('is off without a key and never calls OpenAI', async () => {
    configure({ key: null, reason: 'disabled' })
    expect((await call('/api/agent/status')).body).toEqual({ version: 1, enabled: false, model: 'gpt-6.2-astra', reason: 'disabled' })
    expect(await interpret('help')).toMatchObject({ status: 503, body: { error: 'disabled' } })
    expect(upstream).not.toHaveBeenCalled()
  })
})
