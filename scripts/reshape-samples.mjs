import { readFile, writeFile, unlink } from 'node:fs/promises'
import { build } from 'esbuild'
import { area, bbox, buffer, centroid, polygon } from '@turf/turf'

const outlines = {
  'inzai-upland': [[140.135843,35.811548],[140.137452,35.811479],[140.137667,35.809956],[140.135457,35.810391]],
  'inzai-river': [[140.15974,35.864487],[140.162508,35.8646],[140.162712,35.862052],[140.160405,35.862026],[140.15959,35.861931],[140.159204,35.862209],[140.159676,35.862887]],
  'shiroi': [[140.049543,35.7966],[140.050895,35.797479],[140.051399,35.797574],[140.052247,35.797104],[140.051238,35.796556],[140.050509,35.796051],[140.049844,35.795529],[140.049028,35.795068],[140.048696,35.795094]],
  'tama': [[139.414724,35.614157],[139.415743,35.614017],[139.415947,35.613721],[139.415861,35.613127],[139.414595,35.612962]],
  'sagamihara': [[139.340287,35.585028],[139.341693,35.584844],[139.341768,35.584251],[139.34033,35.584408]],
  'osaka': [[135.55059,34.853225],[135.55177,34.853551],[135.552457,34.853542],[135.552843,34.852494],[135.552296,34.851368],[135.551448,34.850883],[135.550536,34.850848],[135.550483,34.852257]],
  'keihanna': [[135.764743,34.736278],[135.767693,34.736719],[135.768122,34.736402],[135.768219,34.73373],[135.766974,34.733554],[135.766824,34.734797],[135.766148,34.734691],[135.765751,34.733616],[135.764775,34.73358]],
  'ishikari': [[141.294099,43.197582],[141.297672,43.197582],[141.297661,43.196018],[141.294904,43.194172],[141.294013,43.194172]],
  'kitakyushu': [[130.785944,33.945748],[130.788637,33.945748],[130.788755,33.943434],[130.787414,33.943309],[130.787393,33.941173],[130.785933,33.941173]],
}
await build({ entryPoints: ['src/engine/features.ts'], outfile: '.sample-geometry.mjs', bundle: true, platform: 'node', format: 'esm' })
try {
  const { checkExistingFeatures } = await import('../.sample-geometry.mjs')
  const samples = JSON.parse(await readFile('public/data/samples.json', 'utf8'))
  for (const sample of samples) {
    const points = outlines[sample.id]
    let site = polygon([[...points, points[0]]])
    const assets = JSON.parse(await readFile(`public/data/features/${sample.id}.geojson`, 'utf8'))
    const crossing = sample.id === 'shiroi'
    if (!crossing) {
      const existing = checkExistingFeatures(site, { assets, state: 'bundled' })
      if (existing.crossings.length || existing.buildings.features.length) {
        const available = existing.available && buffer(existing.available, -3, { units: 'meters', steps: 2 })
        if (!available) throw new Error(`No plausible clean block for ${sample.id}`)
        site = available.geometry.type === 'MultiPolygon'
          ? available.geometry.coordinates.map(rings => polygon(rings)).sort((a,b) => area(b) - area(a))[0] : available
      }
    }
    sample.rings = site.geometry.coordinates.map(ring => ring.map(p => p.map(n => Math.round(n * 1e7) / 1e7)))
    sample.coordinates = sample.rings[0]
    sample.center = centroid(site).geometry.coordinates.map(n => Math.round(n * 1e6) / 1e6)
    const [w,s,e,n] = bbox(site)
    sample.width = Math.ceil((e-w) * 111320 * Math.cos(sample.center[1] * Math.PI / 180))
    sample.height = Math.ceil((n-s) * 110574)
    sample.boundaryBasis = 'Illustrative block traced from GSI seamlessphoto z17 field / road / grounds edges; refined around actual OSM corridors and buildings. Not cadastral, vacant-land or ownership evidence; redevelopment / access rights unverified.'
    sample.roadCrossing = crossing
    if (crossing) { sample.ja = '白井市 道路横断の注意例'; sample.en = 'Shiroi · road-crossing caution example' }
    const final = checkExistingFeatures(site, { assets, state: 'bundled' })
    console.log(sample.id, `${(area(site)/10000).toFixed(2)}ha`, final.crossings.length, 'crossings', final.buildings.features.length, 'buildings')
    if (!crossing && (final.crossings.length || final.buildings.features.length)) throw new Error(`Remaining OSM conflict in ${sample.id}`)
  }
  await writeFile('public/data/samples.json', JSON.stringify(samples, null, 2))
} finally { await unlink('.sample-geometry.mjs') }
