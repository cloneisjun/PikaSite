/**
 * Local agent API: `GET /api/agent/status`, `POST /api/agent/interpret` and `POST /api/agent/research/{plan,item,answer}`
 * (shared/agent-research.ts) on the Vite dev / preview server and `npm start`.
 * The OpenAI key is read from ~/.config/pikasite/openai.env by this server process only, kept in a closure,
 * and never logged, put in process.env or sent to the browser. Static builds (GitHub Pages) have no such server.
 */
import { readFileSync, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { AGENT_API_VERSION, AGENT_MODEL, fromModelOutput, instructions, outputSchema, parseInterpretRequest } from '../shared/agent-api'
import type { AgentApiError, AgentApiErrorCode, AgentApiStatus, AgentInterpretation } from '../shared/agent-api'
import { parseAnswerRequest, parseItemRequest, parsePlanRequest } from '../shared/agent-research'
import { answerWithOpenAI, itemWithOpenAI, planWithOpenAI } from './agent-research'
import type { Result } from './agent-research'

export const KEY_FILE = join(homedir(), '.config', 'pikasite', 'openai.env')
const RESPONSES_URL = 'https://api.openai.com/v1/responses'
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]'])

export type AgentApiOptions = {
  /** OpenAI key, or null when the API is off. */
  key: string | null
  reason: AgentApiStatus['reason']
  log: (message: string) => void
  fetch?: typeof fetch
  timeoutMs?: number
  bodyLimit?: number
  rate?: { windowMs: number; max: number; concurrent: number }
  /** Research runs its items in parallel, so it allows more requests in flight than interpret. */
  researchRate?: { windowMs: number; max: number; concurrent: number }
  now?: () => number
}
type ResearchRoute = { name: string; bodyLimit: number; timeoutMs: number; parse: (value: unknown) => unknown; call: (request: never, key: string, signal: AbortSignal, fetcher?: typeof fetch) => Promise<Result<object>> }
const RESEARCH_ROUTES: Record<string, ResearchRoute> = {
  '/api/agent/research/plan': { name: 'plan', bodyLimit: 2048, timeoutMs: 45_000, parse: parsePlanRequest, call: planWithOpenAI },
  '/api/agent/research/item': { name: 'item', bodyLimit: 4096, timeoutMs: 90_000, parse: parseItemRequest, call: itemWithOpenAI },
  '/api/agent/research/answer': { name: 'answer', bodyLimit: 24_576, timeoutMs: 75_000, parse: parseAnswerRequest, call: answerWithOpenAI },
}
type Handler = (request: IncomingMessage, response: ServerResponse, next: (error?: unknown) => void) => void
type Upstream = { ok: true; body: AgentInterpretation } | { ok: false; status: 502 | 504; error: AgentApiErrorCode; detail: string }

/** OPENAI_API_KEY from a dotenv-style file, or null if the file or a well-formed key is missing. */
export function readKeyFile(path = KEY_FILE): string | null {
  let source: string
  try { source = readFileSync(path, 'utf8') } catch { return null }
  for (const line of source.split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.*?)\s*$/.exec(line)
    if (!match) continue
    const value = /^(['"])(.*)\1$/.exec(match[1])?.[2] ?? match[1]
    return /^[\x21-\x7e]{20,512}$/.test(value) ? value : null
  }
  return null
}

const isLoopbackAddress = (address: string | undefined) => !!address && (/^(?:::ffff:)?127\.\d+\.\d+\.\d+$/.test(address) || address === '::1')
function hostname(host: string) {
  try { return new URL(`http://${host}`).hostname } catch { return null }
}
/** Same-machine callers only: loopback socket, loopback Host (blocks DNS rebinding) and, from browsers, a same-origin page. */
function trusted(request: IncomingMessage) {
  const host = request.headers.host
  if (!isLoopbackAddress(request.socket.remoteAddress) || !host || !LOOPBACK_HOSTS.has(hostname(host) ?? '')) return false
  const origin = request.headers.origin
  if (origin !== undefined) {
    try { if (new URL(origin).host !== host) return false } catch { return false }
  }
  const site = request.headers['sec-fetch-site']
  return site === undefined || site === 'same-origin' || site === 'none'
}

function send(response: ServerResponse, status: number, body: AgentApiStatus | AgentInterpretation | AgentApiError | object, headers: Record<string, string> = {}) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  for (const [name, value] of Object.entries(headers)) response.setHeader(name, value)
  response.end(JSON.stringify(body))
}

/** UTF-8 body up to `limit` bytes; null if larger or not valid UTF-8. */
function readBody(request: IncomingMessage, limit: number): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    request.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size <= limit) return void chunks.push(chunk)
      request.removeAllListeners('data')
      request.resume()
      resolve(null)
    })
    request.on('end', () => {
      try { resolve(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))) } catch { resolve(null) }
    })
    request.on('error', reject)
  })
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
/** Only short identifiers from an OpenAI error reach the log: messages can quote part of the key. */
const errorCode = (body: unknown) => {
  const code = isRecord(body) && isRecord(body.error) ? body.error.code ?? body.error.type : null
  return typeof code === 'string' && /^[a-z0-9_.-]{1,64}$/i.test(code) ? ` ${code}` : ''
}

/** One Responses API call; the reply is re-validated against the allowlist before it is returned. */
export async function interpretWithOpenAI(text: string, key: string, signal: AbortSignal, fetcher: typeof fetch = fetch): Promise<Upstream> {
  let response: Response
  try {
    response = await fetcher(RESPONSES_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: AGENT_MODEL,
        reasoning: { effort: 'low' },
        store: false,
        instructions: INSTRUCTIONS,
        input: text,
        text: { format: { type: 'json_schema', name: 'pikasite_agent_commands', strict: true, schema: SCHEMA } },
        max_output_tokens: 2000,
      }),
      signal,
    })
  } catch (error) {
    const timedOut = signal.aborted && signal.reason instanceof DOMException && signal.reason.name === 'TimeoutError'
    return timedOut ? { ok: false, status: 504, error: 'upstream_timeout', detail: 'timeout' } : { ok: false, status: 502, error: 'upstream_error', detail: error instanceof Error ? error.name : 'network' }
  }
  let body: unknown
  try { body = await response.json() } catch { body = null }
  if (!response.ok) return { ok: false, status: 502, error: 'upstream_error', detail: `HTTP ${response.status}${errorCode(body)}` }
  if (!isRecord(body) || body.status !== 'completed' || !Array.isArray(body.output)) return { ok: false, status: 502, error: 'invalid_output', detail: `response ${isRecord(body) && typeof body.status === 'string' ? body.status.slice(0, 20) : 'unreadable'}` }
  const message = body.output.find(item => isRecord(item) && item.type === 'message')
  const part = isRecord(message) && Array.isArray(message.content) ? message.content.find(item => isRecord(item) && (item.type === 'output_text' || item.type === 'refusal')) : null
  if (!isRecord(part) || part.type !== 'output_text' || typeof part.text !== 'string') return { ok: false, status: 502, error: 'invalid_output', detail: isRecord(part) && part.type === 'refusal' ? 'refusal' : 'no text' }
  let output: unknown
  try { output = JSON.parse(part.text) } catch { return { ok: false, status: 502, error: 'invalid_output', detail: 'not JSON' } }
  const model = typeof body.model === 'string' && /^[\w.:-]{1,100}$/.test(body.model) ? body.model : AGENT_MODEL
  const result = fromModelOutput(output, model)
  return result ? { ok: true, body: result } : { ok: false, status: 502, error: 'invalid_output', detail: 'outside allowlist' }
}
const INSTRUCTIONS = instructions()
const SCHEMA = outputSchema()

/** Connect middleware for `/api/agent/*`; every other path goes to `next`. */
export function createAgentApi(options: AgentApiOptions): Handler {
  const { key, reason, log, timeoutMs = 15000, bodyLimit = 2048, now = Date.now } = options
  const rate = options.rate ?? { windowMs: 60_000, max: 30, concurrent: 2 }
  const recent: number[] = []
  let inFlight = 0
  const status: AgentApiStatus = { version: AGENT_API_VERSION, enabled: !!key, model: AGENT_MODEL, reason: key ? null : reason }

  const interpret = async (request: IncomingMessage, response: ServerResponse) => {
    if (!key) return send(response, 503, { error: 'disabled' })
    if (!/^application\/json\s*(?:;|$)/i.test(request.headers['content-type'] ?? '')) return send(response, 415, { error: 'unsupported_media_type' })
    if (Number(request.headers['content-length'] ?? 0) > bodyLimit) return send(response, 413, { error: 'payload_too_large' }, { Connection: 'close' })
    const raw = await readBody(request, bodyLimit)
    if (raw === null) return send(response, 413, { error: 'payload_too_large' }, { Connection: 'close' })
    let text: string | null = null
    try { text = parseInterpretRequest(JSON.parse(raw)) } catch { text = null }
    if (text === null) return send(response, 400, { error: 'invalid_request' })

    const time = now()
    while (recent.length && recent[0] <= time - rate.windowMs) recent.shift()
    if (recent.length >= rate.max || inFlight >= rate.concurrent) {
      const wait = recent.length >= rate.max ? Math.ceil((recent[0] + rate.windowMs - time) / 1000) : 1
      return send(response, 429, { error: 'rate_limited' }, { 'Retry-After': String(Math.max(1, wait)) })
    }
    recent.push(time)
    inFlight++
    const closed = new AbortController()
    response.on('close', () => closed.abort())
    try {
      const result = await interpretWithOpenAI(text, key, AbortSignal.any([closed.signal, AbortSignal.timeout(timeoutMs)]), options.fetch)
      if (closed.signal.aborted) return log(`[agent-api] interpret abandoned by the caller after ${now() - time} ms`)
      log(`[agent-api] interpret ${result.ok ? 200 : result.status}${result.ok ? '' : ` ${result.error} (${result.detail})`} in ${now() - time} ms`)
      if (result.ok) send(response, 200, result.body)
      else send(response, result.status, { error: result.error })
    } finally { inFlight-- }
  }

  /** `/api/agent/research/*`: same checks and shared rate limit as interpret, larger body for the answer step. */
  const research = async (request: IncomingMessage, response: ServerResponse, route: ResearchRoute) => {
    if (!key) return send(response, 503, { error: 'disabled' })
    if (!/^application\/json\s*(?:;|$)/i.test(request.headers['content-type'] ?? '')) return send(response, 415, { error: 'unsupported_media_type' })
    const limit = route.bodyLimit
    if (Number(request.headers['content-length'] ?? 0) > limit) return send(response, 413, { error: 'payload_too_large' }, { Connection: 'close' })
    const raw = await readBody(request, limit)
    if (raw === null) return send(response, 413, { error: 'payload_too_large' }, { Connection: 'close' })
    let parsed: unknown = null
    try { parsed = route.parse(JSON.parse(raw)) } catch { parsed = null }
    if (parsed === null) return send(response, 400, { error: 'invalid_request' })

    const time = now()
    while (recent.length && recent[0] <= time - researchRate.windowMs) recent.shift()
    if (recent.length >= researchRate.max || inFlight >= researchRate.concurrent) {
      const wait = recent.length >= researchRate.max ? Math.ceil((recent[0] + researchRate.windowMs - time) / 1000) : 1
      return send(response, 429, { error: 'rate_limited' }, { 'Retry-After': String(Math.max(1, wait)) })
    }
    recent.push(time)
    inFlight++
    const closed = new AbortController()
    response.on('close', () => closed.abort())
    try {
      const result = await route.call(parsed as never, key, AbortSignal.any([closed.signal, AbortSignal.timeout(route.timeoutMs)]), options.fetch)
      if (closed.signal.aborted) return log(`[agent-api] research/${route.name} abandoned by the caller after ${now() - time} ms`)
      log(`[agent-api] research/${route.name} ${result.ok ? 200 : result.status}${result.ok ? '' : ` ${result.error} (${result.detail})`} in ${now() - time} ms`)
      if (result.ok) send(response, 200, result.body)
      else send(response, result.status, { error: result.error })
    } finally { inFlight-- }
  }
  const researchRate = options.researchRate ?? { windowMs: 60_000, max: 60, concurrent: 6 }

  return (request, response, next) => {
    const path = request.url?.split('?')[0] ?? ''
    if (path !== '/api/agent' && !path.startsWith('/api/agent/')) return next()
    if (!trusted(request)) return send(response, 403, { error: 'forbidden' })
    const researchRoute = RESEARCH_ROUTES[path]
    const route = path === '/api/agent/status' ? 'GET' : path === '/api/agent/interpret' || researchRoute ? 'POST' : null
    if (!route) return send(response, 404, { error: 'not_found' })
    if (request.method !== route) return send(response, 405, { error: 'method_not_allowed' }, { Allow: route })
    if (route === 'GET') return send(response, 200, status)
    if (researchRoute) return void research(request, response, researchRoute).catch(error => {
      log(`[agent-api] research/${researchRoute.name} failed: ${error instanceof Error ? error.name : 'error'}`)
      if (!response.headersSent) send(response, 502, { error: 'upstream_error' })
    })
    interpret(request, response).catch(error => {
      log(`[agent-api] interpret failed: ${error instanceof Error ? error.name : 'error'}`)
      if (!response.headersSent) send(response, 502, { error: 'upstream_error' })
    })
  }
}

/**
 * On in `vite` (dev) unless PIKASITE_AGENT_API=0; on in `vite preview` only with PIKASITE_AGENT_API=1,
 * so Playwright and CI never call OpenAI. Never on in Vitest or `vite build`.
 */
export function agentApi(): Plugin {
  const setup = (dev: boolean, logger: { info: (message: string) => void; warn: (message: string) => void }) => {
    const flag = process.env.PIKASITE_AGENT_API
    const wanted = dev ? flag !== '0' : flag === '1'
    const key = wanted ? readKeyFile() : null
    if (key) {
      try { if (statSync(KEY_FILE).mode & 0o077) logger.warn(`[agent-api] ${KEY_FILE} is readable by other users; run chmod 600 on it`) } catch { /* read above */ }
    }
    logger.info(`[agent-api] ${key ? `on: ${AGENT_MODEL} via /api/agent/interpret` : wanted ? `off: no OPENAI_API_KEY in ${KEY_FILE}` : 'off'}`)
    return createAgentApi({ key, reason: wanted ? 'missing_key' : 'disabled', log: message => logger.info(message) })
  }
  return {
    name: 'pikasite-agent-api',
    configureServer(server) {
      if (process.env.VITEST) return
      server.middlewares.use(setup(true, server.config.logger))
    },
    configurePreviewServer(server) {
      server.middlewares.use(setup(false, server.config.logger))
    },
  }
}
