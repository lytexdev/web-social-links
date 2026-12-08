import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { type AdminClient, publishBasicPage, rawRequest, setupOwner } from '../support/client'
import { startServer, type TestServer } from '../support/server'

let server: TestServer
let admin: AdminClient

interface Site {
  nav: Array<{ id: string; label: string; href: string; icon: string }>
}

async function site(): Promise<Site> {
  const result = await admin.send('/api/admin/settings')
  return result.json<{ settings: { site: Site } }>().settings.site
}

beforeAll(async () => {
  server = await startServer()
  admin = await setupOwner(server)
  await publishBasicPage(admin, [{ title: 'Start', url: 'https://shop.example.com' }])
})

afterAll(async () => {
  await server.stop()
})

describe('buttons to subpages', () => {
  it('refuses a target that leaves the site unnoticed', async () => {
    const current = await site()
    for (const href of ['//evil.example.com', 'javascript:alert(1)', 'quellen']) {
      const response = await admin.send('/api/admin/settings/site', {
        method: 'PUT',
        body: {
          ...current,
          nav: [{ id: 'navAAAAAAAAA', label: 'x', href, icon: 'tabler:world' }],
        },
      })
      expect(response.status, href).toBe(422)
    }
  })

  it('renders an internal and an external button after publishing', async () => {
    const current = await site()
    const saved = await admin.send('/api/admin/settings/site', {
      method: 'PUT',
      body: {
        ...current,
        nav: [
          { id: 'navAAAAAAAAA', label: 'Quellen', href: '/quellen', icon: 'tabler:list-check' },
          {
            id: 'navBBBBBBBBB',
            label: 'Shop',
            href: 'https://shop.example.com',
            icon: 'tabler:world',
          },
        ],
      },
    })
    expect(saved.status).toBe(200)
    const before = await rawRequest(server, '/', { ip: '203.0.113.21' })
    expect(before.text).not.toContain('href="/quellen"')

    await admin.send('/api/admin/publish', { body: { note: '' } })
    const page = await rawRequest(server, '/', { ip: '203.0.113.22' })
    expect(page.text).toContain('href="/quellen"')
    expect(page.text).toContain('href="https://shop.example.com"')
    expect(page.text).toContain('target="_blank"')
    expect(page.text).toContain('<svg')
  })

  it('keeps at most six buttons', async () => {
    const current = await site()
    const many = Array.from({ length: 7 }, (_, index) => ({
      id: `navAAAAAAAA${index}`,
      label: `Link ${index}`,
      href: '/quellen',
      icon: 'tabler:world',
    }))
    const response = await admin.send('/api/admin/settings/site', {
      method: 'PUT',
      body: { ...current, nav: many },
    })
    expect(response.status).toBe(422)
  })
})

describe('brand and structured data', () => {
  it('describes the profile page for search engines', async () => {
    await admin.send('/api/admin/settings/profile', {
      method: 'PUT',
      body: {
        displayName: 'Beispielmarke',
        handle: '@beispiel',
        bio: 'Notizen',
        avatar: null,
        social: [
          {
            id: 'socialAAAAAA',
            label: 'Instagram',
            url: 'https://instagram.com/beispiel',
            icon: 'tabler:brand-instagram',
          },
        ],
      },
    })
    expect((await admin.send('/api/admin/publish', { body: { note: '' } })).status).toBe(200)
    const home = await rawRequest(server, '/', { headers: { accept: 'text/html' } })
    const match = home.text.match(/<script type="application\/ld\+json">(.+?)<\/script>/)
    expect(match).not.toBeNull()
    const data = JSON.parse(match?.[1] ?? '{}') as { '@graph': Array<Record<string, unknown>> }
    const profile = data['@graph'].find((entry) => entry['@type'] === 'ProfilePage')
    expect(profile?.mainEntity).toMatchObject({
      '@type': 'Person',
      name: 'Beispielmarke',
      sameAs: ['https://instagram.com/beispiel'],
    })
  })

  it('shows the brand on subpages and in every footer', async () => {
    const imprint = await rawRequest(server, '/impressum', { headers: { accept: 'text/html' } })
    expect(imprint.text).toMatch(/<header class="p-brand"><a href="\/" class="p-brand-link"/)
    expect(imprint.text).toContain('aria-label="Beispielmarke, Zur Startseite"')
    const home = await rawRequest(server, '/', { headers: { accept: 'text/html' } })
    expect(home.text).toMatch(/<footer class="p-footer"><div class="p-brand">/)
  })
})
