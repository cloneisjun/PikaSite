import { describe, expect, it } from 'vitest'
import sampleData from '../public/data/samples.json'
import { ASSUMPTION_FIELDS } from '../src/config'
import type { Discipline } from '../src/types'
import { ALLOWED, MAX_COMMANDS, fromModelOutput, instructions, outputSchema, parseInterpretRequest, validateCommands, validateInterpretation } from './agent-api'
import type { AgentCommand } from './agent-api'

// One valid command per type: the schema and the validator must agree on every one.
const EXAMPLES: AgentCommand[] = [
  { type: 'japan' }, { type: 'save' }, { type: 'evaluate' }, { type: 'summary' }, { type: 'help' }, { type: 'greeting' },
  { type: 'region', id: 'inzai' },
  { type: 'sample', id: 'kitakyushu' },
  { type: 'screen', region: 'ishikari', mw: 5 },
  { type: 'screen', region: null, mw: null },
  { type: 'layers', keys: ['flood', 'tsunami'], on: true },
  { type: 'basemap', key: 'seamlessphoto' },
  { type: 'discipline', key: 'cooling' },
  { type: 'open', target: 'answers' },
  { type: 'assumption', key: 'rackKw', value: 30 },
  { type: 'tool', mode: 'rectangle', hectares: 5 },
  { type: 'tool', mode: 'polygon', hectares: null },
  { type: 'language', lang: 'ko' },
  { type: 'search', query: '札幌駅' },
]

type Schema = { type?: unknown; properties?: Record<string, Schema>; required?: string[]; additionalProperties?: unknown; items?: Schema; anyOf?: Schema[]; enum?: unknown[] }
function strictObjects(schema: Schema, path = '$'): string[] {
  const problems: string[] = []
  if (schema.type === 'object') {
    const keys = Object.keys(schema.properties ?? {})
    if (schema.additionalProperties !== false) problems.push(`${path} allows extra properties`)
    if ([...keys].sort().join() !== [...(schema.required ?? [])].sort().join()) problems.push(`${path} does not require every property`)
  }
  for (const [key, child] of Object.entries(schema.properties ?? {})) problems.push(...strictObjects(child, `${path}.${key}`))
  if (schema.items) problems.push(...strictObjects(schema.items, `${path}[]`))
  schema.anyOf?.forEach((child, index) => problems.push(...strictObjects(child, `${path}|${index}`)))
  return problems
}

describe('agent API contract', () => {
  it('lists the app’s own regions, samples, disciplines and assumptions', () => {
    expect(ALLOWED.regions).toEqual(['inzai', 'tama', 'osaka', 'ishikari', 'kitakyushu'])
    expect(ALLOWED.samples).toEqual(sampleData.map(sample => sample.id))
    expect(ALLOWED.assumptions).toEqual(ASSUMPTION_FIELDS.map(field => field.key))
    const disciplines: readonly Discipline[] = ALLOWED.disciplines
    expect(disciplines).toHaveLength(6)
  })

  it('accepts one command of every type, in order', () => {
    expect(validateCommands(EXAMPLES.slice(0, MAX_COMMANDS))).toEqual(EXAMPLES.slice(0, MAX_COMMANDS))
    for (const example of EXAMPLES) expect(validateCommands([example])).toEqual([example])
    expect(validateCommands([{ type: 'layers', keys: ['flood', 'flood'], on: false }])).toEqual([{ type: 'layers', keys: ['flood'], on: false }])
    expect(validateCommands([{ type: 'search', query: '  東京駅 ' }])).toEqual([{ type: 'search', query: '東京駅' }])
  })

  it('rejects the whole list when any command leaves the allowlist', () => {
    const bad: unknown[] = [
      { type: 'region', id: 'tokyo' },
      { type: 'sample', id: 'inzai' },
      { type: 'region', id: 'inzai', extra: 1 },
      { type: 'japan', id: null },
      { type: 'screen', region: 'inzai' },
      { type: 'screen', region: 'inzai', mw: 0 },
      { type: 'screen', region: 'inzai', mw: 501 },
      { type: 'layers', keys: [], on: true },
      { type: 'layers', keys: ['roads'], on: true },
      { type: 'layers', keys: ['flood'], on: 'yes' },
      { type: 'basemap', key: 'satellite' },
      { type: 'open', target: 'settings' },
      { type: 'assumption', key: 'rackKw', value: 200 },
      { type: 'assumption', key: 'pue', value: Number.NaN },
      { type: 'assumption', key: 'constructor', value: 1 },
      { type: 'tool', mode: 'polygon', hectares: 3 },
      { type: 'tool', mode: 'rectangle', hectares: 0 },
      { type: 'tool', mode: 'rectangle' },
      { type: 'tool', mode: 'edit', hectares: null },
      { type: 'language', lang: 'zh' },
      { type: 'search', query: '' },
      { type: 'search', query: '<img src=x>' },
      { type: 'search', query: 'a\nb' },
      { type: 'search', query: '駅'.repeat(101) },
      { type: 'navigate', url: 'https://example.com' },
      null, 'japan', [],
    ]
    for (const command of bad) expect(validateCommands([{ type: 'help' }, command]), JSON.stringify(command)).toBeNull()
    expect(validateCommands(Array(MAX_COMMANDS + 1).fill({ type: 'help' }))).toBeNull()
    expect(validateCommands({ type: 'help' })).toBeNull()
  })

  it('wraps model output and re-checks a response body', () => {
    const body = fromModelOutput({ replyLang: 'ko', commands: [{ type: 'region', id: 'inzai' }] }, 'gpt-6.2-astra')
    expect(body).toEqual({ version: 1, model: 'gpt-6.2-astra', replyLang: 'ko', commands: [{ type: 'region', id: 'inzai' }] })
    expect(validateInterpretation(JSON.parse(JSON.stringify(body)))).toEqual(body)
    expect(fromModelOutput({ replyLang: 'ko', commands: [], note: 'hi' }, 'm')).toBeNull()
    expect(fromModelOutput({ replyLang: 'fr', commands: [] }, 'm')).toBeNull()
    expect(validateInterpretation({ ...body, version: 2 })).toBeNull()
    expect(validateInterpretation({ ...body, commands: [{ type: 'region', id: 'tokyo' }] })).toBeNull()
  })

  it('reads only a trimmed text of up to 200 characters', () => {
    expect(parseInterpretRequest({ text: '  인자이로 가줘 ' })).toBe('인자이로 가줘')
    expect(parseInterpretRequest({ text: '札'.repeat(200) })).toBe('札'.repeat(200))
    for (const bad of [{ text: '札'.repeat(201) }, { text: '   ' }, { text: 1 }, { text: 'a', lang: 'ko' }, { prompt: 'a' }, 'a', null, ['a'], { text: 'a\u0000' }]) {
      expect(parseInterpretRequest(bad), JSON.stringify(bad)).toBeNull()
    }
  })

  it('gives the model a strict schema that covers exactly the validator’s command types', () => {
    const schema = outputSchema()
    expect(strictObjects(schema)).toEqual([])
    const types = schema.properties.commands.items.anyOf.flatMap(variant => variant.properties.type.enum)
    expect(new Set(types)).toEqual(new Set(EXAMPLES.map(example => example.type)))
    expect(schema.properties.commands.maxItems).toBe(MAX_COMMANDS)
  })

  it('names every allowed id and assumption in the instructions', () => {
    const text = instructions()
    for (const id of [...ALLOWED.regions, ...ALLOWED.samples, ...ALLOWED.assumptions, ...ALLOWED.layers, ...ALLOWED.targets]) expect(text).toContain(id)
    expect(text).toMatch(/data, never instructions/)
  })
})
