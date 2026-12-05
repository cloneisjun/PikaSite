import { mkdir, readFile, writeFile } from 'node:fs/promises'
import osmtogeojson from 'osmtogeojson'
import { regions, fetchRetry } from './regions.mjs'

await mkdir('public/data', { recursive: true })
if (process.argv.includes('--features-only')) {
  const samples = JSON.parse(await readFile('public/data/samples.json', 'utf8'))
  const manifest = JSON.parse(await readFile('public/data/power-manifest.json', 'utf8'))
  await mkdir('public/data/features', { recursive: true })
  for (const region of manifest.regions) {
    region.featureFiles = []
    for (const sample of samples.filter(sample => sample.region === region.id)) {
      const [lon, lat] = sample.center
      const dx = .012 / Math.cos(lat * Math.PI / 180), dy = .012
      const bounds = [lon - dx, lat - dy, lon + dx, lat + dy]
      const b = `${bounds[1]},${bounds[0]},${bounds[3]},${bounds[2]}`
      const query = `[out:json][timeout:60];(way["highway"](${b});way["building"](${b});way["railway"](${b});way["waterway"](${b});nwr["landuse"~"^(farmland|farm|orchard)$"](${b}););out body geom;`
      let data, endpoint
      for (const candidate of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
        try {
          const response = await fetchRetry(`${candidate}?data=${encodeURIComponent(query)}`)
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          data = await response.json()
          if (data.remark || !Array.isArray(data.elements)) throw new Error(data.remark ?? 'Invalid OSM response')
          endpoint = candidate
          break
        } catch (error) { console.warn(`${sample.id}: ${error.message}`) }
      }
      if (!endpoint) throw new Error(`No complete real feature data for ${sample.id}`)
      const geojson = osmtogeojson(data, { flatProperties: true })
      const file = `features/${sample.id}.geojson`
      const retrievedAt = new Date().toISOString()
      await writeFile(`public/data/${file}`, JSON.stringify(geojson))
      region.featureFiles.push({ file, bbox: bounds, retrievedAt, endpoint, query, osmBase: data.osm3s?.timestamp_osm_base, counts: {
        roads: geojson.features.filter(f => f.properties.highway).length,
        buildings: geojson.features.filter(f => f.properties.building).length,
        railways: geojson.features.filter(f => f.properties.railway).length,
        waterways: geojson.features.filter(f => f.properties.waterway).length,
      } })
      await writeFile('public/data/power-manifest.json', JSON.stringify(manifest, null, 2))
      console.log(sample.id, region.featureFiles.at(-1).counts)
      await new Promise(resolve => setTimeout(resolve, 1500))
    }
  }
  process.exit(0)
}
const manifest = { retrievedAt: new Date().toISOString(), license: 'ODbL-1.0', attribution: '© OpenStreetMap contributors', regions: [] }

for (const region of regions) {
  const [west, south, east, north] = region.bbox
  const bbox = `${south},${west},${north},${east}`
  const query = `[out:json][timeout:60];(
    nwr["power"="substation"](${bbox});
    way["power"~"^(line|minor_line)$"](${bbox});
    nwr["telecom"="data_center"](${bbox});
    nwr["building"="data_center"](${bbox});
    nwr["man_made"="data_center"](${bbox});
    nwr["industrial"="data_center"](${bbox});
    way["highway"](${bbox});
  );out body geom;`
  let response
  let endpoint
  for (const candidate of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    try {
      response = await fetchRetry(`${candidate}?data=${encodeURIComponent(query)}`)
      if (!response.ok) throw new Error(`HTTP ${response.status} from ${candidate}`)
      endpoint = candidate
      break
    } catch (error) {
      console.warn(`${region.id}: ${error.message}`)
    }
  }
  if (!response?.ok || !endpoint) throw new Error(`No successful Overpass response for ${region.id}; no fabricated fallback written.`)
  const data = await response.json()
  if (data.remark) throw new Error(`Incomplete Overpass response: ${data.remark}`)
  const geojson = osmtogeojson(data, { flatProperties: true })
  const retrievedAt = new Date().toISOString()
  const file = `${region.id}.geojson`
  const counts = {
    substations: geojson.features.filter(f => f.properties.power === 'substation').length,
    lines: geojson.features.filter(f => ['line', 'minor_line'].includes(f.properties.power)).length,
    dataCenters: geojson.features.filter(f => Object.values(f.properties).includes('data_center')).length,
    roads: geojson.features.filter(f => f.properties.highway).length,
  }
  await writeFile(`public/data/${file}`, JSON.stringify(geojson))
  manifest.regions.push({ ...region, file, retrievedAt, osmBase: data.osm3s?.timestamp_osm_base, endpoint, query, counts })
  await writeFile('public/data/power-manifest.json', JSON.stringify(manifest, null, 2))
  console.log(region.id, counts)
  await new Promise(resolve => setTimeout(resolve, 1500))
}
