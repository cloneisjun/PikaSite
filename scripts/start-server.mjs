import { build } from 'esbuild'
import { resolve } from 'node:path'
import { createPikaServer } from '../server/index.mjs'

// Compile the teammate's unchanged TypeScript middleware for the Node server.
// No output file or credential is written; only Node built-ins remain external.
const bundle = await build({ entryPoints: [resolve(import.meta.dirname, '../server/agent-api.ts')], bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent' })
const { createAgentApi, readKeyFile } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`)
const enabled = process.env.PIKASITE_AGENT_API !== '0'
const key = enabled ? (process.env.OPENAI_API_KEY || readKeyFile()) : null
const agentMiddleware = createAgentApi({ key, reason: enabled ? 'missing_key' : 'disabled', log: message => console.log(message) })
const port = Number(process.env.PORT || 5173)
createPikaServer({ key: key || '', agentMiddleware }).listen(port, '127.0.0.1', () => console.log(`PikaSite: http://127.0.0.1:${port}/?iteration=impeccable; agent API ${key ? 'connected' : 'not connected'}`))
