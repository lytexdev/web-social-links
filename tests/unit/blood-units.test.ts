import { describe, expect, it } from 'vitest'
import { BLOOD_CONVERSIONS, approximateLpa, convertValue } from '../../shared/calc/blood-units.js'

const MASS: Record<string, number> = {
  'g/l': 1,
  'g/dl': 10,
  'mg/dl': 1e-2,
  'mg/l': 1e-3,
  'µg/dl': 1e-5,
  'µg/l': 1e-6,
  'ng/ml': 1e-6,
  'ng/dl': 1e-8,
  'pg/ml': 1e-9,
}
const AMOUNT: Record<string, number> = {
  'mmol/l': 1e-3,
  'µmol/l': 1e-6,
  'nmol/l': 1e-9,
  'pmol/l': 1e-12,
}

type Table = {
  base: string
  molarMass: number | null
  units: Array<{ symbol: string; factorToBase: number | null }>
}

describe('blood unit conversions', () => {
  const tables = Object.entries(BLOOD_CONVERSIONS as Record<string, Table>)

  it.each(tables.filter(([, table]) => table.molarMass !== null))(
    '%s matches its molar mass within 0.5 percent',
    (_key, table) => {
      const amount = AMOUNT[table.base]
      expect(amount).toBeDefined()
      let checked = 0
      for (const unit of table.units) {
        const mass = MASS[unit.symbol]
        if (mass === undefined || unit.factorToBase === null) continue
        const expected = mass / ((table.molarMass ?? 1) * (amount ?? 1))
        expect(Math.abs(unit.factorToBase / expected - 1)).toBeLessThan(0.005)
        checked += 1
      }
      expect(checked).toBeGreaterThan(0)
    },
  )

  it.each(tables)(
    '%s offers its base unit with factor 1 and converts back and forth',
    (key, table) => {
      const base = table.units.find((unit) => unit.symbol === table.base)
      expect(base).toBeDefined()
      for (const unit of table.units) {
        if (unit.factorToBase === null) continue
        const there = convertValue(key, 42, unit.symbol, table.base)
        expect(there).not.toBeNull()
        expect(convertValue(key, there, table.base, unit.symbol)).toBeCloseTo(42, 9)
      }
    },
  )

  it('converts the published start values', () => {
    expect(convertValue('glucose', 100, 'mg/dl', 'mmol/l')).toBeCloseTo(5.55, 2)
    expect(convertValue('cholesterol', 200, 'mg/dl', 'mmol/l')).toBeCloseTo(5.17, 2)
    expect(convertValue('triglycerides', 150, 'mg/dl', 'mmol/l')).toBeCloseTo(1.69, 2)
    expect(convertValue('vitaminD', 30, 'ng/ml', 'nmol/l')).toBeCloseTo(74.9, 1)
    expect(convertValue('testosterone', 500, 'ng/dl', 'nmol/l')).toBeCloseTo(17.34, 2)
    expect(convertValue('testosterone', 5, 'ng/ml', 'ng/dl')).toBeCloseTo(500, 6)
    expect(convertValue('creatinine', 1, 'mg/dl', 'µmol/l')).toBeCloseTo(88.4, 6)
    expect(convertValue('enzyme', 60, 'U/l', 'µkat/l')).toBeCloseTo(1, 9)
    expect(convertValue('insulin', 10, 'µU/ml', 'pmol/l')).toBeCloseTo(60, 9)
    expect(convertValue('urea', 14, 'mg/dl BUN', 'mmol/l')).toBeCloseTo(5, 1)
    expect(convertValue('hemoglobin', 15, 'g/dl', 'mmol/l')).toBeCloseTo(9.31, 2)
    expect(convertValue('growthHormone', 3, 'mU/l', 'µg/l')).toBeCloseTo(1, 9)
    expect(convertValue('uacr', 30, 'mg/g', 'mg/mmol')).toBeCloseTo(3.39, 2)
  })

  it('applies the IFCC master equation to HbA1c', () => {
    expect(convertValue('hba1c', 6.5, '%', 'mmol/mol')).toBeCloseTo(47.5, 1)
    expect(convertValue('hba1c', 5.7, '%', 'mmol/mol')).toBeCloseTo(38.8, 1)
    expect(convertValue('hba1c', 7, '%', 'mmol/mol')).toBeCloseTo(53, 0)
    expect(convertValue('hba1c', 53, 'mmol/mol', '%')).toBeCloseTo(7, 1)
  })

  it('refuses a fixed conversion of Lp(a) and only offers a marked span', () => {
    expect(convertValue('lipoproteinA', 50, 'mg/dl', 'nmol/l')).toBeNull()
    expect(approximateLpa(50, 'mg/dl')).toEqual({ low: 100, high: 125 })
    expect(approximateLpa(125, 'nmol/l')).toEqual({ low: 50, high: 62.5 })
    expect(approximateLpa(50, 'g/l')).toBeNull()
  })

  it('rejects unknown keys, unknown units and values that are not numbers', () => {
    expect(convertValue('nope', 1, 'mg/dl', 'mmol/l')).toBeNull()
    expect(convertValue('glucose', 1, 'mg/dl', 'g/l')).toBeNull()
    expect(convertValue('glucose', Number.NaN, 'mg/dl', 'mmol/l')).toBeNull()
    expect(convertValue('__proto__', 1, 'mg/dl', 'mmol/l')).toBeNull()
  })
})
