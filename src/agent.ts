export type Brief = Record<'country' | 'location' | 'budget' | 'power' | 'timeline', string | null>
export type MapAction = { label: string; longitude: number | null; latitude: number | null; zoom: number | null; layer: 'base' | 'power'; move: boolean }
export type Message = { role: 'user' | 'assistant'; content: string }
export type Reply = { message: string; brief: Brief; map: MapAction; ready: boolean; gaps: string[] }
export type ResearchTask = { id: string; name: string; question: string; layer: 'base' | 'power'; status: 'researching' | 'researched' | 'failed'; answer?: string; sources?: { url: string; title: string }[]; error?: string; checkedAt?: string }
export const emptyBrief: Brief = { country: null, location: null, budget: null, power: null, timeline: null }
export async function api<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, { ...(body !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), signal })
  let data
  try { data = await response.json() } catch { throw new Error('The AI service is unavailable. Start the PikaSite server, then retry.') }
  if (!response.ok) throw new Error(data.error || 'The request could not finish. Please retry.')
  return data
}
// Parse complete SSE frames only; a partial stream must not become a successful run.
export async function readResearch(response: Response, onTask: (task: ResearchTask) => void) {
  if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.error || 'Research could not start. Please retry.') }
  if (!response.body || !response.headers.get('Content-Type')?.includes('text/event-stream')) throw new Error('The research service is unavailable.')
  const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ''; let complete = false
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let end
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const frame = buffer.slice(0, end); buffer = buffer.slice(end + 2)
        if (!frame.startsWith('data: ')) continue
        const event = JSON.parse(frame.slice(6))
        if (event.type === 'task') onTask(event)
        if (event.type === 'done') complete = true
      }
    }
  } finally { reader.releaseLock() }
  if (!complete) throw new Error('The connection ended before research finished. Retry the unfinished questions.')
}
