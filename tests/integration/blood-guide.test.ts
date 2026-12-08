import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { type AdminClient, publishBasicPage, rawRequest, setupOwner } from '../support/client'
import { startServer, type TestServer } from '../support/server'

let server: TestServer
let admin: AdminClient

async function page(path: string) {
  return rawRequest(server, path, {
    headers: {
      accept: 'text/html',
      'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36',
    },
  })
}

beforeAll(async () => {
  server = await startServer()
  admin = await setupOwner(server)
  await publishBasicPage(admin, [{ title: 'Start', url: 'https://shop.example.com' }])
})

afterAll(async () => {
  await server.stop()
})

describe('blood value guide', () => {
  it('lists the guide on the guides overview and renders its index', async () => {
    const overview = await page('/guides')
    expect(overview.status).toBe(200)
    expect(overview.text).toContain('href="/guides/blutwerte"')
    const index = await page('/guides/blutwerte')
    expect(index.status).toBe(200)
    expect(index.text).toContain('/js/blood-guide.js')
    expect(index.text).toContain('application/ld+json')
    expect(index.headers['cache-control']).toBe('no-cache')
  })

  it('searches on the server without JavaScript, tolerating typos and lay terms', async () => {
    const typo = await page('/guides/blutwerte?q=ferittin')
    expect(typo.text).toContain('href="/guides/blutwerte/ferritin"')
    const lay = await page('/guides/blutwerte?q=langzeitzucker')
    expect(lay.text).toContain('href="/guides/blutwerte/hba1c"')
  })

  it('renders a marker page with ranges, sources and structured data', async () => {
    const response = await page('/guides/blutwerte/ferritin')
    expect(response.status).toBe(200)
    expect(response.text).toContain('MedicalWebPage')
    expect(response.text).toContain('MedicalTest')
    expect(response.text).toContain('https://doi.org/')
    expect(response.text).toContain('id="einordner"')
    expect(response.text).toContain('id="kurz-h">Kurz gesagt</h2>')
    expect(response.text).toMatch(/id="ansicht-einfach"[^>]*checked/)
    expect(response.text).toMatch(/id="physiologie"[^>]*data-expert/)
    expect(response.headers['x-robots-tag']).toContain('index')
  })

  it('serves one glossary for all guides and moves the old address there', async () => {
    const glossary = await page('/guides/glossar')
    expect(glossary.status).toBe(200)
    expect(glossary.text).toContain('id="immunoassay"')
    expect(glossary.text).toContain('href="#sandwich-assay"')
    expect(glossary.text).not.toContain('aria-label="Blutwerte-Guide"')
    const old = await page('/guides/blutwerte/glossar')
    expect(old.status).toBe(301)
    expect(old.headers.location).toBe('/guides/glossar')
    const marker = await page('/guides/blutwerte/ferritin')
    expect(marker.text).toMatch(/class="b-term-link" href="\/guides\/glossar#/)
    expect(marker.text).not.toContain('/guides/blutwerte/glossar')
    const overview = await page('/guides')
    expect(overview.text).toContain('href="/guides/glossar"')
    const sitemap = await page('/sitemap.xml')
    expect(sitemap.text).toContain('/guides/glossar</loc>')
    expect(sitemap.text).not.toContain('/guides/blutwerte/glossar</loc>')
  })

  it('links a prerendered preview image per guide page that messengers may fetch', async () => {
    const marker = await page('/guides/blutwerte/ferritin')
    const match = marker.text.match(
      /property="og:image" content="https?:\/\/[^/"]+(\/og\/blutwerte\/ferritin-[0-9a-f]{12}\.jpg)"/,
    )
    expect(match).not.toBeNull()
    expect(marker.text).toContain('content="summary_large_image"')
    const image = await rawRequest(server, match?.[1] ?? '')
    expect(image.status).toBe(200)
    expect(image.headers['content-type']).toBe('image/jpeg')
    expect(image.headers['cross-origin-resource-policy']).toBe('cross-origin')
    expect(image.headers['cache-control']).toContain('immutable')
    const calculator = await page('/guides/blutwerte/rechner/homa')
    expect(calculator.text).toMatch(/\/og\/blutwerte\/rechner-homa-[0-9a-f]{12}\.jpg/)
    const index = await page('/guides/blutwerte')
    expect(index.text).toMatch(/\/og\/blutwerte\/index-[0-9a-f]{12}\.jpg/)
  })

  it('places a submitted value without storing the page in any cache', async () => {
    const response = await page('/guides/blutwerte/ferritin?wert=20&unit=%C2%B5g%2Fl')
    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.headers['x-robots-tag']).toContain('noindex')
    expect(response.text).toContain('Der Wert liegt')
  })

  it('computes a calculator on the server for the no script fallback', async () => {
    const response = await page(
      '/guides/blutwerte/rechner/homa?glucose=90&glucoseUnit=mg%2Fdl&insulin=10&insulinUnit=%C2%B5U%2Fml',
    )
    expect(response.status).toBe(200)
    expect(response.text).toContain('2,22')
    expect(response.headers['cache-control']).toBe('no-store')
  })

  it('answers unknown entries with 404', async () => {
    expect((await page('/guides/blutwerte/gibt-es-nicht')).status).toBe(404)
    expect((await page('/guides/blutwerte/rechner/nope')).status).toBe(404)
    expect((await page('/guides/blutwerte/ferritin/mehr')).status).toBe(404)
  })

  it('renders every tool page', async () => {
    for (const tool of [
      'rechner',
      'rechner/einheiten',
      'muster',
      'vergleich?m=ferritin,tsh',
      'panel',
      'checkliste',
      'netzwerk',
      'hinweise',
      'grafiken',
    ]) {
      expect((await page(`/guides/blutwerte/${tool}`)).status, tool).toBe(200)
    }
  })

  it('lists the guide pages in the sitemap and points robots.txt at it', async () => {
    const sitemap = await rawRequest(server, '/sitemap.xml')
    expect(sitemap.status).toBe(200)
    expect(sitemap.headers['content-type']).toContain('application/xml')
    expect(sitemap.text).toContain('/guides/blutwerte/ferritin</loc>')
    expect(sitemap.text).toContain('/guides/blutwerte/rechner/homa</loc>')
    expect(sitemap.text).not.toContain('/admin')
    const robots = await rawRequest(server, '/robots.txt')
    expect(robots.text).toContain('Sitemap: ')
  })
})
