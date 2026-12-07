import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { expectAccessible, login } from './fixtures'

async function pickSubstance(page: Page, term: string, expected: RegExp): Promise<void> {
  const search = page.getByRole('combobox', { name: 'Wirkstoff' })
  await search.fill(term)
  await search.press('ArrowDown')
  await search.press('Enter')
  await expect(search).toHaveValue(expected)
}

test('enables both calculators and publishes them', async ({ page }) => {
  await login(page)
  await page.waitForURL(/\/admin$/)
  await page.getByRole('link', { name: 'Tools & Rechner' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tools & Rechner' })).toBeVisible()
  await expectAccessible(page)
  await page
    .getByRole('checkbox', { name: 'Rechner unter /guides/rechner/kalorien anzeigen' })
    .check()
  await page.getByRole('textbox', { name: 'Titel', exact: true }).first().fill('Kalorienrechner')
  await page
    .getByRole('checkbox', { name: 'Rechner unter /guides/rechner/peptide anzeigen' })
    .check()
  await page
    .getByRole('checkbox', { name: 'Rechner unter /guides/rechner/wirkstoff-abbau anzeigen' })
    .check()
  await page.getByRole('textbox', { name: 'Titel', exact: true }).nth(1).fill('Peptid-Rechner')
  await page.getByRole('textbox', { name: 'Titel', exact: true }).last().fill('Wirkstoff-Abbau')
  await page.getByRole('button', { name: 'Veröffentlichen' }).click()
  await page.getByRole('button', { name: 'Jetzt veröffentlichen' }).click()
  await expect(page.getByText(/Revision \d+ ist live/)).toBeVisible()
})

test('the calorie calculator updates while typing and stays shareable', async ({ page }) => {
  await page.goto('/guides/rechner')
  await expectAccessible(page)
  await page.getByRole('link', { name: /Kalorienrechner/ }).click()
  await expect(page).toHaveURL(/\/guides\/rechner\/kalorien/)
  await expectAccessible(page)
  const total = page.locator('[data-calc="tdee"]').first()
  await expect(total).toHaveText('2.538')
  await page.fill('#c-weight', '95')
  await expect(total).toHaveText('2.867')
  await expect(page).toHaveURL(/weight=95/)
  await page.fill('#c-fat', '20')
  await expect(page.locator('[data-calc="lbm"]')).toHaveText('76')
  await expect(page.locator('[data-calc="bmr"]').first()).toHaveText('2.012')
  await expect(page.locator('[data-calc-when="usesKatch"]').first()).toBeVisible()
  expect(await page.evaluate(() => document.cookie)).toBe('')
})

test('the peptide calculator draws the syringe and warns about awkward amounts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/guides/rechner/peptide')
  await expectAccessible(page)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(overflow).toBe(false)
  const units = page.locator('[data-calc="units"]').first()
  await expect(units).toHaveText('10')
  await page.selectOption('select[name="size"]', '0.3')
  await page.fill('#c-dose', '2')
  await page.fill('#c-dose', '2000')
  await expect(page.getByText('Die Menge passt nicht in die gewählte Spritze.')).toBeVisible()
  await page.fill('#c-dose', '250')
  await expect(units).toHaveText('10')
  await expect(page.locator('[data-calc-fill]')).toHaveAttribute('width', '78')
  await expect(page.locator('[data-calc-seal]')).toHaveAttribute('x', '122')
  await expect(page.locator('[data-calc="scaleHalf"]')).toHaveText('15')
  await expect(page.locator('[data-alt="4"] [data-alt-units]')).toHaveText('25')
  await expect(page.locator('[data-alt="4"] [data-alt-fits]')).toBeVisible()
  await expect(page.locator('[data-alt="2"]')).toHaveAttribute('data-current', 'true')
})

test('the calculators work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto(
    '/guides/rechner/kalorien?age=40&height=190&weight=90&activity=sitting&sessions=0',
  )
  await expect(page.locator('[data-calc="bmr"]').first()).toHaveText('1.893')
  await expect(page.getByRole('button', { name: 'Berechnen' })).toBeVisible()
  await context.close()
})

test('the decay calculator switches substance, curve and reference together', async ({ page }) => {
  await page.goto('/guides/rechner/wirkstoff-abbau?substance=caffeine&dose=200&hours=5')
  await expectAccessible(page)
  await expect(page.locator('[data-calc="percent"]')).toHaveText('50')
  await expect(page.locator('[data-calc="remaining"]').last()).toHaveText('100')
  await page.fill('#c-hours', '10')
  await expect(page.locator('[data-calc="percent"]')).toHaveText('25')
  await pickSubstance(page, 'lisdexam', /Lisdexamfetamin/)
  await expect(page.locator('[data-calc="half"]').first()).toHaveText('11')
  await expect(page.locator('[data-calc="low"]')).toHaveText('9')
  await expect(page.locator('[data-calc-text="blood"]')).toContainText('Dexamfetamin')
  await expect(page.locator('[data-calc-duration="t97"]')).toHaveText('2,3 Tage')
  const curve = await page.locator('[data-calc-curve="remaining"]').getAttribute('points')
  expect(curve?.startsWith('0.0,0.0')).toBe(true)
  await page.fill('#c-interval', '12')
  await expect(page.locator('[data-calc="accumulation"]')).toBeVisible()
  expect(await page.evaluate(() => document.cookie)).toBe('')
})

test('the decay calculator shows the effect curve without a half-life', async ({ page }) => {
  await page.goto('/guides/rechner/wirkstoff-abbau?substance=hhc&route=smoked&hours=0.2')
  await expectAccessible(page)
  await expect(page.getByText('keine Halbwertszeit gemessen').first()).toBeVisible()
  await expect(page.locator('[data-calc="percent"]')).toBeHidden()
  await expect(page.locator('[data-chart="remaining"]')).toBeHidden()
  await expect(page.locator('[data-chart="effect"]')).toBeVisible()
  await expect(page.locator('[data-calc="effectNow"]')).toHaveText('100')
  await expect(page.getByText('HHC-COOH').first()).toBeVisible()
  await pickSubstance(page, 'koffein', /Koffein/)
  await expect(page.locator('[data-calc="percent"]')).toBeVisible()
  await expect(page.locator('[data-chart="remaining"]')).toBeVisible()
})

test('cannabis is worked out from the flower and the route', async ({ page }) => {
  await page.goto(
    '/guides/rechner/wirkstoff-abbau?substance=thc&route=smoked&amount=0.5&potency=20',
  )
  await expectAccessible(page)
  await expect(page.getByLabel('Menge Blüten in Gramm')).toHaveValue('0.5')
  await expect(page.locator('[data-calc="content"]')).toHaveText('100')
  await expect(page.locator('[data-calc="absorbed"]')).toHaveText('25')
  await expect(page.locator('[data-calc="peak"]')).toHaveCount(0)
  await page.selectOption('#c-route', 'oral')
  await expect(page.locator('[data-calc="absorbed"]')).toHaveText('6')
  await expect(page.locator('[data-calc-duration="peak"]')).toHaveText('2 h')
  await page.fill('#c-potency', '10')
  await expect(page.locator('[data-calc="content"]')).toHaveText('50')
  await expect(page).toHaveURL(/potency=10/)
})

test('alcohol falls by a fixed amount per hour', async ({ page }) => {
  await page.goto(
    '/guides/rechner/wirkstoff-abbau?substance=alcohol&amount=500&potency=5&weight=80',
  )
  await expectAccessible(page)
  await expect(page.locator('[data-chart="effect"]')).toBeHidden()
  await expect(page.locator('[data-calc="bac"]')).toHaveText('0,36')
  await expect(page.locator('[data-calc="rate"]')).toHaveText('0,15')
  await expect(page.locator('[data-field="interval"]')).toBeHidden()
  await page.selectOption('#c-sex', 'female')
  await expect(page.locator('[data-calc="bac"]')).toHaveText('0,45')
  await page.fill('#c-hours', '1')
  await expect(page.locator('[data-calc="remaining"]').first()).toHaveText('0,37')
})

test('every public page offers a back link and a way to the top', async ({ page }) => {
  await page.goto('/guides/rechner/wirkstoff-abbau')
  const back = page.getByRole('link', { name: 'Alle Tools & Rechner' })
  await expect(back.locator('svg')).toBeVisible()
  const top = page.locator('[data-to-top]')
  await expect(top).toBeHidden()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(top).toBeVisible()
  await expect(top).toHaveAccessibleName('Nach oben')
  await top.click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(100)
})

test('the calculator copies its link and remembers input only on request', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/guides/rechner/kalorien')
  await page.fill('#c-weight', '83')
  await expect(page).toHaveURL(/weight=83/)
  await page.getByRole('button', { name: 'Link kopieren' }).click()
  await expect(page.getByRole('button', { name: 'Kopiert' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('weight=83')

  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await page.getByRole('checkbox', { name: 'Eingaben merken' }).check()
  await page.fill('#c-weight', '84')
  await expect(page).toHaveURL(/weight=84/)
  await page.goto('/guides/rechner/kalorien')
  await expect(page.locator('#c-weight')).toHaveValue('84')
  await page.getByRole('checkbox', { name: 'Eingaben merken' }).check()
  await page.locator('.c-tools [data-reset]').click()
  await expect(page.locator('#c-weight')).toHaveValue('75')
  await expect(page).not.toHaveURL(/weight=84/)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('the substance field searches and drives the dependent fields', async ({ page }) => {
  await page.goto('/guides/rechner/wirkstoff-abbau')
  const search = page.getByRole('combobox', { name: 'Wirkstoff' })
  await expect(search).toHaveValue('Koffein')
  await expect(page.locator('[data-field="route"]')).toBeHidden()
  await expect(page.locator('[data-field="preparation"]')).toBeHidden()

  await search.fill('ashwa')
  const list = page.getByRole('listbox', { name: 'Wirkstoff' })
  await expect(list.getByRole('option')).toHaveCount(1)
  await search.press('ArrowDown')
  await search.press('Enter')
  await expect(search).toHaveValue(/Ashwagandha/)
  await expect(page.locator('[data-field="preparation"]')).toBeVisible()
  await page.selectOption('#c-preparation', 'sensoril')
  await expect(page.locator('[data-calc="activeDose"]').first()).toHaveText('10')

  await search.fill('nikotin')
  await search.press('ArrowDown')
  await search.press('Enter')
  const route = page.locator('#c-route')
  await expect(page.locator('[data-field="route"]')).toBeVisible()
  await expect(route).toHaveValue('inhaled')
  await expect(page.locator('[data-route-note]')).toContainText('Sekunden')
  await page.selectOption('#c-route', 'transdermal')
  await expect(page.locator('[data-route-note]')).toContainText('Stunden')

  await search.fill('gibtesnicht')
  await expect(list).toContainText('Kein Wirkstoff gefunden.')
  await search.press('Escape')
  await expect(list).toBeHidden()
})

test('the decay curve can be read by pointer and by keyboard', async ({ page }) => {
  await page.goto('/guides/rechner/wirkstoff-abbau?substance=caffeine&dose=100&hours=5')
  const chart = page.locator('[data-chart="remaining"]')
  const readout = page.locator('#c-chart-readout')
  const probe = chart.locator('[data-probe]')
  await expect(probe).toBeHidden()
  await expect(readout).toContainText('Pfeiltasten')

  await chart.scrollIntoViewIfNeeded()
  const box = await chart.boundingBox()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await expect(probe).toBeVisible()
  await expect(readout).toContainText('Prozent übrig')

  await chart.focus()
  await page.keyboard.press('Home')
  await expect(readout).toContainText('100 Prozent übrig')
  await page.keyboard.press('End')
  const atEnd = await readout.textContent()
  expect(
    Number((atEnd ?? '').replace(/.*: ([\d,]+) Prozent.*/, '$1').replace(',', '.')),
  ).toBeLessThan(5)
  await page.keyboard.press('Escape')
  await expect(probe).toBeHidden()
  await expectAccessible(page)
})

test('the peptide calculator switches between syringe and nasal spray', async ({ page }) => {
  await page.goto('/guides/rechner/peptide?vial=5&solvent=2&dose=250')
  await expect(page.locator('[data-calc="units"]').first()).toHaveText('10')
  await expect(page.locator('.c-syringe')).toBeVisible()

  await page.getByRole('radio', { name: 'Nasenspray' }).check()
  await expect(page.locator('.c-syringe')).toBeHidden()
  await expect(page.locator('.c-spray')).toBeVisible()
  await expect(page.locator('[data-dot="0"]')).toHaveAttribute('data-level', 'full')
  await expect(page.locator('[data-dot="1"]')).toHaveAttribute('data-level', 'empty')
  await expect(page.locator('[data-calc-dose]')).toHaveAttribute('height', '8')
  await expect(page.locator('[data-calc="spraysPerDose"]')).toHaveText('1')
  await expect(page.locator('[data-calc="mcgPerSpray"]')).toHaveText('250')
  await expect(page.locator('[data-calc="spraysPerVial"]')).toHaveText('20')
  await page.fill('#c-spray', '50')
  await expect(page.locator('[data-calc="spraysPerDose"]')).toHaveText('2')
  await expect(page.locator('[data-dot="1"]')).toHaveAttribute('data-level', 'full')
  await expectAccessible(page)

  await page.getByRole('radio', { name: 'Spritze' }).check()
  await expect(page.locator('.c-syringe')).toBeVisible()
})

test('the theme switch is off until the operator turns it on', async ({ page }) => {
  await page.goto('/guides/rechner/kalorien')
  await expect(page.locator('[data-theme-toggle]')).toHaveCount(0)
  await login(page)
  await page.waitForURL(/\/admin$/)
  await page.getByRole('link', { name: 'Design' }).click()
  await page.getByRole('checkbox', { name: /Schalter für helles und dunkles Design/ }).check()
  await page.getByRole('button', { name: 'Veröffentlichen' }).click()
  await page.getByRole('button', { name: 'Jetzt veröffentlichen' }).click()
  await expect(page.getByText(/Revision \d+ ist live/)).toBeVisible()

  await page.goto('/guides/rechner/kalorien')
  const toggle = page.getByRole('button', { name: /Design umschalten/ })
  await expect(toggle).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBeUndefined()
  await toggle.click()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('light')
  await page.reload()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('light')
  await expectAccessible(page)
  await page.getByRole('button', { name: /Design umschalten/ }).click()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
})
