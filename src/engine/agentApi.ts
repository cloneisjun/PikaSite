import { AGENT_API_VERSION, MAX_TEXT, validateInterpretation } from '../../shared/agent-api'
import type { AgentApiStatus, AgentInterpretation } from '../../shared/agent-api'
import { validateAnswer, validateItem, validatePlan } from '../../shared/agent-research'
import type { AnswerRequest, ItemFinding, PlanContext, ResearchAnswer, ResearchItem, ResearchPlan } from '../../shared/agent-research'
import { isRecord } from '../validation'

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]'])

/** The agent API exists only on the local dev / preview server, so a public page (GitHub Pages) never calls it. */
export const agentApiReachable = (hostname = globalThis.location?.hostname) => !!hostname && LOOPBACK.has(hostname)

const within = (signal: AbortSignal | undefined, ms: number) => signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms)

/** Whether `/api/agent/interpret` can be used, or null when there is no local agent API. */
export async function agentApiStatus(signal?: AbortSignal): Promise<AgentApiStatus | null> {
  if (!agentApiReachable()) return null
  try {
    const response = await fetch('/api/agent/status', { signal: within(signal, 1500), cache: 'no-store' })
    if (!response.ok) return null
    const body: unknown = await response.json()
    return isRecord(body) && body.version === AGENT_API_VERSION && typeof body.enabled === 'boolean' && typeof body.model === 'string'
      && (body.reason === null || body.reason === 'missing_key' || body.reason === 'disabled') ? body as AgentApiStatus : null
  } catch {
    return null
  }
}

/**
 * Commands for one typed message, re-checked against the shared allowlist.
 * Null whenever the API is absent, off, slow or returns anything unexpected: callers then use their rule-based parser.
 */
export async function interpretWithAgentApi(text: string, signal?: AbortSignal): Promise<AgentInterpretation | null> {
  const trimmed = text.trim()
  if (!agentApiReachable() || !trimmed || [...trimmed].length > MAX_TEXT) return null
  try {
    const response = await fetch('/api/agent/interpret', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed }),
      signal: within(signal, 17000),
      cache: 'no-store',
    })
    if (!response.ok) return null
    return validateInterpretation(await response.json())
  } catch {
    return null
  }
}

async function postJson(path: string, body: unknown, signal: AbortSignal | undefined, ms: number): Promise<unknown | null> {
  if (!agentApiReachable()) return null
  try {
    const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: within(signal, ms), cache: 'no-store' })
    return response.ok ? await response.json() : null
  } catch {
    return null
  }
}

/** The research plan for one question, or null when the agent API is absent, off, slow or returns anything unexpected. */
export async function researchPlan(text: string, signal?: AbortSignal): Promise<ResearchPlan | null> {
  const trimmed = text.trim()
  if (!trimmed || [...trimmed].length > MAX_TEXT) return null
  return validatePlan(await postJson('/api/agent/research/plan', { text: trimmed }, signal, 50_000))
}

/** One cited web finding for a research item, or null. */
export async function researchItem(text: string, plan: ResearchPlan, item: ResearchItem, signal?: AbortSignal): Promise<ItemFinding | null> {
  const context: PlanContext = { replyLang: plan.replyLang, understood: plan.understood, siteKind: plan.siteKind, region: plan.region }
  return validateItem(await postJson('/api/agent/research/item', { text: text.trim(), plan: context, item }, signal, 95_000))
}

/** The direct answer to the question from PikaSite's evaluation and the findings, or null. */
export async function researchAnswer(text: string, plan: ResearchPlan, site: Record<string, unknown>, findings: AnswerRequest['findings'], signal?: AbortSignal): Promise<ResearchAnswer | null> {
  const context = { replyLang: plan.replyLang, understood: plan.understood, siteKind: plan.siteKind, region: plan.region, items: plan.items }
  return validateAnswer(await postJson('/api/agent/research/answer', { text: text.trim(), plan: context, site, findings }, signal, 80_000), plan.items.length)
}
