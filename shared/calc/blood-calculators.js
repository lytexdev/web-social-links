import { convertValue } from './blood-units.js'

const ALBUMIN_MOLAR_MASS = 69000
const K_SHBG = 1e9
const K_ALBUMIN = 3.6e4
const UREA_MMOL_TO_BUN_MGDL = 2.801

function field(key, conversion, units, canonical, min, max, fallback) {
  return { key, conversion, units, canonical, min, max, fallback }
}

export const BLOOD_CALCULATORS = {
  homa: {
    sources: ['matthews-1985', 'katz-2000'],
    markers: ['homa-index', 'nuechtern-glukose', 'nuechtern-insulin'],
    fields: [
      field('glucose', 'glucose', ['mg/dl', 'mmol/l'], 'mg/dl', 20, 600, null),
      field('insulin', 'insulin', ['µU/ml', 'pmol/l'], 'µU/ml', 0.5, 500, null),
    ],
    selects: [],
  },
  'free-testosterone': {
    sources: ['vermeulen-1999'],
    markers: ['testosteron', 'shbg', 'albumin'],
    fields: [
      field(
        'testosterone',
        'testosterone',
        ['ng/dl', 'ng/ml', 'nmol/l'],
        'nmol/l',
        0.05,
        200,
        null,
      ),
      field('shbg', null, ['nmol/l'], 'nmol/l', 1, 300, null),
      field('albumin', 'protein', ['g/dl', 'g/l'], 'g/l', 15, 60, 43),
    ],
    selects: [],
  },
  fai: {
    sources: ['vermeulen-1999'],
    verify: [
      'Aussage, dass der FAI beim Mann ungeeignet ist, im Volltext von Vermeulen 1999 belegen',
    ],
    markers: ['testosteron', 'shbg'],
    fields: [
      field(
        'testosterone',
        'testosterone',
        ['ng/dl', 'ng/ml', 'nmol/l'],
        'nmol/l',
        0.05,
        200,
        null,
      ),
      field('shbg', null, ['nmol/l'], 'nmol/l', 1, 300, null),
    ],
    selects: [],
  },
  egfr: {
    sources: ['inker-2021', 'inker-2012', 'kdigo-2024'],
    markers: ['egfr', 'kreatinin', 'cystatin-c'],
    fields: [
      field('creatinine', 'creatinine', ['mg/dl', 'µmol/l'], 'mg/dl', 0.1, 20, null),
      field('cystatin', null, ['mg/l'], 'mg/l', 0.2, 10, null),
      field('age', null, ['Jahre'], 'Jahre', 18, 110, null),
    ],
    selects: [{ key: 'sex', options: ['m', 'f'], fallback: 'm' }],
  },
  ldl: {
    sources: ['friedewald-1972', 'sampson-2020'],
    verify: ['Koeffizienten der Sampson-Gleichung 2 im Volltext von Sampson 2020 gegenprüfen'],
    markers: ['ldl-cholesterin', 'triglyceride', 'hdl-cholesterin', 'non-hdl-cholesterin'],
    fields: [
      field('total', 'cholesterol', ['mg/dl', 'mmol/l'], 'mg/dl', 40, 1000, null),
      field('hdl', 'cholesterol', ['mg/dl', 'mmol/l'], 'mg/dl', 5, 250, null),
      field('triglycerides', 'triglycerides', ['mg/dl', 'mmol/l'], 'mg/dl', 10, 5000, null),
    ],
    selects: [],
  },
  'non-hdl': {
    sources: ['friedewald-1972'],
    markers: ['non-hdl-cholesterin', 'ldl-cholesterin', 'hdl-cholesterin'],
    fields: [
      field('total', 'cholesterol', ['mg/dl', 'mmol/l'], 'mg/dl', 40, 1000, null),
      field('hdl', 'cholesterol', ['mg/dl', 'mmol/l'], 'mg/dl', 5, 250, null),
    ],
    selects: [],
  },
  tsat: {
    sources: [],
    verify: ['Faktor 25,1 µmol Eisenbindung je g Transferrin mit einer Primärquelle belegen'],
    markers: ['transferrinsaettigung', 'eisen', 'transferrin', 'ferritin'],
    fields: [
      field('iron', 'iron', ['µg/dl', 'µmol/l'], 'µmol/l', 1, 150, null),
      field('transferrin', 'transferrin', ['mg/dl', 'g/l'], 'g/l', 0.5, 6, null),
    ],
    selects: [],
  },
  'calcium-corrected': {
    sources: ['payne-1973'],
    verify: [
      'Korrekturfaktor 0,8 je g/dl Albumin im Volltext von Payne 1973 gegenprüfen, Payne nutzte eine eigene Regression',
    ],
    markers: ['kalzium', 'albumin'],
    fields: [
      field('calcium', 'calcium', ['mg/dl', 'mmol/l'], 'mg/dl', 4, 18, null),
      field('albumin', 'protein', ['g/dl', 'g/l'], 'g/dl', 1, 6, null),
    ],
    selects: [],
  },
  'de-ritis': {
    sources: ['kwo-2017'],
    markers: ['got', 'gpt'],
    fields: [
      field('ast', 'enzyme', ['U/l', 'µkat/l'], 'U/l', 1, 20000, null),
      field('alt', 'enzyme', ['U/l', 'µkat/l'], 'U/l', 1, 20000, null),
    ],
    selects: [],
  },
  'r-ratio': {
    sources: ['chalasani-2021'],
    markers: ['gpt', 'alkalische-phosphatase'],
    fields: [
      field('alt', 'enzyme', ['U/l', 'µkat/l'], 'U/l', 1, 20000, null),
      field('altUln', 'enzyme', ['U/l', 'µkat/l'], 'U/l', 10, 200, null),
      field('ap', 'enzyme', ['U/l', 'µkat/l'], 'U/l', 5, 5000, null),
      field('apUln', 'enzyme', ['U/l', 'µkat/l'], 'U/l', 50, 500, null),
    ],
    selects: [],
  },
  nlr: {
    sources: [],
    verify: ['Quelle für die Berechnung als Quotient der Absolutzahlen ergänzen'],
    markers: ['nlr', 'neutrophile', 'lymphozyten'],
    fields: [
      field('neutrophils', 'cellsGiga', ['10^9/l', '/nl', '/µl'], '10^9/l', 0.01, 100, null),
      field('lymphocytes', 'cellsGiga', ['10^9/l', '/nl', '/µl'], '10^9/l', 0.01, 100, null),
    ],
    selects: [],
  },
  'apob-apoa1': {
    sources: [],
    verify: ['INTERHEART-Quelle für den ApoB/ApoA1-Quotienten ergänzen'],
    markers: ['apolipoprotein-b', 'apolipoprotein-a1'],
    fields: [
      field('apob', 'apolipoprotein', ['mg/dl', 'g/l'], 'g/l', 0.1, 5, null),
      field('apoa1', 'apolipoprotein', ['mg/dl', 'g/l'], 'g/l', 0.3, 4, null),
    ],
    selects: [],
  },
  'tg-hdl': {
    sources: [],
    verify: ['Quelle für den TG/HDL-Quotienten als Insulinresistenz-Surrogat ergänzen'],
    markers: ['triglyceride', 'hdl-cholesterin', 'homa-index'],
    fields: [
      field('triglycerides', 'triglycerides', ['mg/dl', 'mmol/l'], 'mg/dl', 10, 5000, null),
      field('hdl', 'cholesterol', ['mg/dl', 'mmol/l'], 'mg/dl', 5, 250, null),
    ],
    selects: [],
  },
  'urea-creatinine': {
    sources: [],
    verify: ['Quelle für den BUN/Kreatinin-Quotienten und seine Interpretation ergänzen'],
    markers: ['harnstoff', 'kreatinin'],
    fields: [
      field('urea', 'urea', ['mg/dl', 'mg/dl BUN', 'mmol/l'], 'mmol/l', 0.5, 100, null),
      field('creatinine', 'creatinine', ['mg/dl', 'µmol/l'], 'mg/dl', 0.1, 20, null),
    ],
    selects: [],
  },
  eag: {
    sources: ['nathan-2008', 'hoelzel-2004'],
    markers: ['hba1c', 'glukose'],
    fields: [field('hba1c', 'hba1c', ['%', 'mmol/mol'], '%', 3, 20, null)],
    selects: [],
  },
  'psa-5ari': {
    sources: ['etzioni-2005'],
    markers: ['psa'],
    fields: [
      field('psa', null, ['ng/ml'], 'ng/ml', 0.01, 1000, null),
      field('years', null, ['Jahre'], 'Jahre', 0.5, 30, null),
    ],
    selects: [],
  },
}

export const BLOOD_CALCULATOR_IDS = Object.keys(BLOOD_CALCULATORS)

export function parseNumber(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  if (typeof raw !== 'string') return null
  const text = raw.trim().replace(/\s/g, '')
  if (!/^-?\d+(?:[.,]\d+)?$/.test(text)) return null
  const value = Number(text.replace(',', '.'))
  return Number.isFinite(value) ? value : null
}

function canonicalValue(spec, raw, unit) {
  const value = parseNumber(raw)
  if (value === null) return null
  const chosen = spec.units.includes(unit) ? unit : spec.canonical
  const converted =
    chosen === spec.canonical || !spec.conversion
      ? value
      : convertValue(spec.conversion, value, chosen, spec.canonical)
  if (converted === null || converted < spec.min || converted > spec.max) return null
  return converted
}

export function readCalculatorInput(id, query) {
  const calculator = BLOOD_CALCULATORS[id]
  const read = (name) => (typeof query[name] === 'string' ? query[name].slice(0, 24) : '')
  const input = Object.create(null)
  const values = Object.create(null)
  for (const spec of calculator.fields) {
    const unit = read(`${spec.key}Unit`)
    input[spec.key] = read(spec.key)
    input[`${spec.key}Unit`] = spec.units.includes(unit) ? unit : spec.units[0]
    values[spec.key] =
      canonicalValue(spec, input[spec.key], input[`${spec.key}Unit`]) ?? spec.fallback
  }
  for (const select of calculator.selects) {
    const chosen = read(select.key)
    input[select.key] = select.options.includes(chosen) ? chosen : select.fallback
    values[select.key] = input[select.key]
  }
  return { input, values }
}

export function homa(glucoseMgDl, insulinMicroUnits) {
  if (!(glucoseMgDl > 0) || !(insulinMicroUnits > 0)) return null
  const glucoseMmol = glucoseMgDl * 0.0555
  return {
    homaIr: (glucoseMgDl * insulinMicroUnits) / 405,
    homaB: glucoseMgDl > 63 ? (360 * insulinMicroUnits) / (glucoseMgDl - 63) : null,
    quicki: 1 / (Math.log10(insulinMicroUnits) + Math.log10(glucoseMgDl)),
    glucoseMmol,
  }
}

export function vermeulen(totalNmol, shbgNmol, albuminGl = 43) {
  if (!(totalNmol > 0) || !(shbgNmol > 0) || !(albuminGl > 0)) return null
  const total = totalNmol * 1e-9
  const shbg = shbgNmol * 1e-9
  const albumin = albuminGl / ALBUMIN_MOLAR_MASS
  const n = 1 + K_ALBUMIN * albumin
  const a = K_SHBG * n
  const b = n + K_SHBG * (shbg - total)
  const free = (-b + Math.sqrt(b * b + 4 * a * total)) / (2 * a)
  const freeNmol = free * 1e9
  const bioNmol = freeNmol * n
  return {
    freeNmol,
    freePmol: freeNmol * 1000,
    freeNgDl: freeNmol / 0.03467,
    freePercent: (freeNmol / totalNmol) * 100,
    bioNmol,
    bioNgDl: bioNmol / 0.03467,
    bioPercent: (bioNmol / totalNmol) * 100,
  }
}

export function freeAndrogenIndex(totalNmol, shbgNmol) {
  if (!(totalNmol > 0) || !(shbgNmol > 0)) return null
  return (totalNmol / shbgNmol) * 100
}

export function egfrCreatinine2021(creatinineMgDl, age, sex) {
  if (!(creatinineMgDl > 0) || !(age >= 18)) return null
  const female = sex === 'f'
  const kappa = female ? 0.7 : 0.9
  const alpha = female ? -0.241 : -0.302
  const ratio = creatinineMgDl / kappa
  return (
    142 *
    Math.min(ratio, 1) ** alpha *
    Math.max(ratio, 1) ** -1.2 *
    0.9938 ** age *
    (female ? 1.012 : 1)
  )
}

export function egfrCystatin2012(cystatinMgL, age, sex) {
  if (!(cystatinMgL > 0) || !(age >= 18)) return null
  const ratio = cystatinMgL / 0.8
  return (
    133 *
    Math.min(ratio, 1) ** -0.499 *
    Math.max(ratio, 1) ** -1.328 *
    0.996 ** age *
    (sex === 'f' ? 0.932 : 1)
  )
}

export function egfrCombined2021(creatinineMgDl, cystatinMgL, age, sex) {
  if (!(creatinineMgDl > 0) || !(cystatinMgL > 0) || !(age >= 18)) return null
  const female = sex === 'f'
  const kappa = female ? 0.7 : 0.9
  const alpha = female ? -0.219 : -0.144
  const creatinine = creatinineMgDl / kappa
  const cystatin = cystatinMgL / 0.8
  return (
    135 *
    Math.min(creatinine, 1) ** alpha *
    Math.max(creatinine, 1) ** -0.544 *
    Math.min(cystatin, 1) ** -0.323 *
    Math.max(cystatin, 1) ** -0.778 *
    0.9961 ** age *
    (female ? 0.963 : 1)
  )
}

export function kdigoStage(egfr) {
  if (!Number.isFinite(egfr)) return null
  if (egfr >= 90) return 'G1'
  if (egfr >= 60) return 'G2'
  if (egfr >= 45) return 'G3a'
  if (egfr >= 30) return 'G3b'
  if (egfr >= 15) return 'G4'
  return 'G5'
}

export function friedewald(totalMgDl, hdlMgDl, tgMgDl) {
  if (!(totalMgDl > 0) || !(hdlMgDl > 0) || !(tgMgDl > 0)) return null
  return { value: totalMgDl - hdlMgDl - tgMgDl / 5, valid: tgMgDl <= 400 }
}

export function sampson(totalMgDl, hdlMgDl, tgMgDl) {
  if (!(totalMgDl > 0) || !(hdlMgDl > 0) || !(tgMgDl > 0)) return null
  const nonHdl = totalMgDl - hdlMgDl
  const value =
    totalMgDl / 0.948 -
    hdlMgDl / 0.971 -
    (tgMgDl / 8.56 + (tgMgDl * nonHdl) / 2140 - (tgMgDl * tgMgDl) / 16100) -
    9.44
  return { value, valid: tgMgDl <= 800 }
}

export function transferrinSaturation(ironUmol, transferrinGl) {
  if (!(ironUmol > 0) || !(transferrinGl > 0)) return null
  return (ironUmol / (transferrinGl * 25.1)) * 100
}

export function correctedCalcium(calciumMgDl, albuminGdl) {
  if (!(calciumMgDl > 0) || !(albuminGdl > 0)) return null
  return calciumMgDl + 0.8 * (4 - albuminGdl)
}

export function deRitis(ast, alt) {
  if (!(ast > 0) || !(alt > 0)) return null
  return ast / alt
}

export function rRatio(alt, altUln, ap, apUln) {
  if (!(alt > 0) || !(altUln > 0) || !(ap > 0) || !(apUln > 0)) return null
  const value = alt / altUln / (ap / apUln)
  const pattern = value >= 5 ? 'hepatocellular' : value <= 2 ? 'cholestatic' : 'mixed'
  return { value, pattern }
}

export function ratio(numerator, denominator) {
  if (!(numerator > 0) || !(denominator > 0)) return null
  return numerator / denominator
}

export function bunCreatinine(ureaMmol, creatinineMgDl) {
  if (!(ureaMmol > 0) || !(creatinineMgDl > 0)) return null
  const bun = ureaMmol * UREA_MMOL_TO_BUN_MGDL
  return { bun, ratio: bun / creatinineMgDl }
}

export function estimatedAverageGlucose(hba1cPercent) {
  if (!(hba1cPercent > 0)) return null
  const mgDl = 28.7 * hba1cPercent - 46.7
  return { mgDl, mmol: mgDl * 0.0555 }
}

export function psaAdjustmentFactor(years) {
  if (!(years > 0)) return null
  if (years <= 2) return 2
  if (years >= 7) return 2.5
  return 2 + ((years - 2) / 5) * 0.5
}

export function adjustedPsa(psa, years) {
  const factor = psaAdjustmentFactor(years)
  if (factor === null || !(psa > 0)) return null
  return { factor, value: psa * factor }
}

function numbers(entries) {
  const result = Object.create(null)
  for (const [key, value] of Object.entries(entries)) {
    if (typeof value === 'number' && Number.isFinite(value)) result[key] = value
  }
  return result
}

export function computeBloodCalculator(id, query) {
  if (!Object.hasOwn(BLOOD_CALCULATORS, id)) return null
  const { input, values: v } = readCalculatorInput(id, query)
  const flags = Object.create(null)
  let values = Object.create(null)
  if (id === 'homa') {
    const result = homa(v.glucose, v.insulin)
    values = numbers({ ...result })
    flags.ready = Boolean(result)
    flags.homaB = Boolean(result && result.homaB !== null)
  } else if (id === 'free-testosterone') {
    const result = vermeulen(v.testosterone, v.shbg, v.albumin)
    values = numbers({ ...result, albumin: v.albumin })
    flags.ready = Boolean(result)
    flags.shbgExtreme = Boolean(result && (v.shbg < 10 || v.shbg > 100))
  } else if (id === 'fai') {
    const result = freeAndrogenIndex(v.testosterone, v.shbg)
    values = numbers({ fai: result })
    flags.ready = result !== null
  } else if (id === 'egfr') {
    const creatinine = egfrCreatinine2021(v.creatinine, v.age, v.sex)
    const cystatin = egfrCystatin2012(v.cystatin, v.age, v.sex)
    const combined = egfrCombined2021(v.creatinine, v.cystatin, v.age, v.sex)
    values = numbers({ creatinine, cystatin, combined })
    for (const [key, value] of Object.entries({ creatinine, cystatin, combined })) {
      flags[key] = value !== null
      const stage = kdigoStage(value)
      for (const level of ['G1', 'G2', 'G3a', 'G3b', 'G4', 'G5']) {
        flags[`${key}${level}`] = stage === level
      }
    }
    flags.ready = creatinine !== null || cystatin !== null
  } else if (id === 'ldl') {
    const first = friedewald(v.total, v.hdl, v.triglycerides)
    const second = sampson(v.total, v.hdl, v.triglycerides)
    values = numbers({
      friedewald: first?.value,
      sampson: second?.value,
      friedewaldMmol: first ? first.value * 0.02586 : null,
      sampsonMmol: second ? second.value * 0.02586 : null,
      nonHdl: first ? v.total - v.hdl : null,
    })
    flags.ready = Boolean(first)
    flags.friedewaldValid = Boolean(first?.valid)
    flags.sampsonValid = Boolean(second?.valid)
  } else if (id === 'non-hdl') {
    const ready = v.total > 0 && v.hdl > 0
    values = numbers({
      nonHdl: ready ? v.total - v.hdl : null,
      nonHdlMmol: ready ? (v.total - v.hdl) * 0.02586 : null,
    })
    flags.ready = ready
  } else if (id === 'tsat') {
    const result = transferrinSaturation(v.iron, v.transferrin)
    values = numbers({ tsat: result, tibc: v.transferrin ? v.transferrin * 25.1 : null })
    flags.ready = result !== null
  } else if (id === 'calcium-corrected') {
    const result = correctedCalcium(v.calcium, v.albumin)
    values = numbers({ corrected: result, correctedMmol: result ? result * 0.2495 : null })
    flags.ready = result !== null
  } else if (id === 'de-ritis') {
    const result = deRitis(v.ast, v.alt)
    values = numbers({ deRitis: result })
    flags.ready = result !== null
    flags.above1 = Boolean(result && result > 1)
  } else if (id === 'r-ratio') {
    const result = rRatio(v.alt, v.altUln, v.ap, v.apUln)
    values = numbers({ rRatio: result?.value })
    flags.ready = Boolean(result)
    for (const pattern of ['hepatocellular', 'mixed', 'cholestatic']) {
      flags[pattern] = result?.pattern === pattern
    }
  } else if (id === 'nlr') {
    const result = ratio(v.neutrophils, v.lymphocytes)
    values = numbers({ nlr: result })
    flags.ready = result !== null
  } else if (id === 'apob-apoa1') {
    const result = ratio(v.apob, v.apoa1)
    values = numbers({ ratio: result })
    flags.ready = result !== null
  } else if (id === 'tg-hdl') {
    const result = ratio(v.triglycerides, v.hdl)
    values = numbers({
      ratio: result,
      ratioMmol: result ? (v.triglycerides * 0.01129) / (v.hdl * 0.02586) : null,
    })
    flags.ready = result !== null
  } else if (id === 'urea-creatinine') {
    const result = bunCreatinine(v.urea, v.creatinine)
    values = numbers({ ...result })
    flags.ready = Boolean(result)
  } else if (id === 'eag') {
    const result = estimatedAverageGlucose(v.hba1c)
    values = numbers({
      ...result,
      ifcc: convertValue('hba1c', v.hba1c ?? Number.NaN, '%', 'mmol/mol'),
    })
    flags.ready = Boolean(result)
  } else if (id === 'psa-5ari') {
    const result = adjustedPsa(v.psa, v.years)
    values = numbers({ ...result })
    flags.ready = Boolean(result)
    flags.interpolated = Boolean(result && v.years > 2 && v.years < 7)
  }
  return { input, values, flags }
}

export const BLOOD_CALCULATOR_DIGITS = {
  homaIr: 2,
  homaB: 0,
  quicki: 3,
  glucoseMmol: 1,
  freeNmol: 3,
  freePmol: 0,
  freeNgDl: 1,
  freePercent: 2,
  bioNmol: 2,
  bioNgDl: 0,
  bioPercent: 1,
  albumin: 0,
  fai: 1,
  creatinine: 0,
  cystatin: 0,
  combined: 0,
  friedewald: 0,
  sampson: 0,
  friedewaldMmol: 2,
  sampsonMmol: 2,
  nonHdl: 0,
  nonHdlMmol: 2,
  tsat: 0,
  tibc: 0,
  corrected: 2,
  correctedMmol: 2,
  deRitis: 2,
  rRatio: 1,
  nlr: 2,
  ratio: 2,
  ratioMmol: 2,
  bun: 1,
  mgDl: 0,
  mmol: 1,
  ifcc: 0,
  factor: 2,
  value: 2,
}
