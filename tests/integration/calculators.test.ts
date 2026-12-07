import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { type AdminClient, publishBasicPage, rawRequest, setupOwner } from '../support/client'
import { startServer, type TestServer } from '../support/server'

let server: TestServer
let admin: AdminClient

const SETTINGS = {
  path: 'rechner',
  indexTitle: 'Rechner',
  indexIntro: 'Werkzeuge zum Nachrechnen.',
  calories: { enabled: true, title: 'Kalorienrechner', intro: 'Grundumsatz und Bedarf.' },
  peptide: { enabled: true, title: 'Peptid-Rechner', intro: 'Konzentration und Einheiten.' },
  halflife: { enabled: true, title: 'Wirkstoff-Abbau', intro: 'Was noch im Körper ist.' },
}

async function page(path: string) {
  return rawRequest(server, path, {
    headers: {
      accept: 'text/html',
      'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36',
    },
  })
}

function reading(html: string, key: string): string {
  return new RegExp(`data-calc="${key}"[^>]*>([^<]*)`).exec(html)?.[1]?.trim() ?? ''
}

beforeAll(async () => {
  server = await startServer({ ANALYTICS_FLUSH_SECONDS: '1' })
  admin = await setupOwner(server)
})

afterAll(async () => {
  await server.stop()
})

describe('calculator settings', () => {
  it('refuses a reserved address and an address taken by a short link', async () => {
    const reserved = await admin.send('/api/admin/settings/calculators', {
      method: 'PUT',
      body: { ...SETTINGS, path: 'admin' },
    })
    expect(reserved.status).toBe(422)
    await admin.send('/api/admin/settings/calculators', { method: 'PUT', body: SETTINGS })
    const slug = await admin.send('/api/admin/slugs', {
      body: { kind: 'url', slug: 'rechner', url: 'https://example.com' },
    })
    expect(slug.status).toBe(409)
  })

  it('stays hidden until the settings are published', async () => {
    expect((await page('/guides/rechner')).status).toBe(404)
    await publishBasicPage(admin, [{ title: 'Start', url: 'https://shop.example.com' }])
    expect((await page('/guides/rechner')).status).toBe(200)
  })
})

describe('calculator pages', () => {
  it('lists the enabled calculators and hides the disabled ones', async () => {
    const index = await page('/guides/rechner')
    expect(index.text).toContain('href="/guides/rechner/kalorien"')
    expect(index.text).toContain('href="/guides/rechner/peptide"')
    await admin.send('/api/admin/settings/calculators', {
      method: 'PUT',
      body: { ...SETTINGS, peptide: { ...SETTINGS.peptide, enabled: false } },
    })
    await admin.send('/api/admin/publish', { body: { note: '' } })
    expect((await page('/guides/rechner')).text).not.toContain('href="/guides/rechner/peptide"')
    expect((await page('/guides/rechner/peptide')).status).toBe(404)
    await admin.send('/api/admin/settings/calculators', { method: 'PUT', body: SETTINGS })
    await admin.send('/api/admin/publish', { body: { note: '' } })
  })

  it('renders a linked image with a caption below the calculator', async () => {
    await admin.send('/api/admin/settings/calculators', {
      method: 'PUT',
      body: {
        ...SETTINGS,
        calories: {
          ...SETTINGS.calories,
          content:
            '## Dazu passend\n\n[![Waage](/media/abcdefghijkl-1a2b3c4d-640.webp "Unsere Empfehlung")](https://shop.example.com/waage)',
        },
      },
    })
    await admin.send('/api/admin/publish', { body: { note: '' } })
    const rendered = await page('/guides/rechner/kalorien')
    expect(rendered.text).toContain('<h2>Dazu passend</h2>')
    expect(rendered.text).toContain('<figure>')
    expect(rendered.text).toContain('href="https://shop.example.com/waage" rel="noopener"')
    expect(rendered.text).toContain('<img src="/media/abcdefghijkl-1a2b3c4d-640.webp" alt="Waage">')
    expect(rendered.text).toContain('<figcaption>Unsere Empfehlung</figcaption>')
    await admin.send('/api/admin/settings/calculators', { method: 'PUT', body: SETTINGS })
    await admin.send('/api/admin/publish', { body: { note: '' } })
  })

  it('computes the calories on the server without cookies or inline scripts', async () => {
    const result = await page(
      '/guides/rechner/kalorien?sex=female&age=42&height=165&weight=62&fat=24&activity=moderate&sessions=4&minutes=45&intensity=hard',
    )
    expect(result.status).toBe(200)
    expect(result.headers['set-cookie']).toBeUndefined()
    expect(String(result.headers['content-security-policy'])).not.toContain('unsafe-inline')
    expect(reading(result.text, 'lbm')).toBe('47,1')
    expect(reading(result.text, 'bmr')).toBe('1.388')
    expect(reading(result.text, 'tdee')).toBe('2.374')
    expect(result.text).toContain('value="42"')
    expect(result.text).toContain('<script src="/js/calculators.js" type="module">')
    expect(result.text).not.toMatch(/<script(?![^>]*src=)[^>]*>/)
  })

  it('computes the peptide units and the reach of the vial', async () => {
    const result = await page(
      '/guides/rechner/peptide?vial=10&solvent=1&dose=0.5&unit=mg&scale=u40&size=0.5',
    )
    expect(reading(result.text, 'units')).toBe('2')
    expect(reading(result.text, 'capacityUnits')).toBe('20')
    expect(reading(result.text, 'concentrationMgMl')).toBe('10')
    expect(reading(result.text, 'wholeDoses')).toBe('20')
    expect(result.text).toContain('class="c-fill" data-calc-fill')
  })

  it('renders the nasal spray from the address alone', async () => {
    const result = await page(
      '/guides/rechner/peptide?mode=spray&vial=5&solvent=2&dose=250&spray=100',
    )
    expect(reading(result.text, 'spraysPerDose')).toBe('1')
    expect(reading(result.text, 'mcgPerSpray')).toBe('250')
    expect(result.text).toContain('class="c-spray"')
    expect(result.text).toContain('data-calc-dose')
    expect(result.text).toMatch(/<figure class="c-syringe"[^>]*hidden/)
  })

  it('splits the input into numbered steps and offers a reset', async () => {
    const result = await page('/guides/rechner/wirkstoff-abbau?substance=caffeine&dose=200&hours=5')
    expect(result.text).toContain('class="c-step-num"')
    expect(result.text).toContain('<span class="sr-only">Schritt 1: </span>')
    expect(result.text).toContain('>Wirkstoff</span>')
    expect(result.text).toContain(
      'href="/guides/rechner/wirkstoff-abbau" class="p-button" data-reset',
    )
    expect(result.text).toContain('class="c-detect"')
  })

  it('falls back to defaults for empty or impossible input', async () => {
    const empty = await page('/guides/rechner/kalorien')
    expect(empty.text).toContain('value="30"')
    expect(reading(empty.text, 'bmr')).toBe('1.699')
    const broken = await page('/guides/rechner/kalorien?age=abc&height=9999&weight=-5')
    expect(broken.text).toContain('value="30"')
    expect(broken.text).toContain('value="230"')
  })

  it('computes what is left of a dose and shows the substance data', async () => {
    const result = await page('/guides/rechner/wirkstoff-abbau?substance=caffeine&dose=200&hours=5')
    expect(result.status).toBe(200)
    expect(reading(result.text, 'percent')).toBe('50')
    expect(reading(result.text, 'remaining')).toBe('100')
    expect(reading(result.text, 'half')).toBe('5')
    expect(result.text).toContain('Paraxanthin')
    expect(result.text).toContain('Nachweis im Urin')
    expect(result.text).toContain('<polyline points="0.0,0.0')
  })

  it('shows the build-up only for repeated intake', async () => {
    const once = await page('/guides/rechner/wirkstoff-abbau?substance=caffeine&dose=100&hours=1')
    expect(once.text).toMatch(/data-calc-when="repeated" hidden/)
    const repeated = await page(
      '/guides/rechner/wirkstoff-abbau?substance=caffeine&dose=100&hours=1&interval=5',
    )
    expect(reading(repeated.text, 'accumulation')).toBe('2')
    expect(reading(repeated.text, 'steadyPeak')).toBe('200')
    expect(repeated.text).not.toMatch(/data-calc-when="repeated" hidden/)
  })

  it('shows the course of the effect but no decay curve without a measured half-life', async () => {
    const result = await page(
      '/guides/rechner/wirkstoff-abbau?substance=hhc&route=smoked&hours=0.2',
    )
    expect(result.text).toContain('keine Halbwertszeit gemessen')
    expect(result.text).toContain('HHC-COOH')
    expect(result.text).toMatch(/data-calc-when="model" hidden/)
    expect(result.text).not.toMatch(/data-calc-when="hasEffect" hidden/)
    expect(reading(result.text, 'effectNow')).toBe('100')
  })

  it('turns cannabis flower into milligrams and separates the routes', async () => {
    const smoked = await page(
      '/guides/rechner/wirkstoff-abbau?substance=thc&route=smoked&amount=0.5&potency=20&hours=0',
    )
    expect(smoked.status).toBe(200)
    expect(smoked.text).toContain('Menge Blüten in Gramm')
    expect(smoked.text).toContain('THC-Gehalt in Prozent')
    expect(reading(smoked.text, 'content')).toBe('100')
    expect(reading(smoked.text, 'bio')).toBe('25')
    expect(reading(smoked.text, 'absorbed')).toBe('25')
    expect(smoked.text).toContain('class="c-chart c-chart-effect"')
    expect(smoked.text).toContain('c-marked c-blood')
    expect(smoked.text).toContain('c-marked c-urine')
    const eaten = await page(
      '/guides/rechner/wirkstoff-abbau?substance=thc&route=oral&amount=0.5&potency=20&hours=0',
    )
    expect(reading(eaten.text, 'absorbed')).toBe('6')
    expect(reading(eaten.text, 'half')).toBe('30')
    const regular = await page(
      '/guides/rechner/wirkstoff-abbau?substance=thc&preparation=regular&hours=24',
    )
    expect(reading(regular.text, 'half')).toBe('120')
  })

  it('works out alcohol with the Widmark formula instead of a half-life', async () => {
    const result = await page(
      '/guides/rechner/wirkstoff-abbau?substance=alcohol&amount=500&potency=5&weight=80&sex=male&hours=1',
    )
    expect(result.status).toBe(200)
    expect(result.text).toContain('Getränkemenge in Milliliter')
    expect(result.text).toContain('Körpergewicht in Kilogramm')
    expect(reading(result.text, 'bac')).toBe('0,36')
    expect(reading(result.text, 'remaining')).toBe('0,29')
    expect(reading(result.text, 'rate')).toBe('0,15')
    expect(result.text).toContain('Nachweis der Fahrtüchtigkeit')
    expect(result.text).toMatch(/data-calc-when="!zero" hidden/)
    expect(result.text).toMatch(/data-calc-when="hasEffect" hidden/)
  })

  it('lists the calculators on the guides overview and redirects the old address', async () => {
    const guides = await page('/guides')
    expect(guides.status).toBe(200)
    expect(guides.text).toContain('href="/guides/rechner"')
    expect(guides.text).toContain('href="/" class="p-back"')
    expect((await page('/guides/rechner')).text).toContain('href="/guides" class="p-back"')
    const old = await page('/rechner/kalorien?age=40&height=180')
    expect(old.status).toBe(301)
    expect(old.headers.location).toBe('/guides/rechner/kalorien?age=40&height=180')
    expect((await page('/rechner')).headers.location).toBe('/guides/rechner')
    expect((await page('/guides/nope')).status).toBe(404)
    const slug = await admin.send('/api/admin/slugs', {
      body: { kind: 'url', slug: 'guides', url: 'https://example.com' },
    })
    expect(slug.status).toBe(409)
  })

  it('answers unknown calculators with 404', async () => {
    expect((await page('/guides/rechner/nope')).status).toBe(404)
    expect((await page('/guides/rechner/kalorien/extra')).status).toBe(404)
    expect((await page('/guides/rechner/wirkstoff-abbau?substance=../etc')).status).toBe(200)
  })

  it('does not count as page views', async () => {
    await new Promise((done) => setTimeout(done, 1500))
    const stats = await admin.send('/api/admin/stats?range=7d')
    expect(stats.json<{ summary: { views: number } }>().summary.views).toBe(0)
  })
})
