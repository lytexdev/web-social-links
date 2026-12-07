const KONV = 'konventionell'

function unit(symbol, system, factorToBase, extra = {}) {
  return { symbol, system, factorToBase, ...extra }
}

function molar(base, molarMass, units, sources = ['pubchem'], verify = []) {
  return { base, molarMass, sources, units, verify }
}

function fixed(base, units, sources, verify = []) {
  return { base, molarMass: null, sources, units, verify }
}

const ENZYME = fixed(
  'µkat/l',
  [unit('U/l', KONV, 1 / 60), unit('µkat/l', 'SI', 1)],
  ['si-brochure'],
)

export const BLOOD_CONVERSIONS = {
  glucose: molar('mmol/l', 180.156, [unit('mg/dl', KONV, 0.0555), unit('mmol/l', 'SI', 1)]),
  insulin: fixed(
    'pmol/l',
    [
      unit('µU/ml', KONV, 6, {
        conversionNote:
          'Mit 6,0 nach der ADA-Arbeitsgruppe zur Insulinstandardisierung. Ältere Tabellen nutzen 6,945, was Werte um rund 15 % verschiebt',
      }),
      unit('pmol/l', 'SI', 1),
    ],
    ['miller-2009', 'knopp-2019'],
    [
      'Knopp 2019 im Volltext lesen und klären, ob 6,0 oder 6,945 der korrekte Faktor ist; das Abstract nennt nur eine Abweichung von rund 15 %',
    ],
  ),
  hba1c: fixed(
    'mmol/mol',
    [
      unit('%', KONV, 10.929, {
        offsetToBase: -2.15,
        conversionNote: 'NGSP-Prozent nach IFCC über die Masterformel, keine reine Multiplikation',
      }),
      unit('mmol/mol', 'SI', 1),
    ],
    ['hoelzel-2004'],
  ),
  cPeptide: molar('nmol/l', 3020.3, [
    unit('ng/ml', KONV, 0.331),
    unit('nmol/l', 'SI', 1),
    unit('pmol/l', 'SI', 0.001),
  ]),
  triglycerides: molar('mmol/l', 885.4, [unit('mg/dl', KONV, 0.01129), unit('mmol/l', 'SI', 1)]),
  cholesterol: molar('mmol/l', 386.65, [unit('mg/dl', KONV, 0.02586), unit('mmol/l', 'SI', 1)]),
  apolipoprotein: fixed('g/l', [unit('mg/dl', KONV, 0.01), unit('g/l', 'SI', 1)], ['si-brochure']),
  lipoproteinA: fixed(
    'nmol/l',
    [
      unit('mg/dl', KONV, null, {
        conversionNote:
          'Massen- und Partikelangabe hängen von der Isoformgröße ab und lassen sich nicht exakt ineinander umrechnen',
      }),
      unit('nmol/l', 'SI', null),
    ],
    ['kronenberg-2022'],
    ['Näherung 2,0 bis 2,5 nmol/l je mg/dl im Volltext von Kronenberg 2022 bestätigen'],
  ),
  vitaminD: molar('nmol/l', 400.64, [unit('ng/ml', KONV, 2.496), unit('nmol/l', 'SI', 1)]),
  vitaminB12: molar('pmol/l', 1355.37, [unit('pg/ml', KONV, 0.7378), unit('pmol/l', 'SI', 1)]),
  folate: molar('nmol/l', 441.4, [
    unit('ng/ml', KONV, 2.266),
    unit('µg/l', KONV, 2.266),
    unit('nmol/l', 'SI', 1),
  ]),
  pyridoxalPhosphate: molar('nmol/l', 247.14, [unit('µg/l', KONV, 4.046), unit('nmol/l', 'SI', 1)]),
  homocysteine: molar('µmol/l', 135.18, [unit('mg/l', KONV, 7.397), unit('µmol/l', 'SI', 1)]),
  bilirubin: molar('µmol/l', 584.66, [unit('mg/dl', KONV, 17.1), unit('µmol/l', 'SI', 1)]),
  protein: fixed('g/l', [unit('g/dl', KONV, 10), unit('g/l', 'SI', 1)], ['si-brochure']),
  enzyme: ENZYME,
  creatinine: molar('µmol/l', 113.12, [unit('mg/dl', KONV, 88.4), unit('µmol/l', 'SI', 1)]),
  uricAcid: molar('µmol/l', 168.11, [unit('mg/dl', KONV, 59.48), unit('µmol/l', 'SI', 1)]),
  urea: molar('mmol/l', 60.06, [
    unit('mg/dl', KONV, 0.1665),
    unit('mg/dl BUN', KONV, 0.357, {
      conversionNote: 'BUN zählt nur den Stickstoff des Harnstoffs, Harnstoff = BUN × 2,14',
    }),
    unit('mmol/l', 'SI', 1),
  ]),
  testosterone: molar('nmol/l', 288.42, [
    unit('ng/dl', KONV, 0.03467),
    unit('ng/ml', KONV, 3.467),
    unit('nmol/l', 'SI', 1),
  ]),
  freeTestosterone: molar('pmol/l', 288.42, [
    unit('pg/ml', KONV, 3.467),
    unit('ng/dl', KONV, 34.67),
    unit('pmol/l', 'SI', 1),
  ]),
  estradiol: molar('pmol/l', 272.38, [unit('pg/ml', KONV, 3.671), unit('pmol/l', 'SI', 1)]),
  estrone: molar('pmol/l', 270.37, [unit('pg/ml', KONV, 3.699), unit('pmol/l', 'SI', 1)]),
  progesterone: molar('nmol/l', 314.46, [unit('ng/ml', KONV, 3.18), unit('nmol/l', 'SI', 1)]),
  cortisol: molar('nmol/l', 362.46, [unit('µg/dl', KONV, 27.59), unit('nmol/l', 'SI', 1)]),
  prolactin: fixed(
    'mU/l',
    [
      unit('ng/ml', KONV, 21.2, {
        conversionNote:
          'Gilt für Assays, die auf den WHO-Standard 84/500 kalibriert sind. Andere Standards ergeben andere Faktoren',
      }),
      unit('mU/l', 'SI', 1),
    ],
    [],
    [
      'Primärquelle für 21,2 mU/l je ng/ml beim Standard 84/500 finden, etwa die NIBSC-Gebrauchsinformation',
    ],
  ),
  amh: fixed(
    'pmol/l',
    [unit('ng/ml', KONV, 7.14), unit('pmol/l', 'SI', 1)],
    [],
    ['Primärquelle für 7,14 pmol/l je ng/ml finden, abgeleitet aus rund 140 kDa des AMH-Dimers'],
  ),
  ft4: molar('pmol/l', 776.87, [unit('ng/dl', KONV, 12.87), unit('pmol/l', 'SI', 1)]),
  ft3: molar('pmol/l', 650.97, [unit('pg/ml', KONV, 1.536), unit('pmol/l', 'SI', 1)]),
  rt3: molar('nmol/l', 650.97, [
    unit('ng/dl', KONV, 0.01536),
    unit('pg/ml', KONV, 0.001536),
    unit('nmol/l', 'SI', 1),
  ]),
  iron: molar('µmol/l', 55.845, [unit('µg/dl', KONV, 0.1791), unit('µmol/l', 'SI', 1)]),
  ferritin: fixed('µg/l', [unit('ng/ml', KONV, 1), unit('µg/l', 'SI', 1)], ['si-brochure']),
  transferrin: fixed('g/l', [unit('mg/dl', KONV, 0.01), unit('g/l', 'SI', 1)], ['si-brochure']),
  calcium: molar('mmol/l', 40.078, [unit('mg/dl', KONV, 0.2495), unit('mmol/l', 'SI', 1)]),
  magnesium: molar('mmol/l', 24.305, [unit('mg/dl', KONV, 0.4114), unit('mmol/l', 'SI', 1)]),
  monovalentIon: fixed(
    'mmol/l',
    [unit('mEq/l', KONV, 1), unit('mmol/l', 'SI', 1)],
    ['si-brochure'],
  ),
  igf1: molar(
    'nmol/l',
    7649,
    [unit('ng/ml', KONV, 0.1307), unit('nmol/l', 'SI', 1)],
    ['clemmons-2011'],
    ['Molare Masse von IGF-1 (7649 g/mol) gegen UniProt P05019 bestätigen'],
  ),
  growthHormone: fixed(
    'µg/l',
    [
      unit('µg/l', 'SI', 1),
      unit('mU/l', KONV, 1 / 3, {
        conversionNote:
          'Gilt nur für den Standard IS 98/574 mit 3 IU je mg. Ältere Assays mit anderen Standards weichen ab',
      }),
    ],
    ['clemmons-2011'],
    ['3 IU je mg für IS 98/574 in der NIBSC-Gebrauchsinformation bestätigen'],
  ),
  ntProBnp: molar(
    'pmol/l',
    8457,
    [unit('pg/ml', KONV, 0.1182), unit('pmol/l', 'SI', 1)],
    [],
    ['Molare Masse von NT-proBNP (8457 g/mol) mit einer Primärquelle belegen'],
  ),
  crp: fixed('mg/l', [unit('mg/dl', KONV, 10), unit('mg/l', 'SI', 1)], ['si-brochure']),
  lactate: molar('mmol/l', 90.08, [unit('mg/dl', KONV, 0.111), unit('mmol/l', 'SI', 1)]),
  uacr: fixed('mg/mmol', [unit('mg/g', KONV, 0.1131), unit('mg/mmol', 'SI', 1)], ['pubchem']),
  hemoglobin: fixed(
    'g/l',
    [
      unit('g/dl', KONV, 10),
      unit('g/l', 'SI', 1),
      unit('mmol/l', 'SI', 16.114, {
        conversionNote: 'Bezogen auf das Hämoglobin-Monomer mit einer Häm-Gruppe',
      }),
    ],
    ['si-brochure'],
  ),
  fraction: fixed('l/l', [unit('%', KONV, 0.01), unit('l/l', 'SI', 1)], ['si-brochure']),
  cellsGiga: fixed(
    '10^9/l',
    [unit('/µl', KONV, 0.001), unit('/nl', KONV, 1), unit('10^9/l', 'SI', 1)],
    ['si-brochure'],
  ),
  cellsTera: fixed(
    '10^12/l',
    [unit('Mio/µl', KONV, 1), unit('/pl', KONV, 1), unit('10^12/l', 'SI', 1)],
    ['si-brochure'],
  ),
}

export const LPA_APPROXIMATION = { from: 'mg/dl', to: 'nmol/l', low: 2, high: 2.5 }

export function conversionFor(key) {
  return Object.hasOwn(BLOOD_CONVERSIONS, key) ? BLOOD_CONVERSIONS[key] : null
}

export function convertValue(key, value, from, to) {
  const table = conversionFor(key)
  if (!table || typeof value !== 'number' || !Number.isFinite(value)) return null
  const source = table.units.find((entry) => entry.symbol === from)
  const target = table.units.find((entry) => entry.symbol === to)
  if (!source || !target) return null
  if (source.factorToBase === null || target.factorToBase === null) return null
  const base = (value + (source.offsetToBase ?? 0)) * source.factorToBase
  return base / target.factorToBase - (target.offsetToBase ?? 0)
}

export function approximateLpa(value, from) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  const { low, high } = LPA_APPROXIMATION
  if (from === LPA_APPROXIMATION.from) return { low: value * low, high: value * high }
  if (from === LPA_APPROXIMATION.to) return { low: value / high, high: value / low }
  return null
}

export function convertWithUnits(units, value, from, to) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  if (from === to) return value
  const source = units.find((entry) => entry.symbol === from)
  const target = units.find((entry) => entry.symbol === to)
  if (!source || !target) return null
  if (source.factorToBase === null || target.factorToBase === null) return null
  const base = (value + (source.offsetToBase ?? 0)) * source.factorToBase
  return base / target.factorToBase - (target.offsetToBase ?? 0)
}

export function preferredUnit(units, system) {
  const match = units.find((entry) => entry.system === system)
  return (match ?? units[0])?.symbol ?? ''
}
