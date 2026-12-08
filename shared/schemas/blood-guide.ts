import { z } from 'zod'

export const EVIDENCE_GRADES = ['A', 'B', 'C', 'D'] as const
export const BLOOD_IMAGE_SLOTS = ['venoes', 'fingerprick', 'tasso', 'trockenblut'] as const
export type BloodImageSlot = (typeof BLOOD_IMAGE_SLOTS)[number]
export const CATEGORY_IDS = [
  'methodik',
  'blutbild',
  'entzuendung',
  'glukose',
  'lipide',
  'vitamine',
  'leber',
  'muskel',
  'niere',
  'elektrolyte',
  'schilddruese',
  'eisen',
  'hormone',
  'herz',
  'sonstiges',
] as const
export const MATRICES = [
  'Serum',
  'Plasma',
  'Vollblut',
  'Erythrozyten',
  'Urin',
  'berechnet',
  'Abstrich',
] as const
export const UNIT_SYSTEMS = ['konventionell', 'SI'] as const
export const RANGE_TYPES = ['referenz', 'optimal', 'klinische-schwelle', 'risiko'] as const
export const SEXES = ['m', 'f', 'all'] as const
export const CYCLE_PHASES = [
  'follikulaer',
  'ovulatorisch',
  'luteal',
  'postmenopausal',
  'schwangerschaft',
] as const
export const FREQUENCIES = ['häufig', 'gelegentlich', 'selten'] as const
export const FASTING = ['zwingend', 'empfohlen', 'irrelevant'] as const
export const CAPILLARY = ['gut', 'eingeschränkt', 'ungeeignet', 'unklar'] as const
export const SOURCE_TYPES = [
  'Leitlinie',
  'Meta-Analyse',
  'RCT',
  'Kohorte',
  'Review',
  'Mechanistisch',
  'Lehrbuch',
  'Referenzdaten',
] as const
export const OUTCOME_SOURCE_TYPES: ReadonlySet<string> = new Set([
  'Leitlinie',
  'Meta-Analyse',
  'RCT',
  'Kohorte',
])
export const TAGS = ['kraftsport', 'trt-ped', 'frauen-hormone', 'longevity'] as const
export const CALCULATOR_IDS = [
  'homa',
  'free-testosterone',
  'fai',
  'egfr',
  'ldl',
  'non-hdl',
  'tsat',
  'calcium-corrected',
  'de-ritis',
  'r-ratio',
  'nlr',
  'apob-apoa1',
  'tg-hdl',
  'urea-creatinine',
  'eag',
  'psa-5ari',
  'units',
] as const
export const CHAPTER_KINDS = ['methodik', 'uebersicht'] as const
export const FIGURE_IDS = [
  'zentrifuge',
  'testmodalitaeten',
  'erythrozyten-lebenszyklus',
  'hpg-achse',
  'hpt-achse',
  'gh-igf1-achse',
  'eisenstoffwechsel',
  'lipoproteine',
  'nephron',
  'leberzonierung',
  'glukose-insulin',
  'zirkadian',
  'akute-phase',
  'trough-peak',
] as const
export const RESERVED_GUIDE_SLUGS: ReadonlySet<string> = new Set([
  'rechner',
  'muster',
  'vergleich',
  'panel',
  'netzwerk',
  'glossar',
  'checkliste',
  'hinweise',
  'suche',
  'grafiken',
])
export const PATTERN_LEVELS = ['niedrig', 'normal', 'hoch', 'beliebig'] as const

const BANNED_PHRASES = [
  'sprich mit deinem arzt',
  'sprechen sie mit ihrem arzt',
  'frag deinen arzt',
  'konsultiere',
  'konsultieren sie',
  'keine panik',
]

export const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function styled(schema: z.ZodString) {
  return schema.superRefine((value, ctx) => {
    const lowered = value.toLowerCase()
    for (const phrase of BANNED_PHRASES) {
      if (lowered.includes(phrase)) ctx.addIssue({ code: 'custom', message: `phrase: ${phrase}` })
    }
  })
}

export const prose = styled(z.string().trim().min(1))
export const listItem = styled(z.string().trim().min(1)).refine((value) => !value.endsWith('.'), {
  message: 'list item ends with a period',
})
const slug = z.string().regex(SLUG)
const isoDate = z.string().regex(ISO_DATE)

export const sourceSchema = z
  .object({
    id: slug,
    citation: prose,
    doi: z
      .string()
      .regex(/^10\.\d{4,9}\/\S+$/)
      .optional(),
    pmid: z
      .string()
      .regex(/^\d{1,9}$/)
      .optional(),
    url: z.url({ protocol: /^https$/ }).optional(),
    type: z.enum(SOURCE_TYPES),
  })
  .strict()
  .refine((value) => value.doi || value.pmid || value.url, {
    message: 'source needs a doi, pmid or url',
  })

export const unitSchema = z
  .object({
    symbol: z.string().trim().min(1).max(24),
    system: z.enum(UNIT_SYSTEMS),
    factorToBase: z.number().positive().nullable(),
    offsetToBase: z.number().optional(),
    conversionNote: prose.optional(),
  })
  .strict()

export const rangeSchema = z
  .object({
    sex: z.enum(SEXES),
    ageMin: z.number().int().min(0).max(120).optional(),
    ageMax: z.number().int().min(0).max(120).optional(),
    cyclePhase: z.enum(CYCLE_PHASES).optional(),
    condition: prose.optional(),
    low: z.number().optional(),
    high: z.number().optional(),
    unit: z.string().trim().min(1),
    type: z.enum(RANGE_TYPES),
    label: prose,
    basis: prose.optional(),
    evidence: z.enum(EVIDENCE_GRADES),
    sourceIds: z.array(slug).min(1),
  })
  .strict()
  .refine((value) => value.low !== undefined || value.high !== undefined, {
    message: 'range needs low or high',
  })
  .refine(
    (value) => value.low === undefined || value.high === undefined || value.low <= value.high,
    {
      message: 'low above high',
    },
  )
  .refine(
    (value) =>
      value.ageMin === undefined || value.ageMax === undefined || value.ageMin <= value.ageMax,
    { message: 'ageMin above ageMax' },
  )
  .refine((value) => value.type !== 'optimal' || value.basis, {
    message: 'an optimal range states its basis',
  })
  .refine((value) => !value.cyclePhase || value.sex === 'f', {
    message: 'cycle phase only applies to sex f',
  })

export const causeSchema = z
  .object({
    text: listItem,
    mechanism: prose.optional(),
    frequency: z.enum(FREQUENCIES).optional(),
  })
  .strict()

export const verifySchema = z
  .object({
    field: z.string().trim().min(1).max(80),
    note: prose,
  })
  .strict()

export const faqSchema = z.object({ question: prose, answer: prose }).strict()

export const markerSchema = z
  .object({
    slug,
    name: prose,
    abbreviations: z.array(z.string().trim().min(1).max(24)),
    synonyms: z.array(z.string().trim().min(1).max(60)),
    englishName: prose,
    category: z.enum(CATEGORY_IDS),
    matrix: z.enum(MATRICES),
    tube: prose.optional(),
    conversion: z
      .string()
      .regex(/^[a-z][a-zA-Z0-9]*$/)
      .optional(),
    units: z.array(unitSchema).min(1).optional(),
    ranges: z.array(rangeSchema),
    summary: prose,
    tldr: z.array(z.string().trim().min(10).max(240)).min(2).max(4).optional(),
    metaDescription: prose.pipe(z.string().max(160)),
    physiology: prose,
    mechanism: prose,
    halfLife: prose.optional(),
    highCauses: z.array(causeSchema),
    lowCauses: z.array(causeSchema),
    preanalytics: z
      .object({
        fasting: z.enum(FASTING),
        timeOfDay: prose.optional(),
        trainingPause: prose.optional(),
        interferences: z.array(listItem),
      })
      .strict(),
    confounders: z.array(listItem),
    pedTrtContext: prose.optional(),
    capillary: z
      .object({
        fingerprick: z.enum(CAPILLARY),
        tasso: z.enum(CAPILLARY),
        note: prose,
      })
      .strict(),
    clusterWith: z.array(slug),
    calculators: z.array(z.enum(CALCULATOR_IDS)).optional(),
    figures: z.array(z.enum(FIGURE_IDS)).default([]),
    tags: z.array(z.enum(TAGS)).default([]),
    pitfalls: z.array(listItem),
    evidenceSummary: prose,
    evidence: z.enum(EVIDENCE_GRADES),
    faq: z.array(faqSchema).default([]),
    sources: z.array(slug).min(1),
    lastReviewed: isoDate,
    verify: z.array(verifySchema).default([]),
  })
  .strict()
  .refine((value) => Boolean(value.conversion) !== Boolean(value.units), {
    message: 'set either conversion or units',
  })

export const chapterSectionSchema = z
  .object({
    id: slug,
    title: prose,
    body: prose,
    image: z.enum(BLOOD_IMAGE_SLOTS).optional(),
  })
  .strict()

export const chapterSchema = z
  .object({
    slug,
    kind: z.enum(CHAPTER_KINDS),
    title: prose,
    keywords: z.array(z.string().trim().min(1).max(60)).default([]),
    category: z.enum(CATEGORY_IDS),
    summary: prose,
    tldr: z.array(z.string().trim().min(10).max(240)).min(2).max(4).optional(),
    metaDescription: prose.pipe(z.string().max(160)),
    sections: z.array(chapterSectionSchema).min(1),
    markers: z.array(slug).default([]),
    figures: z.array(z.enum(FIGURE_IDS)).default([]),
    evidence: z.enum(EVIDENCE_GRADES).optional(),
    sources: z.array(slug).default([]),
    lastReviewed: isoDate,
    verify: z.array(verifySchema).default([]),
  })
  .strict()

export const categorySchema = z
  .object({
    id: z.enum(CATEGORY_IDS),
    title: prose,
    summary: prose,
    icon: z.string().regex(/^[a-z0-9-]+$/),
    keywords: z.array(z.string().trim().min(1).max(60)).default([]),
  })
  .strict()

export const patternSchema = z
  .object({
    slug,
    title: prose,
    intro: prose,
    axes: z
      .array(
        z
          .object({ key: z.string().regex(/^[a-z][a-zA-Z0-9]*$/), label: prose, marker: slug })
          .strict(),
      )
      .min(2)
      .max(4),
    rows: z
      .array(
        z
          .object({
            when: z.record(z.string(), z.enum(PATTERN_LEVELS)),
            label: prose,
            interpretation: prose,
            evidence: z.enum(EVIDENCE_GRADES),
            next: z.array(slug).default([]),
          })
          .strict(),
      )
      .min(2),
    sources: z.array(slug).min(1),
    verify: z.array(verifySchema).default([]),
  })
  .strict()
  .superRefine((value, ctx) => {
    const keys = new Set(value.axes.map((axis) => axis.key))
    value.rows.forEach((row, index) => {
      for (const key of Object.keys(row.when)) {
        if (!keys.has(key))
          ctx.addIssue({
            code: 'custom',
            path: ['rows', index, 'when'],
            message: `unknown axis ${key}`,
          })
      }
    })
  })

export const panelSchema = z
  .object({
    slug,
    title: prose,
    intro: prose,
    markers: z.array(slug).min(1),
    notes: z.array(listItem).default([]),
    sources: z.array(slug).default([]),
    verify: z.array(verifySchema).default([]),
  })
  .strict()

export const checklistItemSchema = z
  .object({
    id: slug,
    text: listItem,
    detail: prose.optional(),
    markers: z.array(slug).default([]),
    sources: z.array(slug).default([]),
    verify: z.array(verifySchema).default([]),
  })
  .strict()

export const indexEntrySchema = z
  .object({
    slug,
    kind: z.enum(['marker', 'chapter']),
    category: z.enum(CATEGORY_IDS),
    title: prose,
  })
  .strict()

export const glossarySchema = z
  .object({
    slug,
    term: prose,
    definition: prose,
    related: z.array(slug).default([]),
  })
  .strict()

export type EvidenceGrade = (typeof EVIDENCE_GRADES)[number]
export type CategoryId = (typeof CATEGORY_IDS)[number]
export type Source = z.output<typeof sourceSchema>
export type Unit = z.output<typeof unitSchema>
export type Range = z.output<typeof rangeSchema>
export type Cause = z.output<typeof causeSchema>
export type MarkerInput = z.output<typeof markerSchema>
export type Chapter = z.output<typeof chapterSchema>
export type Category = z.output<typeof categorySchema>
export type GlossaryEntry = z.output<typeof glossarySchema>
export type IndexEntry = z.output<typeof indexEntrySchema>
export type Pattern = z.output<typeof patternSchema>
export type Panel = z.output<typeof panelSchema>
export type ChecklistItem = z.output<typeof checklistItemSchema>
export type FigureId = (typeof FIGURE_IDS)[number]
export type VerifyEntry = z.output<typeof verifySchema>

export type Marker = Omit<MarkerInput, 'conversion' | 'units'> & {
  conversion: string | null
  units: Unit[]
}

export interface BloodGuide {
  categories: Category[]
  index: IndexEntry[]
  markers: Marker[]
  chapters: Chapter[]
  sources: Source[]
  glossary: GlossaryEntry[]
  patterns: Pattern[]
  panels: Panel[]
  checklist: ChecklistItem[]
}
