import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const securityHeaders = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' https://cyberjapandata.gsi.go.jp https://disaportaldata.gsi.go.jp https://msearch.gsi.go.jp https://mreversegeocoder.gsi.go.jp https://overpass-api.de; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
}

export default defineConfig({
  plugins: [react(), {
    name: 'compressed-public-data',
    async writeBundle(options) {
      const directory = join(options.dir ?? 'dist', 'data')
      const compress = async (directory: string): Promise<void> => {
        for (const entry of await readdir(directory, { withFileTypes: true })) {
          const file = join(directory, entry.name)
          if (entry.isDirectory()) await compress(file)
          else if (/\.(geo)?json$/.test(entry.name)) await writeFile(`${file}.gz`, gzipSync(await readFile(file)))
        }
      }
      await compress(directory)
    },
    configurePreviewServer(server) {
      server.middlewares.use(async (request, response, next) => {
        for (const [header, value] of Object.entries(securityHeaders)) response.setHeader(header, value)
        const path = request.url?.split('?')[0]
        if (!path || !/^\/data\/(?:roads\/)?[a-z0-9-]+\.(geo)?json$/.test(path)) return next()
        response.setHeader('Vary', 'Accept-Encoding')
        if (!request.headers['accept-encoding']?.includes('gzip')) return next()
        try {
          const bytes = await readFile(resolve(server.config.root, server.config.build.outDir, `.${path}.gz`))
          response.setHeader('Content-Type', path.endsWith('.geojson') ? 'application/geo+json' : 'application/json')
          response.setHeader('Content-Encoding', 'gzip')
          response.end(bytes)
        } catch (error) {
          if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return next()
          next(error)
        }
      })
    },
  }],
  preview: { headers: securityHeaders },
  server: { headers: securityHeaders },
  test: { include: ['src/**/*.test.ts'] },
})
