import type { AnswerComparison, CallTranscriptEntry, InquiryQuestion, InquiryRecord, Lang } from '../types'
import { jstDate } from '../format'
import { isComparison, isStringList, isTranscript } from './inquiryAnswers'
import { isRecord } from '../validation'

const VOICE_URL = 'http://localhost:8787'
export type VoiceQuestion = InquiryQuestion
export type VoiceRequest = { office: string; division: string; topic: string; language: Lang; site: Record<string, string | number>; questions: VoiceQuestion[]; documents: string[] }
type VoiceAnswer = { question_id: string; answer: string; matches_prediction: AnswerComparison; note: string }
export type VoiceResult = {
  status: 'ringing' | 'in_progress' | 'ended'
  transcript: CallTranscriptEntry[]
  answers: VoiceAnswer[]
  summary: string
  next_steps: string[]
  error: string | null
}
export type VoiceSession = { callId: string; officeJoinUrl: string }

export async function voiceAvailable(signal: AbortSignal) {
  try {
    const response = await fetch(`${VOICE_URL}/health`, { signal: AbortSignal.any([signal, AbortSignal.timeout(1200)]), cache: 'no-store' })
    if (!response.ok) return false
    const body: unknown = await response.json()
    return isRecord(body) && body.ok === true
  } catch {
    return false
  }
}

async function request(path: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(`${VOICE_URL}${path}`, { ...init, cache: 'no-store' })
  if (!response.ok) throw new Error(`Voice service HTTP ${response.status}`)
  return response.json()
}

export async function startVoiceCall(body: VoiceRequest): Promise<VoiceSession> {
  const result = await request('/calls', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) })
  if (!isRecord(result) || typeof result.callId !== 'string' || !result.callId || typeof result.officeJoinUrl !== 'string') throw new Error('Invalid voice invitation')
  const link = new URL(result.officeJoinUrl)
  if (!['http:', 'https:'].includes(link.protocol) || link.username || link.password) throw new Error('Invalid office join URL')
  return { callId: result.callId, officeJoinUrl: link.href }
}

function isVoiceAnswer(value: unknown): value is VoiceAnswer {
  return isRecord(value) && typeof value.question_id === 'string' && typeof value.answer === 'string' && isComparison(value.matches_prediction) && typeof value.note === 'string'
}

export async function readVoiceCall(id: string, signal: AbortSignal, end = false): Promise<VoiceResult> {
  const result = await request(`/calls/${encodeURIComponent(id)}${end ? '/end' : ''}`, {
    method: end ? 'POST' : 'GET',
    signal: AbortSignal.any([signal, AbortSignal.timeout(end ? 35000 : 3000)]),
  })
  if (!isRecord(result) || (result.status !== 'ringing' && result.status !== 'in_progress' && result.status !== 'ended')
    || !isTranscript(result.transcript) || !Array.isArray(result.answers) || !result.answers.every(isVoiceAnswer)
    || typeof result.summary !== 'string' || !isStringList(result.next_steps)
    || (result.error != null && typeof result.error !== 'string')) throw new Error('Invalid voice call result')
  return { status: result.status, transcript: result.transcript, answers: result.answers, summary: result.summary, next_steps: result.next_steps, error: result.error ?? null }
}

export function recordVoiceResult(record: InquiryRecord, id: string, questions: VoiceQuestion[], result: VoiceResult, endedAt: string): InquiryRecord {
  if (result.status !== 'ended' || record.agentCalls?.some(call => call.id === id)) return record
  const byId = new Map(result.answers.filter(answer => answer.answer.trim()).map(answer => [answer.question_id, answer]))
  const answers = questions.flatMap(question => {
    const reply = byId.get(question.id)
    if (!reply) return []
    const comparison = question.prediction?.trim() ? reply.matches_prediction : 'new_info'
    return [{ questionId: question.id, question: question.text, answer: reply.answer.trim(), comparison, note: reply.note }]
  })
  const date = jstDate(endedAt)
  const agentCalls = [...(record.agentCalls ?? []), { id, date, completedAt: endedAt, summary: result.summary, nextSteps: result.next_steps, transcript: result.transcript, answers, error: result.error, questions: questions.map(question => ({ ...question })) }]
  if (!answers.length) return { ...record, status: record.status === 'answered' ? 'answered' : 'asked', date: record.date || date, agentCalls }
  const answer = answers.map(entry => `${entry.question}\n${entry.answer}`).join('\n\n')
  return { ...record, status: 'answered', date, answer: [record.answer.trim(), answer].filter(Boolean).join('\n\n'), agentCalls }
}
