import { useEffect, useState } from 'react'
import type { MunicipalData, Site } from '../types'
import { dataUrl } from '../data'
import { isInzai } from '../engine/inquiryState'

export function useMunicipalData(site: Site | null) {
  const [data, setData] = useState<MunicipalData | null>(null)
  const [error, setError] = useState(false)
  const inzai = site ? isInzai(site) : false
  useEffect(() => {
    if (!inzai) return
    const controller = new AbortController()
    fetch(dataUrl('municipal/inzai.json'), { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error(`Municipal sources HTTP ${response.status}`)
      const value: MunicipalData = await response.json()
      if (!Array.isArray(value.rules) || !Array.isArray(value.offices)) throw new Error('Invalid municipal sources')
      setData(value); setError(false)
    }).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [inzai])
  return { data: inzai ? data : null, error: inzai && error }
}
