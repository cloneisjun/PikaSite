import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import { agentApi } from './server/agent-api'
import react from '@vitejs/plugin-react'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { randomBytes } from 'node:crypto'

export default defineConfig(({ mode, command, isPreview }) => {
  const configured = loadEnv(mode, process.cwd(), 'VITE_VOICE_API_URL').VITE_VOICE_API_URL?.trim()
  const configuredOrigin = configured ? new URL(configured).origin : ''
  const extendCsp = (policy: string) => configuredOrigin ? policy.replace("connect-src 'self'", `connect-src 'self' ${configuredOrigin}`) : policy
  const securityHeaders = {
    'Content-Security-Policy': extendCsp("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' https://cyberjapandata.gsi.go.jp https://disaportaldata.gsi.go.jp https://msearch.gsi.go.jp https://mreversegeocoder.gsi.go.jp https://overpass-api.de https://overpass.kumi.systems https://s3.amazonaws.com http://localhost:8787 http://127.0.0.1:8787 ws://localhost:7880 wss://localhost:7880 wss://*.livekit.cloud https://*.livekit.cloud https://pikasite-voice.fly.dev; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"),
    'Referrer-Policy': 'no-referrer',
  }

  // React Refresh needs an inline preamble in development. Keep production CSP unchanged.
  const nonce = command === 'serve' && !isPreview ? randomBytes(24).toString('base64') : undefined
  const withNonce = (html: string) => nonce ? html.replace("script-src 'self'", `script-src 'self' 'nonce-${nonce}'`) : html
  return {
    html: { cspNonce: nonce },
    plugins: [react(), {
      name: 'voice-api-csp',
      transformIndexHtml: html => withNonce(extendCsp(html)),
    }, {
      name: 'javascript-budgets',
      generateBundle(_options, bundle) {
        let total = 0
        for (const file of Object.values(bundle)) {
          if (file.type !== 'chunk') continue
          const bytes = gzipSync(file.code).length
          // The lazily loaded 3D seabed viewer (three.js) loads only when opened, so it has its own budget outside the total.
          if (file.name === 'SeabedView') { if (bytes > 220000) this.error(`SeabedView exceeds its gzip budget: ${bytes} > 220000 bytes`); continue }
          total += bytes
          const limit = file.isEntry ? 250000 : file.name === 'maplibre' ? 300000 : file.name === 'MapView' ? 20000 : Infinity
          if (bytes > limit) this.error(`${file.name} exceeds its gzip budget: ${bytes} > ${limit} bytes`)
        }
        if (total > 700000) this.error(`Total JavaScript exceeds its gzip budget: ${total} > 700000 bytes`)
      },
    }, {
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
          if (!path || !/^\/data\/(?:(?:roads|features|lots)\/)?[a-z0-9-]+\.(geo)?json$/.test(path)) return next()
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
    }, agentApi()],
    preview: { headers: securityHeaders },
    server: { headers: { ...securityHeaders, 'Content-Security-Policy': withNonce(securityHeaders['Content-Security-Policy']) } },
    build: {
      minify: 'terser',
      terserOptions: { ecma: 2020, compress: { passes: 3 }, format: { comments: false } },
      rollupOptions: {
        output: { onlyExplicitManualChunks: true, manualChunks: {
          maplibre: ['maplibre-gl'],
          workspace: ['./src/components/Inquiries.tsx', './src/components/FacilityEditor.tsx', './src/components/LayoutEditor.tsx', './src/components/Assumptions.tsx', './src/components/Comparison.tsx', './src/components/Report.tsx', './src/engine/inquiries.ts'],
        } },
      },
    },
    test: { include: ['src/**/*.test.ts', 'server/**/*.test.ts', 'shared/**/*.test.ts'] },
  }
})
