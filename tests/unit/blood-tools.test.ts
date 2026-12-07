import { describe, expect, it } from 'vitest'
import { describeGauge, formatBloodNumber, formatSpan } from '../../shared/calc/blood-format.js'
import { applicableRanges, evaluateGauge } from '../../shared/calc/blood-gauge.js'
import {
  editDistance,
  highlightRanges,
  normalizeSearch,
  prepareEntry,
  searchEntries,
} from '../../shared/calc/blood-search.js'
import { convertWithUnits, preferredUnit } from '../../shared/calc/blood-units.js'

const entries = [
  {
    id: 'hba1c',
    title: 'HbA1c',
    fields: [
      { kind: 'name', text: 'HbA1c' },
      { kind: 'synonym', text: 'Langzeitzucker' },
      { kind: 'english', text: 'Glycated hemoglobin' },
    ],
  },
  {
    id: 'ferritin',
    title: 'Ferritin',
    fields: [
      { kind: 'name', text: 'Ferritin' },
      { kind: 'synonym', text: 'Eisenspeicher' },
    ],
  },
  {
    id: 'got',
    title: 'GOT',
    fields: [
      { kind: 'name', text: 'GOT' },
      { kind: 'abbreviation', text: 'AST' },
      { kind: 'category', text: 'Leberwerte' },
    ],
  },
].map((entry) => prepareEntry(entry))

const ids = (query: string) => searchEntries(entries, query).map((result) => result.entry.id)

describe('guide search', () => {
  it('folds umlauts and sharp s', () => {
    expect(normalizeSearch('Größe Ärger')).toBe('groesse aerger')
    expect(normalizeSearch('  Lp(a)  ')).toBe('lp a')
  })

  it('finds synonyms, abbreviations, English names and categories', () => {
    expect(ids('Langzeitzucker')).toEqual(['hba1c'])
    expect(ids('ast')).toEqual(['got'])
    expect(ids('glycated')).toEqual(['hba1c'])
    expect(ids('leberwerte')).toEqual(['got'])
  })

  it('tolerates typos and prefixes', () => {
    expect(ids('ferittin')).toEqual(['ferritin'])
    expect(ids('eisensp')).toEqual(['ferritin'])
    expect(editDistance('ferritin', 'feritin', 2)).toBe(1)
    expect(editDistance('ferritin', 'ferrtiin', 2)).toBe(1)
    expect(editDistance('abc', 'xyz', 1)).toBe(2)
  })

  it('ranks the exact name first and returns nothing for empty input', () => {
    expect(ids('got')[0]).toBe('got')
    expect(ids('   ')).toEqual([])
  })

  it('marks matches for highlighting, also across umlaut spellings', () => {
    expect(highlightRanges('Eisenspeicher', 'eisen')).toEqual([[0, 5]])
    expect(highlightRanges('Glukose für Ärzte', 'aerzte')).toEqual([[12, 17]])
  })
})

const units = [
  { symbol: 'mg/dl', system: 'konventionell', factorToBase: 1 },
  { symbol: 'mmol/l', system: 'SI', factorToBase: 18.016 },
]

const ranges = [
  {
    sex: 'all',
    low: 70,
    high: 99,
    unit: 'mg/dl',
    type: 'referenz',
    label: 'Nüchtern',
    evidence: 'A',
    sourceIds: ['a'],
  },
  {
    sex: 'm',
    high: 126,
    unit: 'mg/dl',
    type: 'klinische-schwelle',
    label: 'Männer',
    evidence: 'A',
    sourceIds: ['a'],
  },
  {
    sex: 'f',
    ageMin: 50,
    low: 80,
    unit: 'mg/dl',
    type: 'risiko',
    label: 'Frauen ab 50',
    evidence: 'B',
    sourceIds: ['a'],
  },
  {
    sex: 'f',
    cyclePhase: 'luteal',
    low: 1,
    high: 2,
    unit: 'mg/dl',
    type: 'referenz',
    label: 'Luteal',
    evidence: 'C',
    sourceIds: ['a'],
  },
]

describe('range gauge', () => {
  it('selects ranges by sex, age and cycle phase', () => {
    expect(
      applicableRanges(ranges, { sex: 'm', age: 40 }).map(
        (range: { label: string }) => range.label,
      ),
    ).toEqual(['Nüchtern', 'Männer'])
    expect(
      applicableRanges(ranges, { sex: 'f', age: 40 }).map(
        (range: { label: string }) => range.label,
      ),
    ).toEqual(['Nüchtern'])
    expect(
      applicableRanges(ranges, { sex: 'f', age: 55, cyclePhase: 'luteal' }).map(
        (range: { label: string }) => range.label,
      ),
    ).toEqual(['Nüchtern', 'Frauen ab 50', 'Luteal'])
  })

  it('converts ranges into the entered unit and describes the position', () => {
    const result = evaluateGauge({
      units,
      ranges: ranges.slice(0, 1),
      value: 6,
      unit: 'mmol/l',
      person: { sex: null, age: null },
    })
    expect(result.bands[0]?.high).toBeCloseTo(99 / 18.016, 4)
    expect(result.bands[0]?.position).toBe('above')
    expect(result.marker).toBeGreaterThan(result.bands[0]?.to ?? 100)
    expect(describeGauge(result)[0]).toContain('oberhalb des publizierten Referenzbereichs')
  })

  it('draws ranges without a value and stays silent about position', () => {
    const result = evaluateGauge({
      units,
      ranges,
      value: null,
      unit: 'mg/dl',
      person: { sex: 'm' },
    })
    expect(result.hasValue).toBe(false)
    expect(result.marker).toBeNull()
    expect(describeGauge(result)).toEqual([])
    expect(
      result.bands.every((band: { from: number; to: number }) => band.from >= 0 && band.to <= 100),
    ).toBe(true)
  })
})

describe('formatting and units', () => {
  it('formats German numbers with sensible precision', () => {
    expect(formatBloodNumber(5.551)).toBe('5,55')
    expect(formatBloodNumber(123.4)).toBe('123')
    expect(formatBloodNumber(0.0123)).toBe('0,0123')
    expect(formatBloodNumber(Number.NaN)).toBe('')
    expect(formatSpan(70, 99, 'mg/dl')).toBe('70 bis 99 mg/dl')
    expect(formatSpan(null, 5, 'mU/l')).toBe('bis 5 mU/l')
  })

  it('converts with a marker unit list and picks the preferred system', () => {
    expect(convertWithUnits(units, 90, 'mg/dl', 'mmol/l')).toBeCloseTo(4.9956, 3)
    expect(convertWithUnits(units, 90, 'mg/dl', 'pmol/l')).toBeNull()
    expect(preferredUnit(units, 'SI')).toBe('mmol/l')
    expect(preferredUnit(units.slice(0, 1), 'SI')).toBe('mg/dl')
  })
})
