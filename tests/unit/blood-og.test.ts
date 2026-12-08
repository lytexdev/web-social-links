import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { loadBloodGuide } from '../../scripts/blood-guide/load.ts'
import {
  fontCodepoints,
  missingGlyphs,
  ogCards,
  ogFileName,
  OG_HEIGHT,
  OG_WIDTH,
  renderOgCard,
  woffToTtf,
} from '../../scripts/blood-guide/og.ts'

const ROOT = join(import.meta.dirname, '..', '..')
const FONTS = join(ROOT, 'node_modules', '@fontsource', 'montserrat', 'files')
const woff = readFileSync(join(FONTS, 'montserrat-latin-700-normal.woff'))

function tags(font: Buffer): string[] {
  const count = font.readUInt16BE(4)
  return Array.from({ length: count }, (_, index) =>
    font.subarray(12 + index * 16, 16 + index * 16).toString('latin1'),
  )
}

describe('woffToTtf', () => {
  it('restores an sfnt font with every table of the WOFF file', () => {
    const ttf = woffToTtf(woff)
    expect(ttf.readUInt32BE(0)).toBe(woff.readUInt32BE(4))
    expect(ttf.readUInt16BE(4)).toBe(woff.readUInt16BE(12))
    expect(tags(ttf)).toEqual(expect.arrayContaining(['cmap', 'glyf', 'head', 'name']))
    const head = tags(ttf).indexOf('head')
    const offset = ttf.readUInt32BE(12 + head * 16 + 8)
    expect(ttf.readUInt32BE(offset + 12)).toBe(0x5f0f3cf5)
  })

  it('rejects anything that is not WOFF 1', () => {
    expect(() => woffToTtf(Buffer.from('wOF2xxxxxxxxxxxx'))).toThrow()
  })
})

describe('preview cards', () => {
  const { guide } = loadBloodGuide(join(ROOT, 'content', 'guides', 'blutwerte'), {
    today: '2026-12-08',
    partial: false,
  })
  const cards = ogCards(guide)
  const fonts = { medium: woffToTtf(woff), bold: woffToTtf(woff) }

  it('covers the index, every tool, calculator, marker and chapter once', () => {
    const keys = cards.map((card) => card.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toContain('')
    expect(keys).toContain('rechner')
    expect(keys).toContain('rechner/einheiten')
    for (const marker of guide.markers) expect(keys).toContain(marker.slug)
    for (const chapter of guide.chapters) expect(keys).toContain(chapter.slug)
  })

  it('spells out Greek letters that Montserrat cannot draw', () => {
    const card = cards.find((entry) => entry.key === 'rechner/psa-5ari')
    expect(card?.title).toContain('5-alpha-Reduktase')
    expect(missingGlyphs(cards, fonts)).toEqual([])
  })

  it('names files after the page and a hash of what is drawn', () => {
    const ferritin = cards.find((card) => card.key === 'ferritin')
    if (!ferritin) throw new Error('ferritin card missing')
    const name = ogFileName(ferritin, fonts)
    expect(name).toMatch(/^ferritin-[0-9a-f]{12}\.jpg$/)
    expect(ogFileName(ferritin, fonts)).toBe(name)
    expect(ogFileName({ ...ferritin, title: 'Ferritin neu' }, fonts)).not.toBe(name)
    const calculator = cards.find((card) => card.key === 'rechner/homa')
    if (!calculator) throw new Error('homa card missing')
    expect(ogFileName(calculator, fonts)).toMatch(/^rechner-homa-/)
  })

  it('keeps the rendered size used in the og:image meta tags', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'og-test-'))
    try {
      const file = join(dir, 'font.ttf')
      writeFileSync(file, fonts.bold)
      const card = cards.find((entry) => entry.key === 'ferritin')
      if (!card) throw new Error('ferritin card missing')
      const meta = await sharp(await renderOgCard(card, { medium: file, bold: file })).metadata()
      expect(meta.format).toBe('jpeg')
      expect([meta.width, meta.height]).toEqual([OG_WIDTH, OG_HEIGHT])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('glyph coverage', () => {
  const bold = woffToTtf(woff)
  const fonts = { medium: bold, bold }
  const card = { key: 'probe', kicker: 'Test', title: 'Ä ß µ € ×', text: 'Größe', badge: '' }

  it('reads the characters the font really draws', () => {
    const points = fontCodepoints(bold)
    for (const letter of 'AzÄÖÜäöüßµ€×') expect(points.has(letter.codePointAt(0) ?? 0)).toBe(true)
    expect(points.has('α'.codePointAt(0) ?? 0)).toBe(false)
  })

  it('reports a card character without a glyph so the build can stop', () => {
    expect(missingGlyphs([card], fonts)).toEqual([])
    expect(missingGlyphs([{ ...card, title: '5α-Reduktase' }], fonts)).toEqual(['probe: U+03B1 α'])
  })
})
