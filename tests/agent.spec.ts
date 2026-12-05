import { expect, test } from '@playwright/test'

test('agent first screen runs a Hokkaido request and hands off to the map', async ({ page }) => {
  await page.goto('/#agent')
  const english = page.getByRole('button', { name: 'English', exact: true })
  if (await english.count()) await english.click()
  await page.getByTestId('agent-prompt').fill('I would like to make a 5 million W data center in Hokkaido')
  await page.getByTestId('agent-prompt').press('Enter')
  await expect(page.getByText('5 MW · Ishikari / Hokkaido')).toBeVisible()
  await expect(page.getByTestId('agent-open-site')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByTestId('agent-ask-power')).toContainText('MVA')
  await expect(page.getByTestId('agent-ask-zoning')).toContainText('Who')
  await page.getByTestId('agent-open-site').click()
  await expect(page.getByTestId('agent-prompt')).toHaveCount(0)
  await expect(page.locator('.app-header')).not.toHaveAttribute('inert', '')
})
