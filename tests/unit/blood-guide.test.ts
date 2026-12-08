import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { parse, stringify } from 'yaml'
import { loadBloodGuide, renderVerifyList } from '../../scripts/blood-guide/load.ts'

const CONTENT = join(import.meta.dirname, '..', '..', 'content', 'guides', 'blutwerte')
const TODAY = '2026-12-07'

function marker(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    slug: 'testmarker',
    name: 'Testmarker',
    abbreviations: ['TM'],
    synonyms: ['Prüfwert'],
    englishName: 'Test marker',
    category: 'glukose',
    matrix: 'Plasma',
    conversion: 'glucose',
    ranges: [
      {
        sex: 'all',
        low: 70,
        high: 99,
        unit: 'mg/dl',
        type: 'referenz',
        label: 'Fixture-Bereich',
        evidence: 'A',
        sourceIds: ['hoelzel-2004'],
      },
    ],
    summary: 'Synthetischer Marker, der nur den Loader prüft',
    metaDescription: 'Synthetischer Marker für Tests',
    physiology: 'Keine',
    mechanism: 'Keiner',
    highCauses: [{ text: 'Fixture-Ursache', frequency: 'selten' }],
    lowCauses: [],
    preanalytics: { fasting: 'empfohlen', interferences: ['Hämolyse'] },
    confounders: ['Fixture-Störfaktor'],
    capillary: { fingerprick: 'unklar', tasso: 'unklar', note: 'Keine Daten' },
    clusterWith: [],
    pitfalls: ['Fixture-Fallstrick'],
    evidenceSummary: 'Keine Aussage',
    evidence: 'C',
    sources: ['hoelzel-2004'],
    lastReviewed: '2026-12-01',
    ...overrides,
  }
}

const folders: string[] = []

function guideWith(
  markers: Array<Record<string, unknown>>,
  chapters: Array<Record<string, unknown>> = [],
  partial = true,
) {
  const dir = mkdtempSync(join(tmpdir(), 'blood-guide-'))
  folders.push(dir)
  for (const name of [
    'categories.yaml',
    'sources',
    'patterns.yaml',
    'panels.yaml',
    'checklist.yaml',
  ]) {
    cpSync(join(CONTENT, name), join(dir, name), { recursive: true })
  }
  const index = parse(readFileSync(join(CONTENT, 'index.yaml'), 'utf8')) as unknown[]
  writeFileSync(
    join(dir, 'index.yaml'),
    stringify([
      ...index,
      { slug: 'testmarker', kind: 'marker', category: 'glukose', title: 'Testmarker' },
    ]),
  )
  mkdirSync(join(dir, 'markers'))
  mkdirSync(join(dir, 'chapters'))
  for (const entry of markers) {
    writeFileSync(
      join(dir, 'markers', `${String(entry.fileName ?? entry.slug)}.yaml`),
      stringify({ ...entry, fileName: undefined }),
    )
  }
  for (const entry of chapters) {
    writeFileSync(join(dir, 'chapters', `${String(entry.slug)}.yaml`), stringify(entry))
  }
  return loadBloodGuide(dir, {
    today: TODAY,
    partial,
    glossary: join(CONTENT, '..', 'glossar.yaml'),
  })
}

function messages(result: ReturnType<typeof loadBloodGuide>): string {
  return result.problems.map((problem) => problem.message).join('\n')
}

afterEach(() => {
  for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('blood guide content', () => {
  it('loads the repository content without problems', () => {
    const result = loadBloodGuide(CONTENT, { today: TODAY, partial: true })
    expect(messages(result)).toBe('')
    expect(result.guide.categories).toHaveLength(15)
  })

  it('passes the strict build with a plain summary on every page', () => {
    const result = loadBloodGuide(CONTENT, { today: '2099-01-01', partial: false })
    expect(messages(result)).toBe('')
    for (const page of [...result.guide.markers, ...result.guide.chapters]) {
      expect(page.tldr?.length, page.slug).toBeGreaterThanOrEqual(2)
    }
  })

  it('requires every content file in the index and every index entry as a file', () => {
    const strict = messages(guideWith([marker()], [], false))
    expect(strict).toMatch(/kleines-blutbild has no content file/)
    expect(strict).toMatch(/tldr is missing/)
    const unlisted = messages(guideWith([marker({ slug: 'fremd', fileName: 'fremd' })]))
    expect(unlisted).toMatch(/fremd is not listed/)
    const moved = messages(guideWith([marker({ category: 'lipide' })]))
    expect(moved).toMatch(/differs in kind or category/)
  })

  it('accepts a complete marker and resolves its units from the conversion table', () => {
    const result = guideWith([marker()])
    expect(messages(result)).toBe('')
    const [loaded] = result.guide.markers
    expect(loaded?.conversion).toBe('glucose')
    expect(loaded?.units.map((unit) => unit.symbol)).toEqual(['mg/dl', 'mmol/l'])
  })

  it('rejects a missing field, a list item with a period and a slug that differs from the file', () => {
    const { summary: _summary, ...withoutSummary } = marker()
    expect(messages(guideWith([withoutSummary]))).toMatch(/summary/)
    expect(messages(guideWith([marker({ pitfalls: ['Endet mit Punkt.'] })]))).toMatch(
      /ends with a period/,
    )
    expect(messages(guideWith([marker({ fileName: 'other' })]))).toMatch(/does not match/)
  })

  it('rejects filler phrases in the text', () => {
    expect(messages(guideWith([marker({ summary: 'Sprich mit deinem Arzt darüber' })]))).toMatch(
      /phrase/,
    )
  })

  it('checks units, sources and cluster links of every range', () => {
    const range = (marker().ranges as Array<Record<string, unknown>>)[0]
    const result = guideWith([
      marker({
        ranges: [
          { ...range, unit: 'g/l' },
          { ...range, sourceIds: ['kronenberg-2022'] },
        ],
        clusterWith: ['unbekannt', 'testmarker'],
        sources: ['hoelzel-2004', 'erfunden'],
      }),
    ])
    const text = messages(result)
    expect(text).toMatch(/unit g\/l not offered/)
    expect(text).toMatch(/kronenberg-2022 not listed/)
    expect(text).toMatch(/unknown marker unbekannt/)
    expect(text).toMatch(/the marker itself/)
    expect(text).toMatch(/unknown source erfunden/)
  })

  it('keeps optimal ranges apart from reference ranges and limits their grade', () => {
    const range = (marker().ranges as Array<Record<string, unknown>>)[0]
    const withoutBasis = guideWith([marker({ ranges: [{ ...range, type: 'optimal' }] })])
    expect(messages(withoutBasis)).toMatch(/states its basis/)
    const graded = guideWith([
      marker({
        ranges: [{ ...range, type: 'optimal', basis: 'Physiologische Plausibilität' }],
      }),
    ])
    expect(messages(graded)).toMatch(/without outcome data/)
    const fair = guideWith([
      marker({
        ranges: [
          { ...range, type: 'optimal', basis: 'Physiologische Plausibilität', evidence: 'C' },
        ],
      }),
    ])
    expect(messages(fair)).toBe('')
  })

  it('rejects inverted ranges, cycle phases for men and a review date in the future', () => {
    const range = (marker().ranges as Array<Record<string, unknown>>)[0]
    const text = messages(
      guideWith([
        marker({
          ranges: [
            { ...range, low: 120, high: 80 },
            { ...range, sex: 'm', cyclePhase: 'luteal' },
          ],
        }),
      ]),
    )
    expect(text).toMatch(/low above high/)
    expect(text).toMatch(/cycle phase/)
    expect(messages(guideWith([marker({ lastReviewed: '2027-01-01' })]))).toMatch(/future/)
  })

  it('requires either a conversion or own units', () => {
    expect(messages(guideWith([marker({ conversion: undefined })]))).toMatch(/either conversion/)
    expect(messages(guideWith([marker({ conversion: 'nope' })]))).toMatch(/unknown conversion/)
  })

  it('collects verify notes and lists them by scope', () => {
    const result = guideWith([
      marker({ verify: [{ field: 'ranges.0', note: 'Grenze gegen die Leitlinie prüfen' }] }),
    ])
    const list = renderVerifyList(result.checks)
    expect(list).toContain('## Testmarker')
    expect(list).toContain('- `ranges.0`: Grenze gegen die Leitlinie prüfen')
    expect(list).toContain('## Umrechnung insulin')
  })

  it('checks chapters against the markers they list', () => {
    const result = guideWith(
      [marker()],
      [
        {
          slug: 'kleines-blutbild',
          kind: 'uebersicht',
          title: 'Kleines Blutbild',
          category: 'blutbild',
          summary: 'Übersicht',
          metaDescription: 'Übersicht',
          sections: [{ id: 'inhalt', title: 'Inhalt', body: 'Text' }],
          markers: ['testmarker', 'fehlt'],
          lastReviewed: '2026-12-01',
        },
      ],
    )
    expect(messages(result)).toMatch(/unknown marker fehlt/)
  })
})
