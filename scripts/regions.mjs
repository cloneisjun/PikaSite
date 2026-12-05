export const regions = [
  { id: 'inzai', utilityArea: 'kanto', bbox: [139.88, 35.55, 140.48, 36.05], center: [140.138, 35.801] },
  { id: 'tama', utilityArea: 'kanto', bbox: [139.1, 35.35, 139.7, 35.85], center: [139.421, 35.617] },
  { id: 'osaka', utilityArea: 'kansai', bbox: [135.35, 34.55, 135.95, 35.05], center: [135.55, 34.854] },
  { id: 'ishikari', utilityArea: 'hokkaido', bbox: [141.05, 43.0, 141.65, 43.5], center: [141.3, 43.194] },
  { id: 'kitakyushu', utilityArea: 'kyushu', bbox: [130.5, 33.7, 131.1, 34.2], center: [130.785, 33.945] },
]

export const userAgent = 'SiteCheck/0.1 (public-data research; local prototype; https://www.openstreetmap.org)'

export async function fetchRetry(url, options = {}) {
  let lastError
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: { 'User-Agent': userAgent, ...options.headers },
        signal: AbortSignal.timeout(90_000),
      })
      if ([406, 429, 502, 503, 504].includes(response.status)) {
        throw new Error(`Retryable HTTP ${response.status}: ${url}`)
      }
      return response
    } catch (error) {
      lastError = error
      if (attempt === 4) break
      const delay = Math.min(30_000, 2000 * 2 ** attempt)
      console.warn(`${error.message}; backoff ${delay}ms`)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  throw lastError
}
