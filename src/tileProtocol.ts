import { fetchDisplayTile, type TileLayer } from './data'

let blank: Promise<ArrayBuffer> | undefined
export async function displayTile(url: string, signal: AbortSignal, onError: () => void) {
  const [layer, z, x, y] = url.replace('sitecheck://', '').split('/')
  try {
    if (layer === 'slope') {
      const { slopeTile } = await import('./engine/routeTerrain')
      const data = await slopeTile(Number(x), Number(y), signal)
      if (data) return { data }
    } else {
      const result = await fetchDisplayTile(layer as TileLayer, Number(z), Number(x), Number(y), signal)
      if (result.buffer) return { data: result.buffer.slice(0) }
      if (![404, -1, -2, -3].includes(result.record.status)) onError()
    }
  } catch {
    if (!signal.aborted) onError()
  }
  blank ??= (() => {
    const canvas = new OffscreenCanvas(256, 256)
    canvas.getContext('2d')
    return canvas.convertToBlob({ type: 'image/png' }).then(blob => blob.arrayBuffer())
  })()
  return { data: (await blank).slice(0) }
}
