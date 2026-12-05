import { describe, expect, it } from 'vitest'
import { latestMapCall } from './inquiryMap'
import { emptyRecord } from './inquiries'
import { isCallRecord } from './inquiryAnswers'
import type { InquiryCall } from '../types'
import { text } from '../types'

const topics = ['fire', 'utility'].map(id => ({ id, topic: text(id, id), office: text(id, id) }))
const call = (id: string, completedAt?: string): InquiryCall => ({ id, date: '2026-12-05', completedAt, summary: '', nextSteps: [], transcript: [], answers: [], error: null })

describe('saved map call selection', () => {
  it('shows the latest call across offices even when their calendar dates match', () => {
    const records = {
      fire: { ...emptyRecord(), agentCalls: [call('early', '2026-12-05T01:00:00Z')] },
      utility: { ...emptyRecord(), agentCalls: [call('latest', '2026-12-05T02:00:00Z')] },
    }
    expect(latestMapCall('site', records, topics)?.callId).toBe('latest')
  })

  it('uses the most recently appended legacy call when only the same date was retained', () => {
    const calls = [call('old'), call('new')]
    expect(latestMapCall('site', { fire: { ...emptyRecord(), agentCalls: calls } }, topics)?.callId).toBe('new')
    expect(calls.map(call => call.id)).toEqual(['old', 'new'])
  })

  it('compares completed instants across time zones', () => {
    const calls = [call('latest', '2026-12-05T09:30:00Z'), call('earlier', '2026-12-05T10:00:00+09:00')]
    expect(latestMapCall('site', { fire: { ...emptyRecord(), agentCalls: calls } }, topics)?.callId).toBe('latest')
  })

  it('treats legacy calendar dates as JST so an early-morning new call wins', () => {
    const records = {
      fire: { ...emptyRecord(), agentCalls: [call('legacy')] },
      utility: { ...emptyRecord(), agentCalls: [call('latest', '2026-12-04T16:00:00Z')] },
    }
    expect(latestMapCall('site', records, topics)?.callId).toBe('latest')
  })

  it('accepts legacy records and rejects an invalid completion timestamp', () => {
    expect(isCallRecord(call('legacy'))).toBe(true)
    expect(isCallRecord(call('valid', '2026-12-05T09:30:00Z'))).toBe(true)
    expect(isCallRecord(call('invalid', 'not-a-date'))).toBe(false)
  })
})
