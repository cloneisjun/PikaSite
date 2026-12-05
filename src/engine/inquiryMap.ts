import type { AnswerComparison, InquiryRecords, Text } from '../types'
import type { VoiceQuestion, VoiceResult } from './voiceCalls'

export type MapAnswer = { id: string; question: string; before?: string | null; answer?: string; comparison?: AnswerComparison }
export type InquiryMapUpdate = {
  siteId: string
  callId: string
  inquiryId: string
  topic: Text
  office: Text
  state: 'listening' | 'saved' | 'unsaved'
  rows: MapAnswer[]
  live: boolean
  date?: string
}

export function mapCallAnswers(questions: VoiceQuestion[], result: VoiceResult | null): MapAnswer[] {
  return questions.map(question => {
    const answer = result?.answers.find(answer => answer.question_id === question.id && answer.answer.trim())
    return { id: question.id, question: question.text, before: question.prediction, answer: answer?.answer,
      comparison: answer && (question.prediction?.trim() ? answer.matches_prediction : 'new_info') }
  })
}

/** Read the saved evidence, including unanswered questions, without interpreting prose as geometry. */
export function latestMapCall(siteId: string, records: InquiryRecords, topics: { id: string; topic: Text; office: Text }[]): InquiryMapUpdate | null {
  const calls = Object.entries(records).flatMap(([inquiryId, record]) => [...(record.agentCalls ?? [])].reverse().map(call => ({ inquiryId, call })))
    .sort((a, b) => Date.parse(b.call.completedAt ?? `${b.call.date}T00:00:00+09:00`) - Date.parse(a.call.completedAt ?? `${a.call.date}T00:00:00+09:00`))
  const latest = calls[0]
  if (!latest) return null
  const { call, inquiryId } = latest
  const item = topics.find(item => item.id === inquiryId)
  if (!item) return null
  const questions = call.questions ?? call.answers.map(answer => ({ id: answer.questionId, text: answer.question, prediction: null }))
  return {
    siteId, callId: call.id, inquiryId, topic: item.topic, office: item.office, state: 'saved', live: false, date: call.completedAt ?? call.date,
    rows: questions.map(question => {
      const answer = call.answers.find(answer => answer.questionId === question.id && answer.answer.trim())
      return { id: question.id, question: question.text, before: question.prediction, answer: answer?.answer, comparison: answer?.comparison }
    }),
  }
}
