import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  type AdminClient,
  multipart,
  publishBasicPage,
  rawRequest,
  setupOwner,
} from '../support/client'
import { startServer, type TestServer } from '../support/server'

let server: TestServer
let admin: AdminClient
let mediaId = ''
let mediaUrl = ''

async function page(path: string) {
  return rawRequest(server, path, { headers: { accept: 'text/html' } })
}

beforeAll(async () => {
  server = await startServer()
  admin = await setupOwner(server)
  await publishBasicPage(admin, [{ title: 'Start', url: 'https://shop.example.com' }])
  const form = multipart([
    {
      name: 'file',
      filename: 'plain.png',
      type: 'image/png',
      data: readFileSync('tests/fixtures/images/plain.png'),
    },
  ])
  const uploaded = await admin.send('/api/admin/media', {
    method: 'POST',
    rawBody: form.body,
    headers: { 'content-type': form.contentType },
  })
  expect(uploaded.status, uploaded.text).toBe(200)
  const body = uploaded.json<{ media: { id: string; url: string } }>().media
  mediaId = body.id
  mediaUrl = body.url
})

afterAll(async () => {
  await server.stop()
})

describe('media labels and guide images', () => {
  it('stores the AI flag on a medium', async () => {
    const patched = await admin.send(`/api/admin/media/${mediaId}`, {
      method: 'PATCH',
      body: { alt: 'Blutentnahme aus der Fingerbeere', aiGenerated: true },
    })
    expect(patched.status, patched.text).toBe(200)
    expect(patched.json<{ aiGenerated: boolean }>().aiGenerated).toBe(true)
  })

  it('shows a chosen image in the method chapter with an AI badge', async () => {
    const saved = await admin.send('/api/admin/settings/guides', {
      method: 'PUT',
      body: { blood: { enabled: true, images: { fingerprick: mediaId } } },
    })
    expect(saved.status, saved.text).toBe(200)
    const usage = await admin.send('/api/admin/media')
    const item = usage
      .json<Array<{ id: string; usages: Array<{ kind: string; label: string }> }>>()
      .find((entry) => entry.id === mediaId)
    expect(item?.usages).toContainEqual({
      kind: 'guide',
      id: 'fingerprick',
      label: 'Blutwerte-Guide: Fingerprick',
    })
    expect((await admin.send('/api/admin/publish', { body: { note: '' } })).status).toBe(200)
    const chapter = await page('/guides/blutwerte/kapillar-vs-venoes')
    expect(chapter.status).toBe(200)
    const section = chapter.text.slice(
      chapter.text.indexOf('id="fingerprick"'),
      chapter.text.indexOf('id="oberarmgeraete"'),
    )
    expect(section).toContain(`/media/${mediaId}-`)
    expect(section).toContain('alt="Blutentnahme aus der Fingerbeere"')
    expect(section).toContain('class="p-ai-badge"')
    expect(section).toContain('Mit KI erstellt')
  })

  it('labels AI images inside published markdown', async () => {
    const pages = (await admin.send('/api/admin/pages')).json<Array<{ id: string; slug: string }>>()
    const imprint = pages.find((entry) => entry.slug === 'impressum')
    expect(imprint).toBeDefined()
    await admin.send(`/api/admin/pages/${imprint?.id}`, {
      method: 'PATCH',
      body: {
        markdown: `## Angaben\n\nErika Musterfrau\nMusterweg 1\n12345 Musterstadt\nkontakt@example.com\n\n![Labor](${mediaUrl})`,
      },
    })
    expect((await admin.send('/api/admin/publish', { body: { note: '' } })).status).toBe(200)
    const html = (await page('/impressum')).text
    expect(html).toMatch(/<span class="p-ai"><img[^>]+alt="Labor"/)
    expect(html).toContain('<span class="sr-only">Mit KI erstellt</span>')
  })

  it('drops the badge once the flag is removed', async () => {
    await admin.send(`/api/admin/media/${mediaId}`, {
      method: 'PATCH',
      body: { aiGenerated: false },
    })
    expect((await admin.send('/api/admin/publish', { body: { note: '' } })).status).toBe(200)
    const chapter = await page('/guides/blutwerte/kapillar-vs-venoes')
    expect(chapter.text).toContain(`/media/${mediaId}-`)
    expect(chapter.text).not.toContain('p-ai-badge')
    expect((await page('/impressum')).text).not.toContain('p-ai-badge')
  })
})
