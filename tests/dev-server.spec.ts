import { expect, test } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let url: string

test.beforeAll(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 0 }, clearScreen: false })
  await server.listen()
  const address = server.httpServer!.address()
  if (!address || typeof address === 'string') throw new Error('No development server address')
  url = `http://127.0.0.1:${address.port}/`
})
test.afterAll(async () => { await server?.close() })

test('the development entry renders with a nonced React preamble and no script CSP errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' && /Content Security Policy|preamble/.test(message.text())) errors.push(message.text())
  })
  await page.addInitScript(() => localStorage.setItem('sitecheck:language:v1', 'en'))
  const response = await page.goto(url)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Where will you build your next data center?')
  await page.getByTestId('agent-prompt').fill('5 MW in Hokkaido')
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeEnabled()
  const policy = response!.headers()['content-security-policy']
  const nonce = await page.locator('meta[property="csp-nonce"]').evaluate(element => element.getAttribute('nonce') || (element as HTMLElement).nonce)
  expect(nonce).toBeTruthy()
  expect(policy).toContain(`script-src 'self' 'nonce-${nonce}'`)
  expect(policy.split('script-src')[1].split(';')[0]).not.toContain('unsafe-inline')
  expect(errors).toEqual([])
})
