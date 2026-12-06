import { hasAgentAnswers, hasRecordedAnswer } from '../engine/inquiryAnswers'
import { text, type InquiryRecord, type Lang } from '../types'

export function FiberReply({ record, lang }: { record?: InquiryRecord; lang: Lang }) {
  if (!record || !hasRecordedAnswer(record)) return null
  return <span className="fiber-reply"><b>{(hasAgentAnswers(record) ? text('デモを含む回答', 'Reply includes demo') : text('記録した回答', 'Recorded reply'))[lang]}</b> · {record.answer}</span>
}
