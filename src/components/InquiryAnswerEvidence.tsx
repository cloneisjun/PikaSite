import { AGENT_REVIEW, COMPARISONS, hasAgentAnswers, hasRecordedAnswer, RECORDED_ANSWER } from '../engine/inquiryAnswers'
import type { InquiryRecord, Lang } from '../types'
import { text } from '../types'

export function InquiryAnswerEvidence({ record, lang, report = false }: { record?: InquiryRecord; lang: Lang; report?: boolean }) {
  if (!record) return null
  const agent = hasAgentAnswers(record)
  const answered = hasRecordedAnswer(record)
  return <div className="inquiry-answer-evidence">
    {answered && <p><strong className="inquiry-answer-badge">{RECORDED_ANSWER[lang]}</strong>
      {record.comparison && <> · {COMPARISONS[record.comparison][lang]}</>}
      {!agent && !record.comparison && <> · {text('過去の記録：比較タグなし', 'Legacy reply: no comparison tag')[lang]}</>}
      {agent && <> · {text('デモ参加者の回答（実際の窓口回答ではありません）', 'Demo participant answer (not a real office reply)')[lang]}</>}
    </p>}
    {record.agentCalls?.map(call => <section key={call.id} className="inquiry-call-record">
      <p><strong>{AGENT_REVIEW[lang]}</strong> · {call.date}</p>
      {call.summary && <p>{call.summary}</p>}
      {!!call.answers.length && <ul>{call.answers.map(answer => <li key={answer.questionId}><strong>{COMPARISONS[answer.comparison][lang]}</strong> · {answer.question}<br />{answer.answer}{answer.note && <small> · {answer.note}</small>}</li>)}</ul>}
      {!!call.nextSteps.length && <p>{text('次の手順：', 'Next steps: ')[lang]}{call.nextSteps.join(' / ')}</p>}
      {call.error && <p>{text('通話サービスのエラー：', 'Voice service error: ')[lang]}{call.error}</p>}
      {!report && !!call.transcript.length && <details>
        <summary>{text('保存済みの通話記録', 'Saved transcript')[lang]}</summary>
        {call.transcript.map((line, index) => <p key={`${line.t}-${index}`}><strong>{line.speaker === 'agent' ? text('エージェント', 'Agent')[lang] : text('窓口役', 'Office participant')[lang]}:</strong> {line.text}</p>)}
      </details>}
    </section>)}
  </div>
}
