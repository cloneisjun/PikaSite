import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile, rm, rmdir } from 'node:fs/promises'
import { bbox, bboxPolygon, booleanIntersects } from '@turf/turf'
import { fetchRetry } from './regions.mjs'

// Official 2019 GeoJSON is present inside the MLIT archives: no conversion or inferred zones.
const groups = [
  { prefecture: '12', cities: ['12231', '12232'], samples: ['inzai-upland', 'inzai-river', 'shiroi'] },
  { prefecture: '13', cities: ['13224'], samples: ['tama'] },
  { prefecture: '14', cities: ['14150', '14151', '14152', '14153'], samples: ['sagamihara'] },
  { prefecture: '27', cities: ['27211'], samples: ['osaka'] },
  { prefecture: '26', cities: ['26366'], samples: ['keihanna'] },
  { prefecture: '01', cities: ['01235'], samples: ['ishikari'] },
  { prefecture: '40', cities: ['40100', '40103'], samples: ['kitakyushu'] },
]
const samples = JSON.parse(await readFile('public/data/samples.json', 'utf8'))
const collection = { type: 'FeatureCollection', features: [] }
const manifest = { retrievedAt: new Date().toISOString(), vintage: '2019', source: '国土数値情報 用途地域 A29 (MLIT)', catalog: 'https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A29-v2_1.html', groups: [] }
await mkdir('.data-download', { recursive: true })
for (const group of groups) {
  const url = `https://nlftp.mlit.go.jp/ksj/gml/data/A29/A29-19/A29-19_${group.prefecture}_GML.zip`
  const path = `.data-download/zoning-${group.prefecture}.zip`
  const response = await fetchRetry(url)
  if (!response.ok) throw new Error(`Zoning archive HTTP ${response.status}: ${url}`)
  await writeFile(path, Buffer.from(await response.arrayBuffer()))
  const filenames = execFileSync('unzip', ['-Z', '-1', path], { maxBuffer: 8_000_000 }).toString()
  const codes = [...filenames.matchAll(/A29-19_(\d+)\.geojson/g)].map(match => match[1]).filter(code => group.cities.includes(code))
  const windows = samples.filter(sample => group.samples.includes(sample.id)).map(sample => {
    const [lon, lat] = sample.center
    return bboxPolygon([lon - .025, lat - .02, lon + .025, lat + .02])
  })
  let count = 0
  for (const code of new Set(codes)) {
    const data = JSON.parse(execFileSync('unzip', ['-p', path, `*A29-19_${code}.geojson`], { maxBuffer: 80_000_000 }).toString())
    for (const feature of data.features) {
      if (windows.some(window => {
        const [w, s, e, n] = bbox(feature)
        const [ww, ss, ee, nn] = bbox(window)
        return w <= ee && e >= ww && s <= nn && n >= ss && booleanIntersects(feature, window)
      })) {
        feature.properties._source = url
        feature.properties._vintage = '2019'
        collection.features.push(feature)
        count++
      }
    }
  }
  manifest.groups.push({ ...group, url, codes: [...new Set(codes)], featureCount: count, retrievedAt: new Date().toISOString() })
  console.log(`Zoning ${group.prefecture}: ${count} actual polygons`)
  await rm(path)
}
await writeFile('public/data/zoning.geojson', JSON.stringify(collection))
await writeFile('public/data/zoning-manifest.json', JSON.stringify(manifest, null, 2))
await rmdir('.data-download')
