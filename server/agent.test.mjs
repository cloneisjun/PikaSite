import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAgent, researchResult, validateReply, publicUrl } from './agent.mjs'
import { createPikaServer } from './index.mjs'
const brief = { country: 'Japan', location: 'Inzai', budget: 'USD 50m', power: '10 MW', timeline: '2029' }
const reply = { message: 'Ready to research.', brief, ready: true, gaps: ['Grid capacity'], map: { label: 'Inzai', longitude: 140.13, latitude: 35.81, zoom: 10, layer: 'base', move: true } }
const response = { id: 'test-response', status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(reply) }] }] }
test('no key never manufactures an AI reply', async () => {
  let calls = 0
  const agent = createAgent({ getKey: () => '', fetchImpl: () => { calls++; throw new Error() } })
  await assert.rejects(agent.chat([{ role: 'user', content: 'Japan' }]), { status: 503 })
  assert.equal(calls, 0)
})
test('chat uses non-stored structured Responses and validated map actions', async () => {
  const agent = createAgent({ getKey: () => 'fixture-key', fetchImpl: async (url, request) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    const body = JSON.parse(request.body)
    assert.equal(body.store, false); assert.equal(body.text.format.strict, true)
    assert.match(body.instructions, /ONE question/)
    return Response.json(response)
  } })
  assert.deepEqual((await agent.chat([{ role: 'user', content: 'Japan' }])).brief, brief)
  assert.throws(() => validateReply({ ...reply, map: { ...reply.map, latitude: 100 } }))
  assert.equal(validateReply({ ...reply, brief: { ...brief, budget: null } }).ready, false)
})
test('research requires completed web search, actual text and public citations', () => {
  assert.throws(() => researchResult(response))
  const found = { ...response, output: [{ type: 'web_search_call', status: 'completed' }, { type: 'message', content: [{ type: 'output_text', text: 'Capacity requires a utility inquiry.', annotations: [{ type: 'url_citation', url: 'https://www.tepco.co.jp/', title: 'Utility' }, { type: 'url_citation', url: 'javascript:alert(1)', title: 'bad' }] }] }] }
  const result = researchResult(found)
  assert.equal(result.status, 'researched'); assert.equal(result.sources.length, 1)
  assert.equal(publicUrl('http://127.0.0.1/private'), null)
})
test('provider rejection is recoverable and never exposes the provider response', async () => {
  const agent = createAgent({ getKey: () => 'fixture-key', fetchImpl: async () => new Response('SECRET PROVIDER DETAIL', { status: 429 }) })
  await assert.rejects(agent.chat([{ role: 'user', content: 'Japan' }]), error => error.status === 429 && !error.message.includes('SECRET'))
})
test('local server isolates the key, rejects foreign origins and retries only requested research topics', async t => {
  const assignments = []
  const server = createPikaServer({ key: '', fetchImpl: async (url, request) => {
    if (url.includes('/models/')) return Response.json({ id: 'gpt-4.1-mini' })
    const body = JSON.parse(request.body)
    assignments.push(body.input)
    return Response.json({ ...response, output: [{ type: 'web_search_call', status: 'completed' }, { type: 'message', content: [{ type: 'output_text', text: 'Fixture public research, capacity unknown.', annotations: [{ type: 'url_citation', url: 'https://www.tepco.co.jp/', title: 'Utility' }] }] }] })
  } })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise(resolve => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}`
  const post = (path, body, origin = base) => fetch(base + path, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  assert.equal((await (await fetch(base + '/api/status')).json()).connected, false)
  assert.equal((await post('/api/connect', { key: 'test-key-that-is-not-a-real-secret' }, 'https://foreign.example')).status, 403)
  assert.equal((await post('/api/chat', { messages: [{ role: 'user', content: 'Japan' }] })).status, 503)
  assert.equal((await post('/api/connect', { key: 'test-key-that-is-not-a-real-secret' })).status, 200)
  const status = await (await fetch(base + '/api/status')).text()
  assert.ok(status.includes('"connected":true')); assert.ok(!status.includes('test-key'))
  const stream = await (await post('/api/research', { brief, topics: ['power'] })).text()
  assert.match(stream, /"status":"researched"/); assert.match(stream, /"type":"done"/)
  assert.equal(assignments.length, 1); assert.match(assignments[0], /grid capacity/)
  await post('/api/disconnect', {})
  assert.equal((await (await fetch(base + '/api/status')).json()).connected, false)
})
