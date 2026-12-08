import { referenceDocsList } from '../services/references'
import { referenceSettings } from '../services/references-render'
import { BLOOD_CALCULATOR_TEXT, BLOOD_TOOLS } from '../../shared/constants/blood-guide-text'
import { loadBloodAssets } from '../services/blood-guide-data'
import { BLOOD_BASE, bloodSettings } from '../services/blood-guide-render'
import { guideEntries } from '../services/guides-render'
import { latestSnapshot } from '../services/publish'
import { useEnv } from '../utils/env'

function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export default defineEventHandler(async (event) => {
  const snapshot = latestSnapshot()
  if (!snapshot || !snapshot.settings.site.indexing) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }
  const origin = useEnv().publicOrigin
  const published = new Date(snapshot.publishedAt).toISOString().slice(0, 10)
  const entries: Array<{ path: string; lastmod: string }> = [{ path: '/', lastmod: published }]
  const assets = await loadBloodAssets()
  const guides = guideEntries(snapshot, assets)
  if (guides.length > 0) entries.push({ path: '/guides', lastmod: published })
  for (const guide of guides) {
    if (guide.href !== BLOOD_BASE) entries.push({ path: guide.href, lastmod: published })
  }
  if (
    assets &&
    bloodSettings(snapshot).enabled &&
    guides.some((guide) => guide.href === BLOOD_BASE)
  ) {
    const { guide } = assets.compiled
    entries.push({ path: BLOOD_BASE, lastmod: published })
    for (const marker of guide.markers) {
      entries.push({ path: `${BLOOD_BASE}/${marker.slug}`, lastmod: marker.lastReviewed })
    }
    for (const chapter of guide.chapters) {
      entries.push({ path: `${BLOOD_BASE}/${chapter.slug}`, lastmod: chapter.lastReviewed })
    }
    for (const tool of BLOOD_TOOLS.filter((entry) => entry.slug !== 'glossar')) {
      entries.push({ path: `${BLOOD_BASE}/${tool.slug}`, lastmod: published })
    }
    for (const id of [...Object.keys(BLOOD_CALCULATOR_TEXT), 'einheiten']) {
      entries.push({ path: `${BLOOD_BASE}/rechner/${id}`, lastmod: published })
    }
  }
  const references = referenceSettings(snapshot)
  if (references.enabled) {
    const docs = referenceDocsList()
    if (docs.length > 0) {
      entries.push({ path: `/${references.path}`, lastmod: published })
      for (const doc of docs) {
        entries.push({
          path: `/${references.path}/${doc.slug}`,
          lastmod: doc.published ?? published,
        })
      }
    }
  }
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (entry) =>
        `<url><loc>${escapeXml(`${origin}${entry.path}`)}</loc><lastmod>${entry.lastmod}</lastmod></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n')
  setResponseHeaders(event, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=3600',
  })
  return body
})
