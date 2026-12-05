import { describe, expect, it } from 'vitest'
import { emptyRecord } from './inquiries'
import { hasRecordedUtilityValues, isCallRecord } from './inquiryAnswers'
import { recordVoiceResult, type VoiceQuestion, type VoiceResult } from './voiceCalls'

const questions: VoiceQuestion[] = [
  { id: 'routing', text: 'Which office handles intake?', prediction: 'City intake' },
  { id: 'documents', text: 'Which documents are needed?', prediction: null },
  { id: 'timing', text: 'When should the documents arrive?', prediction: null },
]
const ended: VoiceResult = {
  status: 'ended',
  transcript: [{ speaker: 'office', text: 'Mock demo reply.', t: 1 }],
  answers: [
    { question_id: 'documents', answer: 'A site outline.', matches_prediction: 'matches', note: '' },
    { question_id: 'routing', answer: ' General intake. ', matches_prediction: 'differs', note: 'Demo' },
    { question_id: 'timing', answer: '  ', matches_prediction: 'new_info', note: '' },
    { question_id: 'not-asked', answer: 'Unrelated answer.', matches_prediction: 'matches', note: '' },
  ],
  summary: 'Mock summary.',
  next_steps: ['Confirm timing.'],
  error: null,
}

describe('voice call result mapping', () => {
  it('persists each known, nonempty answer with its comparison and retains the transcript and summary once', () => {
    const record = recordVoiceResult(emptyRecord(), 'demo-call', questions, ended, '2026-12-05T16:00:00Z')
    expect(record).toMatchObject({
      status: 'answered', date: '2026-12-06',
      answer: 'Which office handles intake?\nGeneral intake.\n\nWhich documents are needed?\nA site outline.',
      agentCalls: [{
        id: 'demo-call', summary: ended.summary, transcript: ended.transcript, nextSteps: ended.next_steps,
        answers: [
          { questionId: 'routing', answer: 'General intake.', comparison: 'differs' },
          { questionId: 'documents', answer: 'A site outline.', comparison: 'new_info' },
        ],
      }],
    })
    expect(record.agentCalls?.[0].answers).toHaveLength(2)
    expect(record.agentCalls?.[0].questions).toEqual(questions)
    expect(isCallRecord(record.agentCalls?.[0])).toBe(true)
    expect(recordVoiceResult(record, 'demo-call', questions, ended, '2026-12-05T16:00:00Z')).toBe(record)
  })

  it('keeps the original before-call context after reload and accepts older records without it', () => {
    const request = questions.map(question => ({ ...question }))
    const record = recordVoiceResult(emptyRecord(), 'demo-call', request, ended, '2026-12-05T16:00:00Z')
    request[0].prediction = 'Changed after the call'
    const restored = JSON.parse(JSON.stringify(record.agentCalls![0]))
    expect(restored.questions[0].prediction).toBe('City intake')
    expect(isCallRecord(restored)).toBe(true)
    const legacy = { ...restored }
    delete legacy.questions
    expect(isCallRecord(legacy)).toBe(true)
    expect(isCallRecord({ ...restored, questions: [{ id: 'routing', text: 'Routing', prediction: 42 }] })).toBe(false)
  })

  it('does not mark an active or unanswered call answered, even when a summary exists', () => {
    const blank = emptyRecord()
    expect(recordVoiceResult(blank, 'demo-call', questions, { ...ended, status: 'in_progress' }, '2026-12-05T16:00:00Z')).toBe(blank)
    const record = recordVoiceResult(blank, 'demo-call', questions, { ...ended, answers: [], error: 'Demo disconnected' }, '2026-12-05T16:00:00Z')
    expect(record).toMatchObject({ status: 'asked', answer: '', agentCalls: [{ answers: [], error: 'Demo disconnected' }] })
  })

  it('does not promote previously drafted utility values to an office reply when a demo call ends', () => {
    const draft = { ...emptyRecord(), capacityKva: '500' }
    const record = recordVoiceResult(draft, 'demo-call', questions, ended, '2026-12-05T16:00:00Z')
    expect(record.status).toBe('answered')
    expect(hasRecordedUtilityValues(record)).toBe(false)
    expect(hasRecordedUtilityValues({ ...record, comparison: 'new_info' })).toBe(true)
  })
})
