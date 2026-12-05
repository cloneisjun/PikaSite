import { readdir, readFile, writeFile } from 'node:fs/promises'
import { PNG } from 'pngjs'

for (const file of (await readdir('docs/screens')).filter(name => /^round6-.*\.png$/.test(name))) {
  const path = `docs/screens/${file}`
  const original = await readFile(path)
  if (original.length < 1_000_000) continue
  const png = PNG.sync.read(original)
  const pixels = Buffer.from(png.data)
  let output = original
  for (const step of [4, 8, 16, 32]) {
    for (let i = 0; i < pixels.length; i++) png.data[i] = i % 4 === 3 ? pixels[i] : Math.min(255, Math.round(pixels[i] / step) * step)
    output = PNG.sync.write(png, { colorType: 2, deflateLevel: 9 })
    if (output.length < 1_000_000) break
  }
  if (output.length >= 1_000_000) throw new Error(`Screenshot still exceeds 1MB: ${file}`)
  await writeFile(path, output)
  console.log(file, output.length)
}
