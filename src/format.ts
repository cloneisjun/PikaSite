import type { Lang } from './types'
import type { Position } from 'geojson'

export function coordinates([lon, lat]: Position, lang: Lang): string {
  return lang === 'ja' ? `緯度 ${lat.toFixed(6)}、経度 ${lon.toFixed(6)}` : `Latitude ${lat.toFixed(6)}, longitude ${lon.toFixed(6)}`
}

export function planSummary(value: string, limit = 120): { summary: string; shortened: boolean } {
  const compact = value.replace(/\s+/g, ' ').trim()
  return { summary: compact.length > limit ? `${compact.slice(0, limit)}…` : compact, shortened: compact.length > limit }
}

export function jstDate(value: string | undefined, lang: Lang = 'en'): string {
  if (!value) return '—'
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'ja' ? 'ja-JP' : 'en-CA', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date)
}
