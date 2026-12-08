import { expect, test } from '@playwright/test'
import { expectAccessible } from './fixtures'

test('search suggests markers for synonyms and typos', async ({ page }) => {
  await page.goto('/guides/blutwerte')
  await expectAccessible(page)
  const search = page.getByRole('combobox', { name: /suchen/ })
  await search.fill('Langzeitzucker')
  const option = page.getByRole('option').first()
  await expect(option).toContainText('HbA1c')
  await search.fill('ferittin')
  await expect(page.getByRole('option').first()).toContainText('Ferritin')
  await search.press('ArrowDown')
  await search.press('Enter')
  await expect(page).toHaveURL(/\/guides\/blutwerte\/ferritin$/)
})

test('filters narrow the list and can be reset', async ({ page }) => {
  await page.goto('/guides/blutwerte')
  await page.getByRole('link', { name: /Eisen/ }).first().click()
  await expect(page).toHaveURL(/kategorie=eisen/)
  await expect(page.getByRole('link', { name: 'Ferritin' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'HbA1c', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Filter zurücksetzen' }).click()
  await expect(page).toHaveURL(/\/guides\/blutwerte$/)
})

test('the gauge places a value without sending it to the server', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goto('/guides/blutwerte/ferritin')
  await expectAccessible(page)
  await page.getByLabel('Eigener Wert').fill('20')
  await expect(page.locator('[data-b-gauge-text] li').first()).toContainText('Der Wert liegt')
  await expect(page).toHaveURL(/#v:.*wert=20/)
  expect(requests.some((url) => url.includes('wert='))).toBe(false)
  await page.reload()
  await expect(page.getByLabel('Eigener Wert')).toHaveValue('20')
  await page.getByRole('button', { name: 'Eingabe löschen' }).click()
  await expect(page).not.toHaveURL(/wert=/)
})

test('the unit switch is remembered across pages', async ({ page }) => {
  await page.goto('/guides/blutwerte/hba1c')
  await page.getByRole('link', { name: 'SI', exact: true }).click()
  await expect(page).toHaveURL(/einheit=si/)
  await expect(page.locator('.b-table')).toContainText('mmol/mol')
  await page.goto('/guides/blutwerte/hba1c')
  await expect(page).toHaveURL(/einheit=si/)
  await page.getByRole('link', { name: 'Konventionell' }).click()
  await expect(page.locator('.b-table')).toContainText('%')
})

test('a calculator updates live and keeps values in the fragment', async ({ page }) => {
  await page.goto('/guides/blutwerte/rechner/homa')
  await expectAccessible(page)
  await page.getByRole('textbox', { name: 'Nüchtern-Glukose' }).fill('90')
  await page.getByRole('textbox', { name: 'Nüchtern-Insulin' }).fill('10')
  await expect(page.locator('[data-b-value="homaIr"]')).toHaveText('2,22')
  await expect(page).toHaveURL(/#v:/)
  await expect(page).not.toHaveURL(/\?glucose=/)
})

test('bookmarks are stored locally and can be deleted', async ({ page }) => {
  await page.goto('/guides/blutwerte/tsh')
  await page.getByRole('button', { name: 'Merken' }).click()
  await page.goto('/guides/blutwerte')
  const list = page.getByRole('region', { name: 'Gemerkte Marker' })
  await expect(list.getByRole('link', { name: /TSH/ })).toBeVisible()
  await page.getByRole('button', { name: 'Alle gemerkten Marker löschen' }).click()
  await expect(list).toBeHidden()
})

test('the panel builder and checklist work and print cleanly', async ({ page }) => {
  await page.goto('/guides/blutwerte/panel')
  await expectAccessible(page)
  await page.locator('.b-card').first().click()
  await expect(page.locator('.b-print table')).toBeVisible()
  await expect(page.getByRole('button', { name: /Drucken/ })).toBeVisible()
  await page.goto('/guides/blutwerte/checkliste')
  await expectAccessible(page)
  const first = page.getByRole('checkbox').first()
  await first.check()
  await page.reload()
  await expect(page.getByRole('checkbox').first()).toBeChecked()
  await page.getByRole('button', { name: 'Häkchen löschen' }).click()
  await expect(page.getByRole('checkbox').first()).not.toBeChecked()
})

test('tool pages pass accessibility checks in light mode and with reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  for (const path of [
    'muster',
    'vergleich?m=ferritin,tsh',
    'netzwerk',
    'grafiken',
    '../glossar',
    'hinweise',
  ]) {
    await page.goto(`/guides/blutwerte/${path}`)
    await expectAccessible(page)
  }
  await page.goto('/guides/blutwerte/grafiken')
  const animated = await page.evaluate(
    () =>
      [...document.querySelectorAll('.f-figure *')].filter(
        (node) => getComputedStyle(node).animationName !== 'none',
      ).length,
  )
  expect(animated).toBe(0)
})
