import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ApiError, createAgent, TOPICS, validateBrief } from './agent.mjs'

const root = resolve(import.meta.dirname, '..')
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.geojson': 'application/geo+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
async function readBody(req) {
  let size = 0; const chunks = []
  for await (const chunk of req) { size += chunk.length; if (size > 64000) throw new ApiError(413, 'Request is too large.'); chunks.push(chunk) }
  try { return JSON.parse(Buffer.concat(chunks).toString()) } catch { throw new ApiError(400, 'Invalid JSON request.') }
}
export function createPikaServer({ key = process.env.OPENAI_API_KEY || '', model = process.env.OPENAI_MODEL || 'gpt-4.1-mini', fetchImpl = fetch, agentMiddleware = null } = {}) {
  let sessionKey = key
  const agent = createAgent({ getKey: () => sessionKey, model, fetchImpl })
  let active = 0
  const server = createServer(async (req, res) => {
    const port = server.address()?.port
    const origin = `http://127.0.0.1:${port}`
    const send = (status, body) => { if (!res.destroyed) { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)) } }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    if (req.headers.host !== `127.0.0.1:${port}`) return send(403, { error: 'Use the local 127.0.0.1 address.' })
    let url
    try { url = new URL(req.url, origin) } catch { return send(400, { error: 'Invalid URL.' }) }
    const abort = new AbortController()
    res.on('close', () => abort.abort())
    let counted = false
    try {
      if (url.pathname.startsWith('/api/agent/') && agentMiddleware) return agentMiddleware(req, res, () => send(404, { error: 'not_found' }))
      if (url.pathname.startsWith('/api/')) {
        if (req.method === 'GET' && url.pathname === '/api/status') return send(200, { connected: !!sessionKey, model, outreach: false })
        if (req.method !== 'POST') return send(405, { error: 'Method not allowed.' })
        if (req.headers.origin !== origin || !req.headers['content-type']?.startsWith('application/json')) return send(403, { error: 'Same-origin JSON requests only.' })
        if (active >= 4) return send(429, { error: 'Please wait for the current request to finish.' })
        active++; counted = true
        const body = await readBody(req)
        if (url.pathname === '/api/connect') {
          await agent.checkKey(body.key, abort.signal)
          sessionKey = body.key
          return send(200, { connected: true })
        }
        if (url.pathname === '/api/disconnect') { sessionKey = ''; return send(200, { connected: false }) }
        if (url.pathname === '/api/chat') {
          const findings = Array.isArray(body.findings) ? body.findings.slice(0, 3).map(f => ({ topic: String(f.topic).slice(0,100), answer: String(f.answer).slice(0,7000), sources: Array.isArray(f.sources) ? f.sources.slice(0,15) : [] })) : []
          return send(200, await agent.chat(body.messages, abort.signal, findings))
        }
        if (url.pathname === '/api/research') {
          if (!sessionKey) throw new ApiError(503, 'Connect OpenAI before starting research.')
          const brief = validateBrief(body.brief)
          if (!brief.country || !brief.location) throw new ApiError(400, 'Choose a country and location first.')
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' })
          const emit = data => { if (!res.destroyed) res.write(`data: ${JSON.stringify(data)}\n\n`) }
          const selected = Array.isArray(body.topics) ? TOPICS.filter(t => body.topics.includes(t.id)) : TOPICS
          await Promise.all(selected.map(async topic => {
            emit({ type: 'task', ...topic, status: 'researching' })
            try { emit({ type: 'task', ...topic, ...await agent.research(brief, topic, abort.signal, body.language) }) }
            catch (error) { if (!abort.signal.aborted) emit({ type: 'task', ...topic, status: 'failed', error: error instanceof ApiError ? error.message : 'Research could not finish. Please retry.' }) }
          }))
          emit({ type: 'done' }); return res.end()
        }
        return send(404, { error: 'API route not found.' })
      }
      if (!['GET', 'HEAD'].includes(req.method)) return send(405, { error: 'Method not allowed.' })
      const publicConnection = ['/connect.html', '/connect.js', '/connect.css'].includes(url.pathname)
      const directory = resolve(root, publicConnection ? 'public' : 'dist')
      let file
      try { file = resolve(directory, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)) } catch { throw new ApiError(400, 'Invalid path.') }
      if (!file.startsWith(directory + sep)) throw new ApiError(403, 'Invalid path.')
      try { if (!(await stat(file)).isFile()) throw new Error() } catch { return send(404, { error: 'Not found. Build the app before starting the server.' }) }
      res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
      res.end(req.method === 'HEAD' ? undefined : await readFile(file))
    } catch (error) {
      if (!res.headersSent) send(error instanceof ApiError ? error.status : 502, { error: error instanceof ApiError ? error.message : 'The request could not finish. Please retry.' })
      else if (!res.destroyed) res.end()
    } finally { if (counted) active-- }
  })
  return server
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 5173)
  createPikaServer().listen(port, '127.0.0.1', () => console.log(`PikaSite: http://127.0.0.1:${port}/?experience=conversation`))
}
