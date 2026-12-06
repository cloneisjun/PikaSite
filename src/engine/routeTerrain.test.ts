import { afterEach, expect, it, vi } from 'vitest'
import * as data from '../data'
import { sampleProfile, slopeTile } from './routeTerrain'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('shades a DEM plane in its slope bin through the last row and column', async () => {
  const pixels = new Uint8ClampedArray(256 * 256 * 4)
  const metresPerPixel = 2 * Math.PI * 6378137 / (256 * 2 ** data.TILE_LAYERS.dem.z)
  for (let i = 0; i < 256 * 256; i++) {
    const cm = Math.round((i % 256) * metresPerPixel * Math.tan(12 * Math.PI / 180) * 100)
    pixels.set([cm >> 16, (cm >> 8) & 255, cm & 255, 255], i * 4)
  }
  pixels[3] = 0
  vi.spyOn(data, 'pixelTile').mockResolvedValue({ pixels, record: { status: 200, retrievedAt: '', url: '' } })
  const shaded = new Uint8ClampedArray(pixels.length)
  vi.stubGlobal('OffscreenCanvas', class {
    getContext() { return { createImageData: () => ({ data: shaded }), putImageData() {} } }
    convertToBlob() { return Promise.resolve(new Blob()) }
  })
  const equator = 2 ** (data.TILE_LAYERS.dem.z - 1)
  await slopeTile(equator, equator, new AbortController().signal)
  expect(shaded[3]).toBe(0)
  expect([...shaded.slice(4, 8)]).toEqual([107, 174, 214, 255])
  expect([...shaded.slice(-4)]).toEqual([107, 174, 214, 255])
})

it('measures climb and descent in route order and rejects a gap in the DEM', async () => {
  const pixels = new Uint8ClampedArray(256 * 256 * 4)
  for (let i = 0; i < pixels.length / 4; i++) {
    const cm = i % 256 * 100
    pixels.set([0, cm >> 8, cm & 255, 255], i * 4)
  }
  vi.spyOn(data, 'pixelTile').mockResolvedValue({ pixels, record: { status: 200, retrievedAt: '', url: '' } })
  const degreesPerPixel = 360 / (256 * 2 ** data.TILE_LAYERS.dem.z)
  const road = [10, 40, 20].map(x => [(x + .5) * degreesPerPixel, 0])
  const signal = new AbortController().signal
  const profile = await sampleProfile(road, signal)
  expect(profile?.gain).toBeCloseTo(30, 0)
  expect(profile?.loss).toBeCloseTo(20, 0)
  expect(profile!.gradient).toBeGreaterThan(0)
  pixels[10 * 4 + 3] = 0
  expect(await sampleProfile(road, signal)).toBeNull()
})
