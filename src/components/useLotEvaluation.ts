import { useEffect, useState } from 'react'
import { bbox, lineString } from '@turf/turf'
import type { Feature, Polygon, LineString } from 'geojson'
import { loadLotCells } from '../data'
import { isInzai } from '../engine/inquiryState'
import { countLots, lotText, noLots, lotCredit, lotSourceUrl } from '../engine/lots'
import type { Evaluation, Site } from '../types'

export function useLotEvaluation(site: Site | null, base: Evaluation | null) {
  const [loaded, setLoaded] = useState<{ base: Evaluation; result: Evaluation }>()
  useEffect(() => {
    if (!site || !base || site.ocean) return
    let active = true
    // An offline drawing may have no city name. An intersecting registry lot
    // establishes positive coverage, but absent geometry cannot establish the city.
    const cityKnown = !!(site.municipalityCode || site.municipality || !site.id.startsWith('parcel-'))
    const jurisdiction = isInzai(site) || (cityKnown ? false : undefined)
    async function measure(shape: Feature<Polygon | LineString>) {
      if (jurisdiction === false) return noLots
      try {
        const lots = await loadLotCells(bbox(shape), jurisdiction)
        return active ? countLots(shape, lots, jurisdiction) : noLots
      } catch { return noLots }
    }
    const routes = base.candidates ?? []
    void Promise.all([measure(site.polygon), ...routes.map(r => r.road ? measure(lineString(r.road)) : noLots)]).then(([siteLots, ...routeLots]) => {
      if (!active) return
      const source = siteLots.state === 'no-data' ? {} : {
        source: lotCredit, sourceUrl: lotSourceUrl, retrievedAt: '2026-12-06',
      }
      const categories = base.categories.map(category => {
        if (category.id !== 'regulation') return category
        const metrics = category.metrics.map(metric => metric.id === 'lots'
          ? { ...metric, ...source, value: lotText(siteLots) }
          : metric)
        return { ...category, metrics }
      })
      setLoaded({ base, result: { ...base, categories, siteLots, routeLots } })
    })
    return () => { active = false }
  }, [site, base])
  return loaded?.base === base ? loaded.result : base
}
