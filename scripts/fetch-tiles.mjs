import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fetchRetry } from './regions.mjs'

const marineRegression = process.argv.includes('--marine-regression')
const samples = marineRegression
  ? [{ center: [139.9805, 35.6], width: 280, height: 220 }]
  : JSON.parse(await readFile('public/data/samples.json', 'utf8'))
const hazardBase = 'https://disaportaldata.gsi.go.jp/raster'
const gsiBase = 'https://cyberjapandata.gsi.go.jp/xyz'
const layers = {
  flood: { id: '01_flood_l2_shinsuishin_data', base: hazardBase, z: 16 },
  surge: { id: '03_hightide_l2_shinsuishin_data', base: hazardBase, z: 16 },
  tsunami: { id: '04_tsunami_newlegend_data', base: hazardBase, z: 16 },
  debris: { id: '05_dosekiryukeikaikuiki', base: hazardBase, z: 16 },
  steep: { id: '05_kyukeishakeikaikuiki', base: hazardBase, z: 16 },
  landslip: { id: '05_jisuberikeikaikuiki', base: hazardBase, z: 16 },
  dem: { id: 'dem_png', base: gsiBase, z: 14 },
}
function tile(lon, lat, z) {
  return [Math.floor((lon + 180) / 360 * 2 ** z), Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z)]
}
const jobs = new Map()
for (const sample of samples) {
  const [lon, lat] = sample.center
  const longitudeMeters = 111320 * Math.cos(lat * Math.PI / 180)
  const halfWidth = sample.width / 2 / longitudeMeters
  const halfHeight = sample.height / 2 / 110574
  for (const [layer, config] of Object.entries(layers)) {
    const [xmin, ymax] = tile(lon - halfWidth, lat - halfHeight, config.z)
    const [xmax, ymin] = tile(lon + halfWidth, lat + halfHeight, config.z)
    for (let x = xmin; x <= xmax; x++) for (let y = ymin; y <= ymax; y++) {
      jobs.set(`${layer}/${config.z}/${x}/${y}`, { layer, ...config, x, y })
    }
    if (layer !== 'dem' && !marineRegression) {
      for (let z = 10; z <= 16; z++) {
        const [x0, y0] = tile(lon, lat, z)
        const radius = z === 16 ? 2 : 1
        // The tilted site camera reveals one extra northern row.
        for (let x = x0 - radius; x <= x0 + radius; x++) for (let y = y0 - radius - (z === 16 ? 1 : 0); y <= y0 + radius; y++) {
          jobs.set(`${layer}/${z}/${x}/${y}`, { layer, ...config, z, x, y })
        }
      }
    }
  }
  for (const z of marineRegression ? [] : [12, 13, 14, 15, 16, 17, 18]) {
    for (const layer of ['pale', 'std', 'seamlessphoto']) {
      const [x0, y0] = tile(lon, lat, z)
      const [xmin, ymax] = z >= 17 ? tile(lon - halfWidth - 450 / longitudeMeters, lat - halfHeight - 450 / 110574, z) : [x0 - 1, y0 + 1]
      const [xmax, ymin] = z >= 17 ? tile(lon + halfWidth + 450 / longitudeMeters, lat + halfHeight + 1000 / 110574, z) : [x0 + 1, y0 - 1]
      for (let x = xmin; x <= xmax; x++) for (let y = ymin; y <= ymax; y++) {
        jobs.set(`${layer}/${z}/${x}/${y}`, { layer, id: layer, base: gsiBase, z, x, y, extension: layer === 'seamlessphoto' ? 'jpg' : 'png' })
      }
    }
  }
}
let manifest = { retrievedAt: new Date().toISOString(), catalog: 'https://disaportal.gsi.go.jp/hazardmapportal/hazardmap/copyright/opendata.html', tiles: {} }
try { manifest = JSON.parse(await readFile('public/data/tile-manifest.json', 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }
const queue = [...jobs.entries()]
let completed = 0
async function worker() {
  while (queue.length) {
    const [key, job] = queue.shift()
    if (manifest.tiles[key]?.status === 200 || manifest.tiles[key]?.status === 404) continue
    const extension = job.extension ?? 'png'
    const url = `${job.base}/${job.id}/${job.z}/${job.x}/${job.y}.${extension}`
    try {
      const response = await fetchRetry(url)
      const record = { url, status: response.status, retrievedAt: new Date().toISOString() }
      if (response.ok) {
        const path = `tiles/${key}.${extension}`
        await mkdir(`public/data/tiles/${job.layer}/${job.z}/${job.x}`, { recursive: true })
        const bytes = Buffer.from(await response.arrayBuffer())
        await writeFile(`public/data/${path}`, bytes)
        record.path = path
        record.bytes = bytes.length
      } else if (response.status !== 404) {
        throw new Error(`Unexpected HTTP ${response.status}: ${url}`)
      }
      manifest.tiles[key] = record
    } catch (error) {
      console.error(error.message)
      manifest.tiles[key] = { url, status: 0, error: error.message, retrievedAt: new Date().toISOString() }
    }
    if (++completed % 30 === 0) {
      await writeFile('public/data/tile-manifest.json', JSON.stringify(manifest, null, 2))
      console.log(`${completed}/${jobs.size} tiles acquired`)
    }
  }
}
await Promise.all([worker(), worker(), worker(), worker()])
manifest.retrievedAt = new Date().toISOString()
await writeFile('public/data/tile-manifest.json', JSON.stringify(manifest, null, 2))
console.log(`Complete: ${Object.keys(manifest.tiles).length} verified tile responses`)
