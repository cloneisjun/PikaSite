import { useCallback, useRef, useState } from 'react'
import type { Inquiry } from '../engine/inquiries'
import { inquiryEmail, mailto } from '../engine/inquiryEmail'
import { IncorrectAccessCode, codeStorageKey, type VoiceService, recordVoiceResult, startVoiceCall, type VoiceRequest, type VoiceResult, type VoiceSession } from '../engine/voiceCalls'
import type { StakeholderPacket } from '../engine/stakeholderPacket'
import { jstDate } from '../format'
import type { Evaluation, InquiryRecord, Lang, Site } from '../types'
import { text } from '../types'
import { DEMO_NOTICE, LiveInquiryCall } from './LiveInquiryCall'
import { printedContact } from './InquirySources'
import { PacketContents, StakeholderPacketButton } from './StakeholderPacket'
import { tr } from '../i18n'
import { Icon, Modal } from './ui'
import type { InquiryMapUpdate } from '../engine/inquiryMap'

const CANCEL = text('キャンセル', 'Cancel')
const START_DEMO = text('AIエージェントと通話を開始（デモ）', 'Start AI agent call (demo)')
type Props = {
  item: Inquiry
  record: InquiryRecord
  voiceService: VoiceService | null | undefined
  request: VoiceRequest
  script: string
  packet: StakeholderPacket
  site: Site
  result: Evaluation
  requestedDate: string
  onRequestedDate?: (date: string) => void
  lang: Lang
  onChange: (record: InquiryRecord) => boolean
  onMapUpdate: (update: InquiryMapUpdate | null) => void
}

export function InquiryContact({ item, record, voiceService, request, script, packet, site, result, requestedDate, onRequestedDate, lang, onChange, onMapUpdate }: Props) {
  const [action, setAction] = useState<'demo' | 'phone' | 'email' | null>(null)
  const [session, setSession] = useState<{ invitation: VoiceSession; request: VoiceRequest; script: string } | null>(null)
  const [starting, setStarting] = useState(false)
  const [failed, setFailed] = useState<'code' | 'service' | null>(null)
  const codeField = useRef<HTMLInputElement>(null)
  const inFlight = useRef(false)
  const phone = printedContact(item.official, 'phone')?.value
  const address = printedContact(item.official, 'email')?.value
  const email = action === 'email' ? inquiryEmail(packet, lang) : null
  const callScript = action === 'demo' ? [request.site.greeting, request.site.purpose, ...request.questions.map(q => q.text), request.site.closing].join('\n') : script
  const close = () => { setAction(null); setSession(null); setFailed(null) }
  const markAsked = () => onChange({ ...record, status: 'asked', date: jstDate(new Date().toISOString()) })
  const finish = useCallback((result: VoiceResult) => session
    ? onChange(recordVoiceResult(record, session.invitation.callId, session.request.questions, result, new Date().toISOString()))
    : false, [onChange, record, session])
  async function start() {
    if (inFlight.current || !voiceService) return
    inFlight.current = true
    setStarting(true)
    setFailed(null)
    try {
      const code = codeField.current?.value
      if (voiceService.accessCodeRequired && code !== undefined) sessionStorage.setItem(codeStorageKey(voiceService), code)
      const invitation = await startVoiceCall(voiceService, request, code)
      setSession({ invitation, request, script: callScript })
      if (record.status !== 'answered') markAsked()
    } catch (error) {
      setFailed(error instanceof IncorrectAccessCode ? 'code' : 'service')
    } finally {
      inFlight.current = false
      setStarting(false)
    }
  }
  const office = item.office[lang]
  const title = session ? text('AIエージェント通話（デモ）', 'AI agent call (demo)')[lang]
    : action === 'demo' ? START_DEMO[lang]
      : action === 'email' ? text(`${address}宛てのメールを作成しますか？`, `Send this email to ${address}?`)[lang]
        : text(`${office}（${phone}）に電話しますか？`, `Call ${office} at ${phone}?`)[lang]
  return <>
    {item.id !== 'utility' && item.id !== 'lots' && <p className="small">{text('メール推奨 — 回答が記録に残ります', 'Email recommended — the reply stays on record')[lang]}</p>}
    <div className="inquiry-action-row">
      <button className="button primary action-pill" disabled={!voiceService && !phone} onClick={() => setAction(voiceService ? 'demo' : 'phone')}><Icon name="phone" />{tr('callOffice', lang)}</button>
      <button className="button primary action-pill" disabled={!address} onClick={() => setAction('email')}><Icon name="email" />{tr('emailOffice', lang)}</button>
      <StakeholderPacketButton packet={packet} site={site} result={result} lang={lang} requestedDate={requestedDate} onRequestedDate={onRequestedDate} />
      {!address && item.official && <span className="small">{text('公式資料に引用されたメールアドレスはありません。', 'No email address quoted in the official research.')[lang]}</span>}
    </div>
    {action && <Modal title={title} lang={lang} className={session ? 'inquiry-contact-dialog inquiry-call-dock' : 'inquiry-contact-dialog'} initialFocus="[data-inquiry-cancel]" onClose={session || starting ? undefined : close}>
      {session ? <LiveInquiryCall session={session.invitation} script={session.script} questions={session.request.questions} lang={lang} onFinish={finish} onClose={close} onMapUpdate={onMapUpdate} mapContext={{ siteId: site.id, inquiryId: item.id, topic: item.topic, office: item.office }} />
        : <div className="dialog-content">
          {action === 'demo' ? <>
            <p className="notice info">{DEMO_NOTICE[lang]}</p>
            <p><strong>{office}</strong>{phone && <> · {phone} ({text('参考のみ・デモでは発信しません', 'reference only; not dialled in this demo')[lang]})</>}</p>
            <p>{text('続行すると、この候補地の表示中の事実と質問を音声サービスに渡します。参加リンクは同意したデモ参加者にのみ共有してください。', 'Continuing sends the shown site facts and questions to the voice service. Share the join link only with a consenting demo participant.')[lang]}</p>
            {voiceService?.accessCodeRequired && <label>{text('デモ用アクセスコード', 'Demo access code')[lang]}
              <input key={voiceService.baseUrl} ref={codeField} type="password" autoComplete="off" defaultValue={sessionStorage.getItem(codeStorageKey(voiceService)) ?? ''} />
            </label>}
          </> : <p className="notice info">{email
            ? text('お使いのメールアプリで資料本文入りの下書きを開きます。PikaSiteは送信しません。PDFが必要なら資料を印刷・保存して手動で添付してください。', 'This opens an unsent draft with the packet text in your mail app. PikaSite sends nothing. If a PDF is needed, print or save the packet and attach it manually.')[lang]
            : text('音声サービスに接続できません。デモでは実際の窓口に発信しません。台本と資料は引き続き確認できます。', 'The voice service is unavailable. This demo never dials the real office. You can still review the script and packet.')[lang]}</p>}
          <details open={!email}><summary>{email ? text('メール全文', 'Full email')[lang] : text('電話台本', 'Phone script')[lang]}</summary>
          <pre className="inquiry-readable-text">{email ? `${text('件名：', 'Subject: ')[lang]}${email.subject}\n\n${email.body}` : callScript}</pre></details>
          <details className="inquiry-contact-packet">
            <summary>{text('参考情報', 'Details for reference')[lang]}</summary>
            <PacketContents packet={packet} site={site} result={result} lang={lang} />
          </details>
          {failed === 'code' && <p role="alert">{tr('incorrectAccessCode', lang)}</p>}
          {failed === 'service' && <p role="alert">{text('音声サービスで通話を開始できませんでした。設定とエージェントの稼働を確認してください。', 'Could not start the demo call. Check the voice service and agent worker.')[lang]}</p>}
          <div className="inquiry-action-row">
            <button data-inquiry-cancel className="button secondary" disabled={starting} onClick={close}>{CANCEL[lang]}</button>
            {action === 'demo'
              ? <button className="button primary" disabled={starting || !voiceService} onClick={() => void start()}>{starting ? text('開始中…', 'Starting…')[lang] : START_DEMO[lang]}</button>
              : email && address
                ? <a className="button primary" href={mailto(address, email.subject, email.body)} onClick={event => { if (markAsked()) close(); else event.preventDefault() }}>{text('メールアプリを開く', 'Open mail app')[lang]}</a>
                : phone && <p className="small" role="note">{text('デモでは実際の窓口に発信しません。AIエージェント通話は音声サービスの起動時に使えます。', 'This demo never dials the real office. The AI agent call is available when the voice service is running.')[lang]}</p>}
          </div>
        </div>}
    </Modal>}
  </>
}
