import { afterEach, describe, expect, it, vi } from 'vitest'
import { agentApiReachable, agentApiStatus, interpretWithAgentApi } from './agentApi'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const answer = { version: 1, model: 'gpt-6.2-astra', replyLang: 'ja', commands: [{ type: 'search', query: '札幌駅' }] }

describe('agent API client', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('only talks to a loopback page origin', async () => {
    expect(agentApiReachable('127.0.0.1')).toBe(true)
    expect(agentApiReachable('localhost')).toBe(true)
    expect(agentApiReachable('[::1]')).toBe(true)
    expect(agentApiReachable('cloneisjun.github.io')).toBe(false)
    const fetcher = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetcher)
    vi.stubGlobal('location', { hostname: 'cloneisjun.github.io' })
    expect(await agentApiStatus()).toBeNull()
    expect(await interpretWithAgentApi('札幌駅を検索')).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('posts the trimmed text and returns re-checked commands', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(json(answer))
    vi.stubGlobal('fetch', fetcher)
    vi.stubGlobal('location', { hostname: '127.0.0.1' })
    expect(await interpretWithAgentApi('  札幌駅を検索 ')).toEqual(answer)
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/agent/interpret')
    expect(init).toMatchObject({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: '札幌駅を検索' }) })
  })

  it('returns null so the caller can fall back to its rules', async () => {
    vi.stubGlobal('location', { hostname: '127.0.0.1' })
    const failures = [() => json({ error: 'disabled' }, 503), () => json({ ...answer, commands: [{ type: 'region', id: 'tokyo' }] }), () => { throw new TypeError('offline') }]
    for (const failure of failures) {
      vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockImplementation(async () => failure()))
      expect(await interpretWithAgentApi('help')).toBeNull()
    }
    expect(await interpretWithAgentApi('a'.repeat(201))).toBeNull()
  })

  it('reads the status', async () => {
    vi.stubGlobal('location', { hostname: 'localhost' })
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(json({ version: 1, enabled: false, model: 'gpt-6.2-astra', reason: 'missing_key' })))
    expect(await agentApiStatus()).toEqual({ version: 1, enabled: false, model: 'gpt-6.2-astra', reason: 'missing_key' })
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(json({ enabled: 'yes' })))
    expect(await agentApiStatus()).toBeNull()
  })
})
