import { describe, expect, it } from 'vitest'
import {
  BLOOD_CALCULATOR_IDS,
  adjustedPsa,
  bunCreatinine,
  computeBloodCalculator,
  correctedCalcium,
  deRitis,
  egfrCombined2021,
  egfrCreatinine2021,
  egfrCystatin2012,
  estimatedAverageGlucose,
  freeAndrogenIndex,
  friedewald,
  homa,
  kdigoStage,
  parseNumber,
  rRatio,
  ratio,
  sampson,
  transferrinSaturation,
  vermeulen,
} from '../../shared/calc/blood-calculators.js'
import { CALCULATOR_IDS } from '../../shared/schemas/blood-guide'

describe('HOMA and QUICKI', () => {
  it('follows Matthews 1985 and Katz 2000', () => {
    expect(homa(90, 10)?.homaIr).toBeCloseTo(2.222, 3)
    expect(homa(100, 15)?.homaIr).toBeCloseTo(3.704, 3)
    expect(homa(81, 5)?.homaIr).toBeCloseTo(1, 3)
    expect(homa(90, 10)?.homaB).toBeCloseTo(133.3, 1)
    expect(homa(90, 10)?.quicki).toBeCloseTo(0.3385, 4)
  })

  it('leaves HOMA-B empty at or below 63 mg/dl and refuses missing input', () => {
    expect(homa(60, 10)?.homaB).toBeNull()
    expect(homa(0, 10)).toBeNull()
    expect(homa(90, Number.NaN)).toBeNull()
  })
})

describe('free testosterone after Vermeulen', () => {
  const balance = (total: number, shbg: number, albumin: number) => {
    const result = vermeulen(total, shbg, albumin)
    if (!result) throw new Error('no result')
    const free = result.freeNmol * 1e-9
    const albuminBound = 3.6e4 * (albumin / 69000) * free
    const shbgBound = (shbg * 1e-9 * 1e9 * free) / (1 + 1e9 * free)
    return (free + albuminBound + shbgBound) * 1e9
  }

  it('solves the binding equilibrium for low, typical and high SHBG', () => {
    for (const [total, shbg] of [
      [15, 10],
      [15, 40],
      [20, 120],
      [1.5, 80],
    ] as const) {
      expect(balance(total, shbg, 43)).toBeCloseTo(total, 6)
    }
  })

  it('gives a free share near two percent at typical male values', () => {
    const result = vermeulen(15, 40, 43)
    expect(result?.freePercent).toBeGreaterThan(1.5)
    expect(result?.freePercent).toBeLessThan(2.5)
    expect(result?.freePmol).toBeCloseTo((result?.freeNmol ?? 0) * 1000, 9)
    expect(result?.bioNmol).toBeGreaterThan(result?.freeNmol ?? 0)
  })

  it('lowers the free share as SHBG rises', () => {
    const low = vermeulen(15, 20, 43)?.freePercent ?? 0
    const high = vermeulen(15, 80, 43)?.freePercent ?? 0
    expect(low).toBeGreaterThan(high)
    expect(vermeulen(15, 0, 43)).toBeNull()
  })

  it('computes the free androgen index', () => {
    expect(freeAndrogenIndex(15, 40)).toBeCloseTo(37.5, 6)
    expect(freeAndrogenIndex(2, 80)).toBeCloseTo(2.5, 6)
    expect(freeAndrogenIndex(15, 0)).toBeNull()
  })
})

describe('eGFR equations', () => {
  it('applies CKD-EPI 2021 for creatinine', () => {
    expect(egfrCreatinine2021(1, 50, 'm')).toBeCloseTo(91.7, 1)
    expect(egfrCreatinine2021(0.7, 30, 'm')).toBeCloseTo(127.1, 1)
    expect(egfrCreatinine2021(0.8, 60, 'f')).toBeCloseTo(84.3, 1)
    expect(egfrCreatinine2021(3, 70, 'm')).toBeLessThan(25)
  })

  it('applies CKD-EPI 2012 for cystatin C and the combined 2021 equation', () => {
    expect(egfrCystatin2012(0.8, 50, 'm')).toBeCloseTo(133 * 0.996 ** 50, 6)
    expect(egfrCystatin2012(0.8, 50, 'f')).toBeCloseTo(133 * 0.996 ** 50 * 0.932, 6)
    expect(egfrCystatin2012(1.6, 50, 'm')).toBeCloseTo(133 * 2 ** -1.328 * 0.996 ** 50, 6)
    expect(egfrCombined2021(0.9, 0.8, 40, 'm')).toBeCloseTo(135 * 0.9961 ** 40, 6)
    expect(egfrCombined2021(0.7, 0.8, 40, 'f')).toBeCloseTo(135 * 0.9961 ** 40 * 0.963, 6)
  })

  it('refuses minors and missing values', () => {
    expect(egfrCreatinine2021(1, 17, 'm')).toBeNull()
    expect(egfrCystatin2012(0, 40, 'm')).toBeNull()
    expect(egfrCombined2021(1, Number.NaN, 40, 'f')).toBeNull()
  })

  it('maps the value onto the KDIGO G stages at their borders', () => {
    expect(kdigoStage(90)).toBe('G1')
    expect(kdigoStage(89.9)).toBe('G2')
    expect(kdigoStage(60)).toBe('G2')
    expect(kdigoStage(45)).toBe('G3a')
    expect(kdigoStage(44.9)).toBe('G3b')
    expect(kdigoStage(15)).toBe('G4')
    expect(kdigoStage(14.9)).toBe('G5')
    expect(kdigoStage(Number.NaN)).toBeNull()
  })
})

describe('LDL cholesterol', () => {
  it('applies Friedewald and marks it invalid above 400 mg/dl triglycerides', () => {
    expect(friedewald(200, 50, 150)).toEqual({ value: 120, valid: true })
    expect(friedewald(250, 40, 400)?.valid).toBe(true)
    expect(friedewald(250, 40, 450)).toEqual({ value: 120, valid: false })
  })

  it('applies the NIH equation 2 and accepts triglycerides up to 800 mg/dl', () => {
    expect(sampson(200, 50, 150)?.value).toBeCloseTo(123.4, 1)
    expect(sampson(250, 40, 600)?.valid).toBe(true)
    expect(sampson(250, 40, 900)?.valid).toBe(false)
    expect(sampson(200, 0, 150)).toBeNull()
  })
})

describe('other ratios and corrections', () => {
  it('computes transferrin saturation from iron and transferrin', () => {
    expect(transferrinSaturation(18, 2.5)).toBeCloseTo(28.69, 2)
    expect(transferrinSaturation(5, 3.5)).toBeCloseTo(5.69, 2)
    expect(transferrinSaturation(0, 2)).toBeNull()
  })

  it('corrects calcium for albumin', () => {
    expect(correctedCalcium(8, 3)).toBeCloseTo(8.8, 6)
    expect(correctedCalcium(9.5, 4)).toBeCloseTo(9.5, 6)
    expect(correctedCalcium(10, 5)).toBeCloseTo(9.2, 6)
  })

  it('classifies the R ratio and computes De Ritis', () => {
    expect(rRatio(400, 40, 120, 120)).toEqual({ value: 10, pattern: 'hepatocellular' })
    expect(rRatio(80, 40, 480, 120)).toEqual({ value: 0.5, pattern: 'cholestatic' })
    expect(rRatio(120, 40, 120, 120)).toEqual({ value: 3, pattern: 'mixed' })
    expect(rRatio(200, 40, 120, 120)?.pattern).toBe('hepatocellular')
    expect(rRatio(80, 40, 120, 120)?.pattern).toBe('cholestatic')
    expect(deRitis(60, 30)).toBe(2)
    expect(ratio(4.2, 2.1)).toBe(2)
  })

  it('derives BUN from urea and relates it to creatinine', () => {
    const result = bunCreatinine(5, 1)
    expect(result?.bun).toBeCloseTo(14.0, 1)
    expect(result?.ratio).toBeCloseTo(14.0, 1)
  })

  it('matches the ADAG table for estimated average glucose', () => {
    expect(estimatedAverageGlucose(6)?.mgDl).toBeCloseTo(125.5, 1)
    expect(Math.round(estimatedAverageGlucose(7)?.mgDl ?? 0)).toBe(154)
    expect(Math.round(estimatedAverageGlucose(8)?.mgDl ?? 0)).toBe(183)
    expect(estimatedAverageGlucose(7)?.mmol).toBeCloseTo(8.6, 1)
  })

  it('uses the PCPT adjustment factors for PSA under finasteride', () => {
    expect(adjustedPsa(1.5, 1)).toEqual({ factor: 2, value: 3 })
    expect(adjustedPsa(1.5, 2)?.factor).toBe(2)
    expect(adjustedPsa(1.5, 4.5)?.factor).toBeCloseTo(2.25, 6)
    expect(adjustedPsa(1.5, 7)?.factor).toBe(2.5)
    expect(adjustedPsa(1.5, 12)?.value).toBeCloseTo(3.75, 6)
  })
})

describe('calculator input', () => {
  it('lists the same calculators as the content schema', () => {
    expect([...BLOOD_CALCULATOR_IDS].sort()).toEqual(
      CALCULATOR_IDS.filter((id) => id !== 'units').sort(),
    )
  })

  it('parses decimal commas and rejects text', () => {
    expect(parseNumber('5,4')).toBe(5.4)
    expect(parseNumber(' 90 ')).toBe(90)
    expect(parseNumber('1e5')).toBeNull()
    expect(parseNumber('abc')).toBeNull()
  })

  it('converts entered units before computing', () => {
    const conventional = computeBloodCalculator('homa', {
      glucose: '90',
      glucoseUnit: 'mg/dl',
      insulin: '10',
      insulinUnit: 'µU/ml',
    })
    const si = computeBloodCalculator('homa', {
      glucose: '4,995',
      glucoseUnit: 'mmol/l',
      insulin: '60',
      insulinUnit: 'pmol/l',
    })
    expect(si?.values.homaIr).toBeCloseTo(conventional?.values.homaIr ?? 0, 2)
  })

  it('ignores values outside the plausible range and unknown calculators', () => {
    const result = computeBloodCalculator('egfr', { creatinine: '900', age: '50', sex: 'm' })
    expect(result?.flags.ready).toBe(false)
    expect(computeBloodCalculator('nope', {})).toBeNull()
    expect(computeBloodCalculator('__proto__', {})).toBeNull()
  })

  it('reports the KDIGO stage as a flag', () => {
    const result = computeBloodCalculator('egfr', {
      creatinine: '1,0',
      creatinineUnit: 'mg/dl',
      age: '50',
      sex: 'm',
    })
    expect(result?.values.creatinine).toBeCloseTo(91.7, 1)
    expect(result?.flags.creatinineG1).toBe(true)
    expect(result?.flags.cystatin).toBe(false)
  })
})
