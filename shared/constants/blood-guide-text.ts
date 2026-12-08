export const BLOOD_PATH = 'blutwerte'

export const BLOOD_IMAGE_LABELS = {
  venoes: 'Venöse Entnahme',
  fingerprick: 'Fingerprick',
  tasso: 'Oberarmgerät wie Tasso',
  trockenblut: 'Trockenblut (DBS)',
} as const

export const EVIDENCE_LEGEND = {
  A: 'Konsistente RCT- oder Kohorten-Evidenz, Leitlinienkonsens',
  B: 'Solide Einzelstudien oder Kohorten, Leitlinienempfehlung mit Einschränkung',
  C: 'Mechanistisch plausibel, inkonsistente oder limitierte Humandaten',
  D: 'Marketinggetrieben, Evidenz fehlt oder widerspricht',
} as const

export const RANGE_TYPE_LABELS = {
  referenz: 'Referenzbereich',
  optimal: 'Optimalbereich',
  'klinische-schwelle': 'Klinische Schwelle',
  risiko: 'Risikoklasse',
} as const

export const SEX_LABELS = { m: 'Männer', f: 'Frauen', all: 'Alle' } as const

export const CYCLE_PHASE_LABELS = {
  follikulaer: 'Follikelphase',
  ovulatorisch: 'Ovulation',
  luteal: 'Lutealphase',
  postmenopausal: 'Postmenopause',
  schwangerschaft: 'Schwangerschaft',
} as const

export const FASTING_LABELS = {
  zwingend: 'Nüchtern zwingend',
  empfohlen: 'Nüchtern empfohlen',
  irrelevant: 'Nüchternstatus egal',
} as const

export const CAPILLARY_LABELS = {
  gut: 'Gut geeignet',
  eingeschränkt: 'Eingeschränkt',
  ungeeignet: 'Ungeeignet',
  unklar: 'Datenlage unklar',
} as const

export const FREQUENCY_LABELS = {
  häufig: 'Häufig',
  gelegentlich: 'Gelegentlich',
  selten: 'Selten',
} as const

export const TAG_LABELS = {
  kraftsport: 'Kraftsport',
  'trt-ped': 'TRT- und PED-Monitoring',
  'frauen-hormone': 'Hormonstatus Frauen',
  longevity: 'Longevity',
} as const

export const POSITION_LABELS = {
  below: 'unterhalb',
  inside: 'innerhalb',
  above: 'oberhalb',
} as const

export const SECTION_LABELS = {
  summary: 'Kurzfassung',
  gauge: 'Werte-Einordner',
  ranges: 'Bereiche',
  physiology: 'Physiologie und Mechanismus',
  causes: 'Ursachen für hohe und niedrige Werte',
  preanalytics: 'Präanalytik',
  confounders: 'Störfaktoren',
  pedTrt: 'PED- und TRT-Kontext',
  capillary: 'Kapillar-Eignung',
  pitfalls: 'Fallstricke',
  cluster: 'Cluster',
  calculators: 'Rechner',
  figures: 'Grafiken',
  faq: 'Häufige Fragen',
  evidence: 'Evidenz',
  sources: 'Quellen',
} as const

export const BLOOD_TOOLS = [
  {
    slug: 'rechner',
    title: 'Rechner',
    text: 'HOMA, freies Testosteron, eGFR, LDL und weitere Formeln',
  },
  { slug: 'muster', title: 'Muster-Explorer', text: 'Typische Konstellationen mehrerer Marker' },
  { slug: 'vergleich', title: 'Vergleich', text: 'Zwei oder drei Marker nebeneinander' },
  { slug: 'panel', title: 'Panel-Builder', text: 'Markerliste mit Präanalytik für ein Ziel' },
  { slug: 'checkliste', title: 'Checkliste', text: 'Vorbereitung auf den Labortermin' },
  { slug: 'netzwerk', title: 'Cluster-Netzwerk', text: 'Welche Marker gemeinsam gelesen werden' },
  { slug: 'glossar', title: 'Glossar', text: 'Fachbegriffe kurz erklärt' },
  { slug: 'grafiken', title: 'Grafiken', text: 'Regelkreise, Kinetik und Probenmatrix im Bild' },
  { slug: 'hinweise', title: 'Hinweise', text: 'Was dieser Guide ist und was nicht' },
] as const

export interface CalculatorFieldText {
  label: string
  hint?: string
}

export interface CalculatorText {
  title: string
  intro: string
  formula: string[]
  fields: Record<string, CalculatorFieldText>
  outputs: Array<{ key: string; label: string; unit?: string; when?: string }>
  notes: Array<{ text: string; when?: string }>
}

export const SELECT_LABELS: Record<string, { label: string; options: Record<string, string> }> = {
  sex: { label: 'Geschlecht', options: { m: 'Männlich', f: 'Weiblich' } },
}

export const BLOOD_CALCULATOR_TEXT: Record<string, CalculatorText> = {
  homa: {
    title: 'HOMA-IR, HOMA-B und QUICKI',
    intro:
      'Schätzt Insulinresistenz und Betazellfunktion aus einer Nüchtern-Glukose und einem Nüchtern-Insulin aus derselben Blutentnahme.',
    formula: [
      'HOMA-IR = Glukose (mg/dl) × Insulin (µU/ml) / 405',
      'HOMA-B = 360 × Insulin (µU/ml) / (Glukose (mg/dl) - 63) in %',
      'QUICKI = 1 / (log10 Insulin + log10 Glukose (mg/dl))',
    ],
    fields: {
      glucose: { label: 'Nüchtern-Glukose' },
      insulin: { label: 'Nüchtern-Insulin' },
    },
    outputs: [
      { key: 'homaIr', label: 'HOMA-IR' },
      { key: 'homaB', label: 'HOMA-B', unit: '%', when: 'homaB' },
      { key: 'quicki', label: 'QUICKI' },
    ],
    notes: [
      {
        text: 'Publizierte HOMA-IR-Grenzen hängen von Population und Insulin-Assay ab. Die Einordnung steht auf der Seite HOMA-Index. Der HOMA2-Rechner der Universität Oxford modelliert nichtlinear und ist präziser.',
      },
      { text: 'HOMA-B ist unterhalb von 63 mg/dl Glukose nicht definiert.', when: '!homaB' },
    ],
  },
  'free-testosterone': {
    title: 'Freies und bioverfügbares Testosteron',
    intro:
      'Berechnet freies Testosteron nach dem Massenwirkungsgesetz aus Gesamt-Testosteron, SHBG und Albumin (Vermeulen 1999).',
    formula: [
      'K(SHBG) = 1 × 10⁹ l/mol, K(Albumin) = 3,6 × 10⁴ l/mol, Albumin 69 000 g/mol',
      'N = 1 + K(Albumin) × [Albumin]',
      'FT = (-b + √(b² + 4 × a × TT)) / (2 × a) mit a = K(SHBG) × N und b = N + K(SHBG) × (SHBG - TT)',
      'Bioverfügbar = FT × N',
    ],
    fields: {
      testosterone: { label: 'Gesamt-Testosteron' },
      shbg: { label: 'SHBG' },
      albumin: { label: 'Albumin', hint: 'Ohne eigenen Wert rechnet der Rechner mit 4,3 g/dl.' },
    },
    outputs: [
      { key: 'freePmol', label: 'Freies Testosteron', unit: 'pmol/l' },
      { key: 'freeNgDl', label: 'Freies Testosteron', unit: 'ng/dl' },
      { key: 'freePercent', label: 'Anteil frei', unit: '%' },
      { key: 'bioNmol', label: 'Bioverfügbares Testosteron', unit: 'nmol/l' },
      { key: 'bioNgDl', label: 'Bioverfügbares Testosteron', unit: 'ng/dl' },
    ],
    notes: [
      {
        text: 'Bei sehr niedrigem oder sehr hohem SHBG weicht die Rechnung stärker von der Gleichgewichtsdialyse ab, außerdem hängt sie an der Genauigkeit des Testosteron-Assays.',
        when: 'shbgExtreme',
      },
      {
        text: 'Die Rechnung setzt feste Bindungskonstanten voraus. Gleichgewichtsdialyse bleibt die Referenzmethode.',
      },
    ],
  },
  fai: {
    title: 'Free Androgen Index',
    intro: 'Quotient aus Gesamt-Testosteron und SHBG, verbreitet in der Diagnostik bei Frauen.',
    formula: ['FAI = Gesamt-Testosteron (nmol/l) / SHBG (nmol/l) × 100'],
    fields: { testosterone: { label: 'Gesamt-Testosteron' }, shbg: { label: 'SHBG' } },
    outputs: [{ key: 'fai', label: 'FAI' }],
    notes: [
      {
        text: 'Beim Mann bildet der FAI das freie Testosteron schlecht ab, weil SHBG dort weitgehend gesättigt ist. Für Männer eignet sich die Rechnung nach Vermeulen.',
      },
    ],
  },
  egfr: {
    title: 'eGFR nach CKD-EPI',
    intro:
      'Schätzt die glomeruläre Filtrationsrate aus Kreatinin, Cystatin C oder beiden, ohne Ethnie-Koeffizient.',
    formula: [
      'Kreatinin 2021: 142 × min(Krea/κ, 1)^α × max(Krea/κ, 1)^-1,200 × 0,9938^Alter × 1,012 bei Frauen',
      'Cystatin C 2012: 133 × min(Cys/0,8, 1)^-0,499 × max(Cys/0,8, 1)^-1,328 × 0,996^Alter × 0,932 bei Frauen',
      'Kombiniert 2021: 135 × min(Krea/κ, 1)^α × max(Krea/κ, 1)^-0,544 × min(Cys/0,8, 1)^-0,323 × max(Cys/0,8, 1)^-0,778 × 0,9961^Alter × 0,963 bei Frauen',
      'κ = 0,7 (Frauen) bzw. 0,9 (Männer); α = -0,241 bzw. -0,302 (Kreatinin) und -0,219 bzw. -0,144 (kombiniert)',
    ],
    fields: {
      creatinine: { label: 'Kreatinin', hint: 'Optional, wenn Cystatin C vorliegt' },
      cystatin: { label: 'Cystatin C', hint: 'Optional' },
      age: { label: 'Alter' },
    },
    outputs: [
      { key: 'creatinine', label: 'eGFR Kreatinin', unit: 'ml/min/1,73 m²', when: 'creatinine' },
      { key: 'cystatin', label: 'eGFR Cystatin C', unit: 'ml/min/1,73 m²', when: 'cystatin' },
      { key: 'combined', label: 'eGFR kombiniert', unit: 'ml/min/1,73 m²', when: 'combined' },
    ],
    notes: [
      {
        text: 'Die Gleichungen gelten für einen stabilen Zustand. Bei akutem Nierenversagen, sehr großer oder sehr kleiner Muskelmasse und Kreatin-Supplementierung ist die Kreatinin-Gleichung nicht valide.',
      },
    ],
  },
  ldl: {
    title: 'LDL-Cholesterin berechnet',
    intro:
      'Vergleicht die Friedewald-Formel mit der NIH-Gleichung 2 nach Sampson, die auch bei höheren Triglyceriden rechnet.',
    formula: [
      'Friedewald: LDL = Gesamt - HDL - TG / 5 (mg/dl), nur bis TG 400 mg/dl',
      'Sampson: LDL = Gesamt / 0,948 - HDL / 0,971 - (TG / 8,56 + TG × Non-HDL / 2140 - TG² / 16 100) - 9,44',
    ],
    fields: {
      total: { label: 'Gesamtcholesterin' },
      hdl: { label: 'HDL-Cholesterin' },
      triglycerides: { label: 'Triglyceride' },
    },
    outputs: [
      { key: 'friedewald', label: 'LDL nach Friedewald', unit: 'mg/dl', when: 'friedewaldValid' },
      {
        key: 'friedewaldMmol',
        label: 'LDL nach Friedewald',
        unit: 'mmol/l',
        when: 'friedewaldValid',
      },
      { key: 'sampson', label: 'LDL nach Sampson', unit: 'mg/dl', when: 'sampsonValid' },
      { key: 'sampsonMmol', label: 'LDL nach Sampson', unit: 'mmol/l', when: 'sampsonValid' },
      { key: 'nonHdl', label: 'Non-HDL-Cholesterin', unit: 'mg/dl' },
    ],
    notes: [
      {
        text: 'Triglyceride über 400 mg/dl: Die Friedewald-Formel ist hier nicht gültig.',
        when: '!friedewaldValid',
      },
      {
        text: 'Triglyceride über 800 mg/dl: Auch die Sampson-Gleichung ist nicht validiert.',
        when: '!sampsonValid',
      },
      {
        text: 'LDL-C misst Cholesterinmasse, nicht die Zahl atherogener Partikel. Bei Diskordanz sagt ApoB mehr.',
      },
    ],
  },
  'non-hdl': {
    title: 'Non-HDL-Cholesterin',
    intro: 'Cholesterin in allen ApoB-haltigen Lipoproteinen, auch nicht nüchtern aussagekräftig.',
    formula: ['Non-HDL = Gesamtcholesterin - HDL-Cholesterin'],
    fields: { total: { label: 'Gesamtcholesterin' }, hdl: { label: 'HDL-Cholesterin' } },
    outputs: [
      { key: 'nonHdl', label: 'Non-HDL-Cholesterin', unit: 'mg/dl' },
      { key: 'nonHdlMmol', label: 'Non-HDL-Cholesterin', unit: 'mmol/l' },
    ],
    notes: [],
  },
  tsat: {
    title: 'Transferrinsättigung',
    intro: 'Anteil der Eisenbindungsstellen des Transferrins, die mit Eisen besetzt sind.',
    formula: ['TSAT = Eisen (µmol/l) / (Transferrin (g/l) × 25,1) × 100'],
    fields: { iron: { label: 'Eisen' }, transferrin: { label: 'Transferrin' } },
    outputs: [
      { key: 'tsat', label: 'Transferrinsättigung', unit: '%' },
      { key: 'tibc', label: 'Totale Eisenbindungskapazität', unit: 'µmol/l' },
    ],
    notes: [
      {
        text: 'Serum-Eisen schwankt mit Tageszeit und Mahlzeit stark. Die Einordnung steht auf der Seite Transferrinsättigung.',
      },
    ],
  },
  'calcium-corrected': {
    title: 'Albuminkorrigiertes Kalzium',
    intro: 'Rechnet das Gesamtkalzium auf eine Albuminkonzentration von 4 g/dl um.',
    formula: ['Ca korrigiert = Ca (mg/dl) + 0,8 × (4,0 - Albumin (g/dl))'],
    fields: { calcium: { label: 'Kalzium gesamt' }, albumin: { label: 'Albumin' } },
    outputs: [
      { key: 'corrected', label: 'Korrigiertes Kalzium', unit: 'mg/dl' },
      { key: 'correctedMmol', label: 'Korrigiertes Kalzium', unit: 'mmol/l' },
    ],
    notes: [
      {
        text: 'Die Korrektur ist eine Näherung. Bei Störungen des Säure-Basen-Haushalts oder stark verändertem Albumin ist ionisiertes Kalzium aussagekräftiger.',
      },
    ],
  },
  'de-ritis': {
    title: 'De-Ritis-Quotient',
    intro: 'Verhältnis von GOT (AST) zu GPT (ALT).',
    formula: ['De-Ritis = GOT / GPT'],
    fields: { ast: { label: 'GOT (AST)' }, alt: { label: 'GPT (ALT)' } },
    outputs: [{ key: 'deRitis', label: 'De-Ritis-Quotient' }],
    notes: [
      {
        text: 'GOT stammt auch aus Muskel und Erythrozyten. Nach Krafttraining oder bei Hämolyse verschiebt sich der Quotient ohne Leberbezug.',
      },
    ],
  },
  'r-ratio': {
    title: 'R-Ratio',
    intro:
      'Ordnet erhöhte Leberwerte einem hepatozellulären, gemischten oder cholestatischen Muster zu.',
    formula: [
      'R = (GPT / Obergrenze GPT) / (AP / Obergrenze AP)',
      'R ≥ 5 hepatozellulär, R ≤ 2 cholestatisch, dazwischen gemischt',
    ],
    fields: {
      alt: { label: 'GPT (ALT)' },
      altUln: { label: 'Obergrenze GPT laut Befund' },
      ap: { label: 'Alkalische Phosphatase' },
      apUln: { label: 'Obergrenze AP laut Befund' },
    },
    outputs: [{ key: 'rRatio', label: 'R-Ratio' }],
    notes: [
      { text: 'Muster: hepatozellulär (R ≥ 5).', when: 'hepatocellular' },
      { text: 'Muster: gemischt (R zwischen 2 und 5).', when: 'mixed' },
      { text: 'Muster: cholestatisch (R ≤ 2).', when: 'cholestatic' },
      {
        text: 'Das Muster stammt aus der Leitlinie zu arzneimittelinduzierten Leberschäden und setzt erhöhte Werte voraus. GPT steigt auch nach intensivem Training.',
      },
    ],
  },
  nlr: {
    title: 'Neutrophilen-Lymphozyten-Ratio',
    intro: 'Quotient der absoluten Neutrophilen- und Lymphozytenzahl aus dem großen Blutbild.',
    formula: ['NLR = Neutrophile absolut / Lymphozyten absolut'],
    fields: {
      neutrophils: { label: 'Neutrophile absolut' },
      lymphocytes: { label: 'Lymphozyten absolut' },
    },
    outputs: [{ key: 'nlr', label: 'NLR' }],
    notes: [
      {
        text: 'Glukokortikoide, akuter Stress und intensives Training verschieben die NLR kurzfristig. Die Einordnung steht auf der Seite NLR.',
      },
    ],
  },
  'apob-apoa1': {
    title: 'ApoB/ApoA1-Quotient',
    intro: 'Verhältnis atherogener zu HDL-assoziierten Apolipoproteinen.',
    formula: ['Quotient = ApoB (g/l) / ApoA1 (g/l)'],
    fields: { apob: { label: 'Apolipoprotein B' }, apoa1: { label: 'Apolipoprotein A1' } },
    outputs: [{ key: 'ratio', label: 'ApoB/ApoA1' }],
    notes: [],
  },
  'tg-hdl': {
    title: 'Triglycerid-HDL-Quotient',
    intro: 'Grobes Surrogat für Insulinresistenz und kleine, dichte LDL-Partikel.',
    formula: ['Quotient = Triglyceride / HDL-Cholesterin, je in mg/dl oder je in mmol/l'],
    fields: { triglycerides: { label: 'Triglyceride' }, hdl: { label: 'HDL-Cholesterin' } },
    outputs: [
      { key: 'ratio', label: 'TG/HDL in mg/dl' },
      { key: 'ratioMmol', label: 'TG/HDL in mmol/l' },
    ],
    notes: [
      {
        text: 'Der Quotient in mg/dl ist etwa 2,3-mal so groß wie in mmol/l. Publizierte Grenzen gelten nur für die Einheit, in der sie berechnet wurden.',
      },
    ],
  },
  'urea-creatinine': {
    title: 'Harnstoff-Kreatinin-Quotient',
    intro: 'Verhältnis von Harnstoff-Stickstoff (BUN) zu Kreatinin, beide in mg/dl.',
    formula: [
      'BUN (mg/dl) = Harnstoff (mmol/l) × 2,801',
      'Quotient = BUN (mg/dl) / Kreatinin (mg/dl)',
    ],
    fields: { urea: { label: 'Harnstoff' }, creatinine: { label: 'Kreatinin' } },
    outputs: [
      { key: 'bun', label: 'Harnstoff-Stickstoff (BUN)', unit: 'mg/dl' },
      { key: 'ratio', label: 'BUN/Kreatinin' },
    ],
    notes: [
      {
        text: 'Proteinzufuhr, Katabolie, Dehydratation und gastrointestinale Blutungen heben Harnstoff unabhängig von der Filtration.',
      },
    ],
  },
  eag: {
    title: 'HbA1c und geschätzte Durchschnittsglukose',
    intro: 'Übersetzt HbA1c in eine geschätzte mittlere Glukose der letzten Wochen (ADAG-Studie).',
    formula: [
      'eAG (mg/dl) = 28,7 × HbA1c (%) - 46,7',
      'HbA1c (mmol/mol) = (HbA1c (%) - 2,15) × 10,929',
    ],
    fields: { hba1c: { label: 'HbA1c' } },
    outputs: [
      { key: 'mgDl', label: 'Geschätzte Durchschnittsglukose', unit: 'mg/dl' },
      { key: 'mmol', label: 'Geschätzte Durchschnittsglukose', unit: 'mmol/l' },
      { key: 'ifcc', label: 'HbA1c nach IFCC', unit: 'mmol/mol' },
    ],
    notes: [
      {
        text: 'Die Beziehung gilt im Mittel. Eine veränderte Erythrozyten-Lebensdauer verschiebt HbA1c ohne Änderung der Glukose.',
      },
    ],
  },
  'psa-5ari': {
    title: 'PSA unter 5α-Reduktase-Hemmern',
    intro:
      'Finasterid und Dutasterid senken PSA etwa auf die Hälfte. Für die Einordnung wird der gemessene Wert mit einem Faktor multipliziert.',
    formula: [
      'Faktor 2 bis 24 Monate Einnahme, 2,5 ab 7 Jahren (Prostate Cancer Prevention Trial, Finasterid)',
      'Dazwischen linear interpoliert',
    ],
    fields: { psa: { label: 'Gemessenes PSA' }, years: { label: 'Einnahmedauer' } },
    outputs: [
      { key: 'factor', label: 'Faktor' },
      { key: 'value', label: 'Korrigiertes PSA', unit: 'ng/ml' },
    ],
    notes: [
      {
        text: 'Zwischen 2 und 7 Jahren ist der Faktor interpoliert, die Studie nennt nur die beiden Eckwerte.',
        when: 'interpolated',
      },
      {
        text: 'Die Faktoren stammen aus einer Finasterid-Studie. Für Dutasterid und nach dem Absetzen gelten sie nur näherungsweise.',
      },
    ],
  },
}

export const UNIT_CONVERTER_TEXT = {
  title: 'Einheitenumrechner',
  intro:
    'Rechnet Laborwerte zwischen konventionellen Einheiten und SI-Einheiten um. Grundlage sind die molaren Massen der Analyten oder die jeweils genannten Standards.',
}

export const ANALYTE_LABELS: Record<string, string> = {
  glucose: 'Glukose',
  insulin: 'Insulin',
  hba1c: 'HbA1c',
  cPeptide: 'C-Peptid',
  triglycerides: 'Triglyceride',
  cholesterol: 'Cholesterin (gesamt, LDL, HDL, Non-HDL)',
  apolipoprotein: 'Apolipoproteine (ApoB, ApoA1)',
  lipoproteinA: 'Lipoprotein(a)',
  vitaminD: '25-OH-Vitamin D',
  vitaminB12: 'Vitamin B12',
  folate: 'Folat',
  pyridoxalPhosphate: 'Vitamin B6 (PLP)',
  homocysteine: 'Homocystein',
  bilirubin: 'Bilirubin',
  protein: 'Albumin und Gesamteiweiß',
  enzyme: 'Enzyme (GOT, GPT, GGT, GLDH, LDH, AP, CK, Amylase, Lipase)',
  creatinine: 'Kreatinin',
  uricAcid: 'Harnsäure',
  urea: 'Harnstoff',
  testosterone: 'Testosteron gesamt',
  freeTestosterone: 'Freies Testosteron',
  estradiol: 'Estradiol',
  estrone: 'Estron',
  progesterone: 'Progesteron',
  cortisol: 'Cortisol',
  prolactin: 'Prolaktin',
  amh: 'Anti-Müller-Hormon',
  ft4: 'fT4',
  ft3: 'fT3',
  rt3: 'rT3',
  iron: 'Eisen',
  ferritin: 'Ferritin',
  transferrin: 'Transferrin',
  calcium: 'Kalzium',
  magnesium: 'Magnesium',
  monovalentIon: 'Natrium, Kalium, Chlorid',
  igf1: 'IGF-1',
  growthHormone: 'Wachstumshormon',
  ntProBnp: 'NT-proBNP',
  crp: 'CRP',
  lactate: 'Laktat',
  uacr: 'Albumin-Kreatinin-Quotient',
  hemoglobin: 'Hämoglobin',
  fraction: 'Hämatokrit und andere Anteile',
  cellsGiga: 'Leukozyten, Thrombozyten, Differenzierung',
  cellsTera: 'Erythrozyten',
}

const KDIGO_STAGES = [
  ['G1', 'G1, normal oder hoch (ab 90)'],
  ['G2', 'G2, leicht vermindert (60 bis 89)'],
  ['G3a', 'G3a, leicht bis mäßig vermindert (45 bis 59)'],
  ['G3b', 'G3b, mäßig bis stark vermindert (30 bis 44)'],
  ['G4', 'G4, stark vermindert (15 bis 29)'],
  ['G5', 'G5, Nierenversagen (unter 15)'],
] as const

const EGFR_LABELS = { creatinine: 'Kreatinin', cystatin: 'Cystatin C', combined: 'kombiniert' }

BLOOD_CALCULATOR_TEXT.egfr?.notes.unshift(
  ...Object.entries(EGFR_LABELS).flatMap(([key, label]) =>
    KDIGO_STAGES.map(([stage, text]) => ({
      text: `KDIGO-Kategorie (${label}): ${text}. Für eine CKD-Diagnose braucht es zusätzlich Albuminurie oder Dauer über drei Monate.`,
      when: `${key}${stage}`,
    })),
  ),
)

export const INFO_SECTIONS = [
  {
    id: 'zweck',
    title: 'Was dieser Guide ist',
    body: 'Ein Nachschlagewerk zu Laborwerten: Physiologie, Mechanismen, Präanalytik und Studienlage. Er erklärt, wie ein Wert entsteht und was ihn verschiebt. Er ersetzt keine ärztliche Untersuchung, stellt keine Diagnose und gibt keine Therapie- oder Dosierungsempfehlung.',
  },
  {
    id: 'rechner',
    title: 'Rechner und Werte-Einordner',
    body: 'Rechner und Einordner rechnen publizierte Formeln nach und zeigen, wo ein Wert relativ zu publizierten Bereichen liegt. Sie beschreiben, sie bewerten nicht. Es gibt keine Ampel und keine Handlungsempfehlung. Diese Werkzeuge sind keine Medizinprodukte im Sinne der Verordnung (EU) 2017/745.',
  },
  {
    id: 'bereiche',
    title: 'Referenzbereich und Optimalbereich',
    body: 'Ein Referenzbereich beschreibt in der Regel die mittleren 95 Prozent einer als gesund definierten Population mit einer bestimmten Methode. Er sagt nichts über Risiko. Ein Optimalbereich stützt sich auf Outcome-Daten oder, wo diese fehlen, auf mechanistische Überlegungen. Ohne Outcome-Daten trägt er höchstens Evidenzgrad C und nennt seine Grundlage. Laborspezifische Referenzbereiche auf dem eigenen Befund haben Vorrang.',
  },
  {
    id: 'evidenz',
    title: 'Evidenzgrade',
    body: '**A**: konsistente RCT- oder Kohorten-Evidenz, Leitlinienkonsens.\n\n**B**: solide Einzelstudien oder Kohorten, Leitlinienempfehlung mit Einschränkung.\n\n**C**: mechanistisch plausibel, inkonsistente oder limitierte Humandaten.\n\n**D**: marketinggetrieben, Evidenz fehlt oder widerspricht.',
  },
  {
    id: 'datenschutz',
    title: 'Datenschutz',
    body: 'Laborwerte sind Gesundheitsdaten. Mit aktiviertem JavaScript rechnen Einordner und Rechner vollständig im Browser, eingegebene Werte stehen nur im Teil der Adresse hinter dem Rautezeichen und werden nicht an den Server übertragen. Ohne JavaScript sendet das Formular die Werte einmalig an den Server, der das Ergebnis berechnet und nichts davon speichert oder protokolliert. Solche Seiten werden mit `Cache-Control: no-store` ausgeliefert. Lesezeichen und Checklisten-Häkchen liegen im lokalen Speicher des Browsers und lassen sich jederzeit löschen. Es gibt keine Cookies, kein Tracking und keine Drittanbieter.',
  },
  {
    id: 'kontext',
    title: 'Kraftsport, TRT und PED',
    body: 'Abschnitte zu Testosterontherapie und leistungssteigernden Substanzen beschreiben, welche Laborveränderungen auftreten und wie sie zu lesen sind. Sie dienen dem Monitoring-Verständnis, nicht der Anwendung. Dosierungen werden nicht genannt.',
  },
  {
    id: 'unabhaengigkeit',
    title: 'Unabhängigkeit und Aktualität',
    body: 'Der Guide enthält keine Affiliate-Links, keine Produktempfehlungen und keine Werbung. Jede Seite nennt das Datum der letzten inhaltlichen Prüfung. Jede Zahl ist mit einer Quelle belegt. Offene Prüfpunkte sind intern dokumentiert und werden nicht als gesichert dargestellt.',
  },
]
