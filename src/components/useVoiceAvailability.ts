import { useCallback, useEffect, useRef, useState } from 'react'
import { voiceAvailable } from '../engine/voiceCalls'

export function useVoiceAvailability() {
  const [available, setAvailable] = useState(false)
  const active = useRef<AbortController | null>(null)
  const probe = useCallback(() => {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    void voiceAvailable(controller.signal).then(ok => {
      if (!controller.signal.aborted) setAvailable(ok)
    })
  }, [])
  useEffect(() => {
    probe()
    return () => active.current?.abort()
  }, [probe])
  return { available, probe }
}
