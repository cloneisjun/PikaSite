import { useCallback, useEffect, useRef, useState } from 'react'
import { type VoiceService, voiceAvailable } from '../engine/voiceCalls'

export function useVoiceAvailability() {
  const [service, setService] = useState<VoiceService | null | undefined>(undefined)
  const active = useRef<AbortController | null>(null)
  const probe = useCallback(() => {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    void voiceAvailable(controller.signal).then(result => {
      if (!controller.signal.aborted) setService(result)
    })
  }, [])
  useEffect(() => {
    probe()
    return () => active.current?.abort()
  }, [probe])
  return { service, probe }
}
