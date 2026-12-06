import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bbox, bboxPolygon, lineString, polygon } from '@turf/turf'
import { boundsOverlap, countLots, type Lot } from './lots'
import samples from '../../public/data/samples.json'
import manifest from '../../public/data/lots/manifest.json'

const box = (w: number, e: number, b: string): Lot => ({ ...bboxPolygon([w, 0, e, 1]), properties: { o: '区', c: '', b } })
const site = box(0,1,'site')
describe('registry lots', () => {
  it('uses union area, ignores edge contact, and counts distinct lots', () => {
    const lots = [box(0,.6,'a'), box(.4,1,'b'), box(1,2,'c')]
    expect(countLots(site, [...lots, lots[0]], true)).toEqual({ state: 'counted', lots: 2, coveredShare: 1, names: ['区 a','区 b'] })
    expect(countLots(site, [box(0,.7,'a')], true)).toMatchObject({ state: 'partial', lots: 1 })
    expect(countLots(site, [box(0,.95,'a')], true).state).toBe('counted')
    expect(countLots(site, [box(1,2,'a')], true).state).toBe('not-locatable')
    expect(countLots(site, lots, false).state).toBe('no-data')
    expect(countLots(site, null, true).state).toBe('no-data')
    expect(countLots(site, [], undefined).state).toBe('no-data')
  })
  it('measures route spans, holes and repeated visits', () => {
    const left = box(0,1,'a'), right = box(1,2,'b')
    left.geometry.coordinates.push(bboxPolygon([.2,.1,.8,.9]).geometry.coordinates[0])
    const route = lineString([[0,.5],[2,.5],[0,.5]])
    const partial = countLots(route,[left,right],true)
    expect(partial).toMatchObject({ state: 'partial', lots: 2 })
    expect(partial.coveredShare).toBeCloseTo(.7)
    expect(countLots(route,[box(0,1,'a'),right],true)).toMatchObject({state:'counted',lots:2})
    expect(countLots(lineString([[0,1],[0,2]]),[left],true).state).toBe('not-locatable')
  })
  it.each([['inzai-upland','not-locatable'],['inzai-river','not-locatable'],['inzai-kaguro','counted']])('checks bundled site %s', (id,state) => {
    const site = polygon(samples.find(s => s.id === id)!.rings!)
    const lots: Lot[] = manifest.cells.filter(c => boundsOverlap(bbox(site), c.bbox)).flatMap(c =>
      JSON.parse(readFileSync(new URL(`../../public/data/${c.file}`, import.meta.url),'utf8')).features)
    expect(countLots(site,lots,true)).toMatchObject({state, lots: state === 'counted' ? 1 : 0})
  })
})
