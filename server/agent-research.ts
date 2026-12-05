/**
 * OpenAI calls behind `POST /api/agent/research/{plan,item,answer}` (see shared/agent-research.ts).
 * The key arrives from the agent-api closure and is only ever put in the Authorization header.
 */
import { AGENT_MODEL } from '../shared/agent-api'
import type { AgentApiErrorCode } from '../shared/agent-api'
import {
  ANSWER_SCHEMA, PLAN_SCHEMA, REGION_NAMES, answerFromModel, answerInstructions, itemFromModel, itemInstructions, planFromModel, planInstructions,
} from '../shared/agent-research'
import type { AnswerRequest, ItemFinding, ItemRequest, PlanRequest, ResearchAnswer, ResearchPlan } from '../shared/agent-research'

const RESPONSES_URL = 'https://api.openai.com/v1/responses'
/** The team's agent model unless PIKASITE_RESEARCH_MODEL names another (for an account without access to it). */
const MODEL = /^[\w.:-]{1,100}$/.test(process.env.PIKASITE_RESEARCH_MODEL ?? '') ? process.env.PIKASITE_RESEARCH_MODEL! : AGENT_MODEL
export type Failure = { ok: false; status: 502 | 504; error: AgentApiErrorCode; detail: string }
export type Result<T> = { ok: true; body: T } | Failure
type Completed = { ok: true; body: Record<string, unknown>; model: string }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const errorCode = (body: unknown) => {
  const code = isRecord(body) && isRecord(body.error) ? body.error.code ?? body.error.type : null
  return typeof code === 'string' && /^[a-z0-9_.-]{1,64}$/i.test(code) ? ` ${code}` : ''
}

/** One Responses API call; a completed response or a failure safe to log (status codes and short identifiers only). */
async function respond(key: string, payload: Record<string, unknown>, signal: AbortSignal, fetcher: typeof fetch): Promise<Completed | Failure> {
  let response: Response
  try {
    response = await fetcher(RESPONSES_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, reasoning: { effort: 'low' }, store: false, ...payload }),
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
  const model = typeof body.model === 'string' && /^[\w.:-]{1,100}$/.test(body.model) ? body.model : MODEL
  return { ok: true, body, model }
}
const textParts = (body: Record<string, unknown>) => (body.output as unknown[])
  .filter(item => isRecord(item) && item.type === 'message')
  .flatMap(item => isRecord(item) && Array.isArray(item.content) ? item.content : [])
  .filter((part): part is Record<string, unknown> => isRecord(part) && part.type === 'output_text' && typeof part.text === 'string')
function json(body: Record<string, unknown>): unknown {
  const part = textParts(body)[0]
  if (!part) return undefined
  try { return JSON.parse(part.text as string) } catch { return undefined }
}
const invalid = (detail: string): Failure => ({ ok: false, status: 502, error: 'invalid_output', detail })

export async function planWithOpenAI(request: PlanRequest, key: string, signal: AbortSignal, fetcher: typeof fetch = fetch): Promise<Result<ResearchPlan>> {
  const done = await respond(key, {
    instructions: planInstructions(),
    input: request.text,
    text: { format: { type: 'json_schema', name: 'pikasite_research_plan', strict: true, schema: PLAN_SCHEMA } },
    max_output_tokens: 2500,
  }, signal, fetcher)
  if (!done.ok) return done
  const output = json(done.body)
  if (output === undefined) return invalid('not JSON')
  const plan = planFromModel(output, done.model)
  return plan ? { ok: true, body: plan } : invalid('outside contract')
}

/** One research item with web search; a finding counts only when the search ran and the text cites public sources. */
export async function itemWithOpenAI(request: ItemRequest, key: string, signal: AbortSignal, fetcher: typeof fetch = fetch): Promise<Result<ItemFinding>> {
  const { plan, item } = request
  const place = plan.siteKind === 'ocean' ? 'the Hibikinada sea area off Kitakyushu, Fukuoka (響灘・北九州市沖)' : plan.region ? REGION_NAMES[plan.region] ?? plan.region : 'Japan'
  const done = await respond(key, {
    instructions: itemInstructions(),
    input: JSON.stringify({ question: request.text, understood: plan.understood, replyLang: plan.replyLang, siteKind: plan.siteKind, location: place, item }),
    tools: [{ type: 'web_search' }],
    tool_choice: 'required',
    include: ['web_search_call.action.sources'],
    max_output_tokens: 2000,
  }, signal, fetcher)
  if (!done.ok) return done
  const searched = (done.body.output as unknown[]).some(entry => isRecord(entry) && entry.type === 'web_search_call' && entry.status === 'completed')
  const parts = textParts(done.body)
  const sources = parts.flatMap(part => Array.isArray(part.annotations) ? part.annotations : [])
    .filter((note): note is Record<string, unknown> => isRecord(note) && note.type === 'url_citation')
    .map(note => ({ url: note.url, title: note.title }))
  const finding = searched ? itemFromModel(parts.map(part => part.text as string).join('\n'), sources, done.model) : null
  return finding ? { ok: true, body: finding } : invalid(searched ? 'no cited text' : 'no search')
}

export async function answerWithOpenAI(request: AnswerRequest, key: string, signal: AbortSignal, fetcher: typeof fetch = fetch): Promise<Result<ResearchAnswer>> {
  const done = await respond(key, {
    instructions: answerInstructions(),
    input: JSON.stringify({ question: request.text, plan: request.plan, site: request.site, findings: request.findings }),
    text: { format: { type: 'json_schema', name: 'pikasite_research_answer', strict: true, schema: ANSWER_SCHEMA } },
    max_output_tokens: 4000,
  }, signal, fetcher)
  if (!done.ok) return done
  const output = json(done.body)
  if (output === undefined) return invalid('not JSON')
  const answer = answerFromModel(output, done.model, request.plan.items.length)
  return answer ? { ok: true, body: answer } : invalid('outside contract')
}
