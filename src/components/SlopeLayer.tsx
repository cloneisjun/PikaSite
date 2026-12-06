import { useEffect, useState } from 'react'
import type { Map as GLMap } from 'maplibre-gl'
import { TILE_LAYERS } from '../data'
import { elevationAt } from '../engine/routeTerrain'
import { slopeColors, slopeEdges } from '../engine/raster'
import { text, type Lang, type TerrainStats } from '../types'

export default function SlopeLegend({ map, lang, terrain }: { map: GLMap; lang: Lang; terrain?: TerrainStats }) {
  const [slopeStatus, setSlopeStatus] = useState<'zoom' | 'missing' | 'ok'>('ok')
  useEffect(() => {
    let request: AbortController | undefined
    const update = () => {
      request?.abort()
      if (map.getZoom() < TILE_LAYERS.dem.z) {
        setSlopeStatus('zoom')
        return
      }
      const controller = new AbortController()
      request = controller
      void elevationAt(map.getCenter().toArray(), controller.signal).then(height => {
        if (!controller.signal.aborted) setSlopeStatus(height === null ? 'missing' : 'ok')
      })
    }
    update()
    map.on('idle', update)
    return () => { request?.abort(); map.off('idle', update) }
  }, [map])
  return <div className="map-layout-key slope-key">{text('傾斜 · 表示用の区分', 'Slope · display bins')[lang]}
        {slopeColors.map((color,i) => <span key={color}><i style={{background: color}}/> {i < slopeEdges.length ? `${slopeEdges[i-1] ?? 0}–${slopeEdges[i]}°` : `${slopeEdges[i-1]}°+`}</span>)}
        {slopeStatus === 'zoom' ? text('拡大して表示','Zoom in to view')[lang] : slopeStatus === 'missing' ? text('標高データなし','No elevation data')[lang] : null}
    {terrain?.slopeShares && <span>{text('敷地の有効格子の割合','Share of measured site cells')[lang]} · {terrain.slopeShares.map(n => (n * 100).toFixed(0) + '%').join(' / ')}</span>}
  </div>
}
