// Downloads unmodified AWS Terrain Tiles (Terrarium encoding) at z10 around each demo region.
// Terrarium elevation = R*256 + G + B/256 - 32768 (metres). Ocean depths come from ETOPO1/GEBCO-class
// global bathymetry (about 1 arc-minute); z11+ tiles carry no bathymetry around Japan, so z10 is the
// finest useful zoom. Source: https://registry.opendata.aws/terrain-tiles/
import { mkdir, writeFile } from 'node:fs/promises'
import { regions, fetchRetry } from './regions.mjs'

const Z = 10
const URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
const tileX = lon => Math.floor((lon + 180) / 360 * 2 ** Z)
const tileY = lat => Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** Z)
const tiles = {}
for (const region of regions) {
  const [w, s, e, n] = region.bbox
  for (let x = tileX(w - .2); x <= tileX(e + .2); x++) for (let y = tileY(n + .2); y <= tileY(s - .2); y++) {
    const key = `${Z}/${x}/${y}`
    if (tiles[key]) continue
    const url = URL.replace('{z}', Z).replace('{x}', x).replace('{y}', y)
    const response = await fetchRetry(url)
    const record = { url, status: response.status, retrievedAt: new Date().toISOString() }
    if (response.ok) {
      await mkdir(`public/data/tiles/bathy/${Z}/${x}`, { recursive: true })
      await writeFile(`public/data/tiles/bathy/${key}.png`, Buffer.from(await response.arrayBuffer()))
      record.path = `tiles/bathy/${key}.png`
    }
    tiles[key] = record
    console.log(key, response.status)
  }
}
await writeFile('public/data/bathy-manifest.json', JSON.stringify({
  source: 'AWS Terrain Tiles (Terrarium), ETOPO1 / GEBCO-class bathymetry', catalog: 'https://registry.opendata.aws/terrain-tiles/',
  urlTemplate: URL, zoom: Z, retrievedAt: new Date().toISOString(), tiles,
}, null, 2))
