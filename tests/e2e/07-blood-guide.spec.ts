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

test('the simple view hides the expert sections and a deep link opens them', async ({ page }) => {
  await page.goto('/guides/blutwerte/ferritin')
  await expect(page.getByRole('heading', { name: 'Kurz gesagt' })).toBeVisible()
  const physiology = page.getByRole('heading', { name: 'Physiologie und Mechanismus' })
  await expect(physiology).toBeHidden()
  await page.getByText('Ausführlich', { exact: true }).click()
  await expect(physiology).toBeVisible()
  await page.reload()
  await expect(physiology).toBeVisible()
  await page.getByText('Einfach', { exact: true }).click()
  await page.goto('/guides/blutwerte/tsh#evidenz')
  await expect(page.getByRole('heading', { name: 'Evidenz', exact: true })).toBeVisible()
  await expectAccessible(page)
})

test('the cluster network zooms, explains a marker and goes full screen', async ({ page }) => {
  await page.goto('/guides/blutwerte/netzwerk')
  const svg = page.locator('.b-network-svg')
  const before = await svg.getAttribute('viewBox')
  await page.getByRole('button', { name: 'Vergrößern' }).click()
  await expect(svg).not.toHaveAttribute('viewBox', before ?? '')
  await page.getByRole('button', { name: 'Zurücksetzen' }).click()
  await expect(svg).toHaveAttribute('viewBox', before ?? '')
  const ferritin = page.locator('.b-node[data-slug="ferritin"]')
  await ferritin.hover()
  const card = page.locator('[data-b-network-card]')
  await expect(card).toBeVisible()
  await expect(card).toContainText('Ferritin')
  await expect(card.getByRole('link', { name: 'Marker öffnen' })).toHaveAttribute(
    'href',
    '/guides/blutwerte/ferritin',
  )
  await ferritin.focus()
  await expect(ferritin).toHaveAttribute('aria-describedby', 'b-network-card')
  await page.getByRole('button', { name: 'Vollbild' }).click()
  await expect(page.getByRole('button', { name: 'Vollbild beenden' })).toBeVisible()
  await page.getByRole('button', { name: 'Vollbild beenden' }).click()
  await expect(page.getByRole('button', { name: 'Vollbild', exact: true })).toBeVisible()
  await expectAccessible(page)
})

test('a tap on a network node shows the summary before it opens the marker', async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 800 },
  })
  const page = await context.newPage()
  await page.goto('/guides/blutwerte/netzwerk')
  const node = page.locator('.b-node[data-slug="ferritin"] circle')
  await node.tap()
  await expect(page.locator('[data-b-network-card]')).toBeVisible()
  await expect(page).toHaveURL(/\/netzwerk$/)
  await node.tap()
  await expect(page).toHaveURL(/\/guides\/blutwerte\/ferritin$/)
  await context.close()
})
