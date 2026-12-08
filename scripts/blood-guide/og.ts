import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import sharp from 'sharp'
import {
  BLOOD_CALCULATOR_TEXT,
  BLOOD_TOOLS,
  UNIT_CONVERTER_TEXT,
} from '../../shared/constants/blood-guide-text.ts'
import type { BloodGuide } from '../../shared/schemas/blood-guide.ts'

export const OG_WIDTH = 1200
export const OG_HEIGHT = 630
const DESIGN = readFileSync(import.meta.filename)
const PAD = 80
const COLORS = {
  bg: '#0d0e10',
  surface: '#15171a',
  line: '#26292e',
  text: '#ecedee',
  muted: '#9ba1a6',
  accent: '#c8f135',
  ref: '#707579',
  thr: '#e3a167',
  risk: '#de7a77',
}

export interface OgCard {
  key: string
  kicker: string
  title: string
  text: string
  badge: string
}

export interface OgFonts {
  medium: Buffer
  bold: Buffer
}

export function woffToTtf(woff: Buffer): Buffer {
  if (woff.readUInt32BE(0) !== 0x774f4646) throw new Error('not a WOFF 1 file')
  const flavor = woff.readUInt32BE(4)
  const count = woff.readUInt16BE(12)
  const tables: Array<{ tag: number; checksum: number; data: Buffer }> = []
  for (let index = 0; index < count; index += 1) {
    const entry = 44 + index * 20
    const offset = woff.readUInt32BE(entry + 4)
    const compressed = woff.readUInt32BE(entry + 8)
    const original = woff.readUInt32BE(entry + 12)
    const raw = woff.subarray(offset, offset + compressed)
    const data = compressed < original ? inflateSync(raw) : Buffer.from(raw)
    if (data.length !== original) throw new Error('WOFF table length mismatch')
    tables.push({ tag: woff.readUInt32BE(entry), checksum: woff.readUInt32BE(entry + 16), data })
  }
  let power = 0
  while (2 ** (power + 1) <= count) power += 1
  const searchRange = 2 ** power * 16
  const header = Buffer.alloc(12 + count * 16)
  header.writeUInt32BE(flavor, 0)
  header.writeUInt16BE(count, 4)
  header.writeUInt16BE(searchRange, 6)
  header.writeUInt16BE(power, 8)
  header.writeUInt16BE(count * 16 - searchRange, 10)
  const parts: Buffer[] = [header]
  let offset = header.length
  tables.forEach((table, index) => {
    const entry = 12 + index * 16
    header.writeUInt32BE(table.tag, entry)
    header.writeUInt32BE(table.checksum, entry + 4)
    header.writeUInt32BE(offset, entry + 8)
    header.writeUInt32BE(table.data.length, entry + 12)
    const padding = (4 - (table.data.length % 4)) % 4
    parts.push(table.data, Buffer.alloc(padding))
    offset += table.data.length + padding
  })
  return Buffer.concat(parts)
}

const GREEK: Record<string, string> = {
  α: 'alpha',
  β: 'beta',
  γ: 'gamma',
  δ: 'delta',
  κ: 'kappa',
  λ: 'lambda',
  Δ: 'Delta',
}

function printable(value: string): string {
  return value.replace(
    /(\d?)([αβγδκλΔ])/g,
    (_, digit: string, letter: string) => `${digit ? `${digit}-` : ''}${GREEK[letter] ?? letter}`,
  )
}

export function fontCodepoints(ttf: Buffer): Set<number> {
  const count = ttf.readUInt16BE(4)
  let cmap = -1
  for (let index = 0; index < count; index += 1) {
    const entry = 12 + index * 16
    if (ttf.toString('latin1', entry, entry + 4) === 'cmap') cmap = ttf.readUInt32BE(entry + 8)
  }
  if (cmap < 0) throw new Error('font has no cmap table')
  const points = new Set<number>()
  const records = ttf.readUInt16BE(cmap + 2)
  for (let index = 0; index < records; index += 1) {
    const record = cmap + 4 + index * 8
    if (ttf.readUInt16BE(record) !== 3 || ttf.readUInt16BE(record + 2) !== 1) continue
    const table = cmap + ttf.readUInt32BE(record + 4)
    if (ttf.readUInt16BE(table) !== 4) continue
    const segments = ttf.readUInt16BE(table + 6) / 2
    const ends = table + 14
    const starts = ends + segments * 2 + 2
    const deltas = starts + segments * 2
    const offsets = deltas + segments * 2
    for (let segment = 0; segment < segments; segment += 1) {
      const end = ttf.readUInt16BE(ends + segment * 2)
      const start = ttf.readUInt16BE(starts + segment * 2)
      const delta = ttf.readUInt16BE(deltas + segment * 2)
      const rangeOffset = ttf.readUInt16BE(offsets + segment * 2)
      for (let code = start; code <= end && code !== 0xffff; code += 1) {
        const raw =
          rangeOffset === 0
            ? code
            : ttf.readUInt16BE(offsets + segment * 2 + rangeOffset + (code - start) * 2)
        const glyph = rangeOffset !== 0 && raw === 0 ? 0 : (raw + delta) & 0xffff
        if (glyph !== 0) points.add(code)
      }
    }
  }
  return points
}

export function missingGlyphs(cards: OgCard[], fonts: OgFonts): string[] {
  const covered = [fontCodepoints(fonts.medium), fontCodepoints(fonts.bold)]
  const problems: string[] = []
  for (const card of cards) {
    const text = [card.kicker.toUpperCase(), card.title, card.text, card.badge, 'Blutwerte-Guide']
    for (const letter of new Set(text.join(''))) {
      const code = letter.codePointAt(0) ?? 0
      if (code > 0x20 && !covered.every((set) => set.has(code))) {
        problems.push(
          `${card.key || 'index'}: U+${code.toString(16).toUpperCase().padStart(4, '0')} ${letter}`,
        )
      }
    }
  }
  return problems
}

export function ogCards(guide: BloodGuide): OgCard[] {
  const site = 'Blutwerte-Guide'
  const category = new Map(guide.categories.map((entry) => [entry.id, entry.title]))
  const cards: OgCard[] = [
    {
      key: '',
      kicker: 'Leitfaden',
      title: site,
      text: 'Laborwerte mechanistisch erklärt: Referenz- und Optimalbereiche getrennt, mit Evidenzgrad, Präanalytik und Quellen.',
      badge: `${guide.markers.length} Marker`,
    },
  ]
  for (const tool of BLOOD_TOOLS) {
    cards.push({
      key: tool.slug,
      kicker: 'Werkzeug',
      title: tool.title,
      text: tool.text,
      badge: '',
    })
  }
  for (const [id, text] of Object.entries(BLOOD_CALCULATOR_TEXT)) {
    cards.push({
      key: `rechner/${id}`,
      kicker: 'Rechner',
      title: text.title,
      text: text.intro,
      badge: '',
    })
  }
  cards.push({
    key: 'rechner/einheiten',
    kicker: 'Rechner',
    title: UNIT_CONVERTER_TEXT.title,
    text: UNIT_CONVERTER_TEXT.intro,
    badge: '',
  })
  for (const marker of guide.markers) {
    cards.push({
      key: marker.slug,
      kicker: category.get(marker.category) ?? 'Marker',
      title: marker.name,
      text: marker.metaDescription,
      badge: `Evidenzgrad ${marker.evidence}`,
    })
  }
  for (const chapter of guide.chapters) {
    cards.push({
      key: chapter.slug,
      kicker: `Kapitel · ${category.get(chapter.category) ?? ''}`.replace(/ · $/, ''),
      title: chapter.title,
      text: chapter.metaDescription,
      badge: chapter.evidence ? `Evidenzgrad ${chapter.evidence}` : '',
    })
  }
  return cards.map((card) => ({
    ...card,
    kicker: printable(card.kicker),
    title: printable(card.title),
    text: printable(card.text),
  }))
}

export function ogFileName(card: OgCard, fonts: OgFonts): string {
  const hash = createHash('sha256')
    .update(DESIGN)
    .update(JSON.stringify(card))
    .update(fonts.medium)
    .update(fonts.bold)
    .digest('hex')
    .slice(0, 12)
  return `${card.key.replace(/\//g, '-') || 'index'}-${hash}.jpg`
}

function escapeMarkup(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

async function textLayer(
  text: string,
  options: { font: string; file: string; color: string; width: number; spacing?: number },
): Promise<{ data: Buffer; height: number; width: number }> {
  const spacing = options.spacing ? ` letter_spacing="${options.spacing * 1024}"` : ''
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${options.color}"${spacing}>${escapeMarkup(text)}</span>`,
      font: options.font,
      fontfile: options.file,
      width: options.width,
      wrap: 'word',
      rgba: true,
      dpi: 72,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true })
  return { data, height: info.height, width: info.width }
}

function background(): Buffer {
  const band = (OG_WIDTH - 2 * PAD) / 4
  const segments = [COLORS.ref, COLORS.accent, COLORS.thr, COLORS.risk]
    .map(
      (color, index) =>
        `<rect x="${PAD + index * band}" y="${OG_HEIGHT - PAD - 6}" width="${band - 6}" height="6" rx="3" fill="${color}"/>`,
    )
    .join('')
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}">` +
      `<rect width="100%" height="100%" fill="${COLORS.bg}"/>` +
      `<rect x="24" y="24" width="${OG_WIDTH - 48}" height="${OG_HEIGHT - 48}" rx="18" fill="${COLORS.surface}" stroke="${COLORS.line}" stroke-width="2"/>` +
      `<rect x="${PAD}" y="${PAD}" width="72" height="8" rx="4" fill="${COLORS.accent}"/>` +
      segments +
      `</svg>`,
  )
}

export async function renderOgCard(
  card: OgCard,
  files: { medium: string; bold: string },
): Promise<Buffer> {
  const width = OG_WIDTH - 2 * PAD
  const kicker = await textLayer(card.kicker.toUpperCase(), {
    font: 'Montserrat Bold 24',
    file: files.bold,
    color: COLORS.accent,
    width,
    spacing: 2,
  })
  let size = 76
  let title = await textLayer(card.title, {
    font: `Montserrat Bold ${size}`,
    file: files.bold,
    color: COLORS.text,
    width,
  })
  while (title.height > size * 2.6 && size > 44) {
    size -= 6
    title = await textLayer(card.title, {
      font: `Montserrat Bold ${size}`,
      file: files.bold,
      color: COLORS.text,
      width,
    })
  }
  const text = await textLayer(card.text, {
    font: 'Montserrat Medium 30',
    file: files.medium,
    color: COLORS.muted,
    width: width - 80,
  })
  const footer = await textLayer('Blutwerte-Guide', {
    font: 'Montserrat Bold 24',
    file: files.bold,
    color: COLORS.muted,
    width,
  })
  const badge = card.badge
    ? await textLayer(card.badge, {
        font: 'Montserrat Bold 24',
        file: files.bold,
        color: COLORS.text,
        width,
      })
    : null
  const titleTop = PAD + 64
  const textTop = titleTop + title.height + 20
  const footerTop = OG_HEIGHT - PAD - 6 - 24 - footer.height
  const textBox = await sharp(text.data)
    .extract({
      left: 0,
      top: 0,
      width: text.width,
      height: Math.min(text.height, footerTop - 24 - textTop),
    })
    .toBuffer()
  const layers = [
    { input: kicker.data, left: PAD, top: PAD + 22 },
    { input: title.data, left: PAD, top: titleTop },
    { input: textBox, left: PAD, top: textTop },
    { input: footer.data, left: PAD, top: footerTop },
    ...(badge ? [{ input: badge.data, left: OG_WIDTH - PAD - badge.width, top: footerTop }] : []),
  ]
  return sharp(background()).composite(layers).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
}

export async function buildOgImages(
  guide: BloodGuide,
  fonts: OgFonts,
  outDir: string,
): Promise<{ manifest: Record<string, string>; rendered: number }> {
  mkdirSync(outDir, { recursive: true })
  const cards = ogCards(guide)
  const missing = missingGlyphs(cards, fonts)
  if (missing.length > 0) {
    throw new Error(`preview images: Montserrat has no glyph for\n${missing.join('\n')}`)
  }
  const manifest: Record<string, string> = {}
  const pending: Array<{ card: OgCard; name: string }> = []
  for (const card of cards) {
    const name = ogFileName(card, fonts)
    manifest[card.key] = name
    if (!existsSync(join(outDir, name))) pending.push({ card, name })
  }
  const keep = new Set(Object.values(manifest))
  for (const name of readdirSync(outDir)) {
    if (!keep.has(name)) rmSync(join(outDir, name))
  }
  if (pending.length === 0) return { manifest, rendered: 0 }
  const fontDir = mkdtempSync(join(tmpdir(), 'wsl-og-'))
  try {
    const files = { medium: join(fontDir, 'medium.ttf'), bold: join(fontDir, 'bold.ttf') }
    writeFileSync(files.medium, fonts.medium)
    writeFileSync(files.bold, fonts.bold)
    const config = join(fontDir, 'fonts.conf')
    mkdirSync(join(fontDir, 'cache'))
    writeFileSync(
      config,
      `<?xml version="1.0"?><fontconfig><dir>${fontDir}</dir><cachedir>${join(fontDir, 'cache')}</cachedir></fontconfig>`,
    )
    process.env.FONTCONFIG_FILE = config
    for (const { card, name } of pending) {
      writeFileSync(join(outDir, name), await renderOgCard(card, files))
    }
  } finally {
    rmSync(fontDir, { recursive: true, force: true })
  }
  return { manifest, rendered: pending.length }
}
