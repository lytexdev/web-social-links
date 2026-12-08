import type { H3Event } from 'h3'
import { getQuery } from 'h3'
import {
  BLOOD_CALCULATORS,
  BLOOD_CALCULATOR_DIGITS,
  computeBloodCalculator,
} from '../../shared/calc/blood-calculators.js'
import { describeGauge, formatBloodNumber, formatSpan } from '../../shared/calc/blood-format.js'
import { evaluateGauge } from '../../shared/calc/blood-gauge.js'
import { prepareEntry, searchEntries } from '../../shared/calc/blood-search.js'
import {
  BLOOD_CONVERSIONS,
  LPA_APPROXIMATION,
  convertWithUnits,
  preferredUnit,
} from '../../shared/calc/blood-units.js'
import {
  ANALYTE_LABELS,
  BLOOD_CALCULATOR_TEXT,
  BLOOD_PATH,
  BLOOD_TOOLS,
  CAPILLARY_LABELS,
  CYCLE_PHASE_LABELS,
  EVIDENCE_LEGEND,
  FASTING_LABELS,
  FREQUENCY_LABELS,
  INFO_SECTIONS,
  RANGE_TYPE_LABELS,
  SECTION_LABELS,
  SELECT_LABELS,
  SEX_LABELS,
  TAG_LABELS,
  UNIT_CONVERTER_TEXT,
} from '../../shared/constants/blood-guide-text'
import { GLOSSARY_BASE, GLOSSARY_PATH, GUIDES_PATH } from '../../shared/constants/routing'
import {
  CAPILLARY,
  EVIDENCE_GRADES,
  FASTING,
  FIGURE_IDS,
  MATRICES,
  TAGS,
  type BloodGuide,
  type BloodImageSlot,
  type EvidenceGrade,
  type Marker,
  type Range,
  type Unit,
} from '../../shared/schemas/blood-guide'
import { guidesSchema } from '../../shared/schemas/settings'
import type { ImageView } from '../../shared/types/public'
import type {
  BloodChapterView,
  BloodIndexView,
  BloodLink,
  BloodMarkerView,
  BloodPageModel,
  BloodRangeView,
  BloodView,
  CalculatorView,
  ChecklistView,
  CompareView,
  CompiledGuide,
  ConverterView,
  GaugeView,
  GlossaryView,
  IndexItem,
  InfoView,
  NetworkView,
  PanelMarkerView,
  PanelView,
  PatternsView,
} from '../../shared/types/blood-guide'
import {
  SourceList,
  formatReviewDate,
  glossaryLinker,
  renderProse,
  sourceRegistry,
  type GlossaryLinker,
} from './blood-guide-data'
import type { Snapshot } from './publish'
import { chrome, imageView } from './render'

type Query = Record<string, string>
type UnitSystem = 'konventionell' | 'SI'

export const BLOOD_BASE = `/${GUIDES_PATH}/${BLOOD_PATH}`
export const BLOOD_OG_BASE = `/og/${BLOOD_PATH}`

export interface BloodAssets {
  compiled: CompiledGuide
  icons: Record<string, string>
}

export function bloodSettings(snapshot: Snapshot) {
  return guidesSchema.parse(snapshot.settings.guides ?? {}).blood
}

function readQuery(event: H3Event): Query {
  const raw = getQuery(event)
  const query: Query = {}
  for (const [key, value] of Object.entries(raw)) {
    if (!/^[a-zA-Z][a-zA-Z0-9]{0,30}$/.test(key)) continue
    const first = Array.isArray(value) ? value[0] : value
    if (typeof first === 'string') query[key] = first.slice(0, 200)
  }
  return query
}

function href(path: string, query: Query = {}): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value)
  const text = params.toString()
  return text ? `${path}?${text}` : path
}

function unitSystemOf(query: Query): UnitSystem {
  return query.einheit === 'si' ? 'SI' : 'konventionell'
}

const evidenceText = (grade: EvidenceGrade) => EVIDENCE_LEGEND[grade]

function markerLink(guide: BloodGuide, slug: string): BloodLink | null {
  const marker = guide.markers.find((entry) => entry.slug === slug)
  if (marker) return { href: `${BLOOD_BASE}/${slug}`, label: marker.name }
  const chapter = guide.chapters.find((entry) => entry.slug === slug)
  if (chapter) return { href: `${BLOOD_BASE}/${slug}`, label: chapter.title }
  return null
}

export function toolHref(slug: string): string {
  return slug === GLOSSARY_PATH ? GLOSSARY_BASE : `${BLOOD_BASE}/${slug}`
}

function links(guide: BloodGuide, slugs: string[]): BloodLink[] {
  return slugs.flatMap((slug) => {
    const link = markerLink(guide, slug)
    return link ? [link] : []
  })
}

function whoLabel(range: Range): string {
  const parts: string[] = [SEX_LABELS[range.sex]]
  if (range.ageMin !== undefined && range.ageMax !== undefined)
    parts.push(`${range.ageMin} bis ${range.ageMax} Jahre`)
  else if (range.ageMin !== undefined) parts.push(`ab ${range.ageMin} Jahren`)
  else if (range.ageMax !== undefined) parts.push(`bis ${range.ageMax} Jahre`)
  if (range.cyclePhase) parts.push(CYCLE_PHASE_LABELS[range.cyclePhase])
  if (range.condition) parts.push(range.condition)
  return parts.join(', ')
}

function rangeInUnit(units: Unit[], range: Range, unit: string) {
  const low = range.low === undefined ? null : convertWithUnits(units, range.low, range.unit, unit)
  const high =
    range.high === undefined ? null : convertWithUnits(units, range.high, range.unit, unit)
  const failed =
    (range.low !== undefined && low === null) || (range.high !== undefined && high === null)
  return failed ? null : { low, high, unit }
}

function rangeViews(marker: Marker, sources: SourceList, system: UnitSystem): BloodRangeView[] {
  const target = preferredUnit(marker.units, system)
  return marker.ranges.map((range) => {
    const converted = rangeInUnit(marker.units, range, target) ?? {
      low: range.low ?? null,
      high: range.high ?? null,
      unit: range.unit,
    }
    return {
      type: range.type,
      typeLabel: RANGE_TYPE_LABELS[range.type],
      label: range.label,
      who: whoLabel(range),
      low: converted.low,
      high: converted.high,
      unit: converted.unit,
      display: formatSpan(converted.low, converted.high, converted.unit),
      evidence: range.evidence,
      basis: range.basis ?? null,
      sources: range.sourceIds.map((id) => sources.number(id)),
    }
  })
}

function rangeDisplays(marker: Marker) {
  const result: Record<UnitSystem, string[]> = { konventionell: [], SI: [] }
  for (const system of ['konventionell', 'SI'] as const) {
    const target = preferredUnit(marker.units, system)
    result[system] = marker.ranges.map((range) => {
      const converted = rangeInUnit(marker.units, range, target)
      return converted
        ? formatSpan(converted.low, converted.high, converted.unit)
        : formatSpan(range.low ?? null, range.high ?? null, range.unit)
    })
  }
  return result
}

function parseValue(raw: string | undefined): number | null {
  if (!raw) return null
  const text = raw.trim().replace(',', '.')
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) return null
  const value = Number(text)
  return Number.isFinite(value) ? value : null
}

function gaugeView(marker: Marker, query: Query, system: UnitSystem): GaugeView {
  const units = marker.units.filter(
    (unit) => unit.factorToBase !== null || marker.units.length === 1,
  )
  const unitSymbols = (units.length > 0 ? units : marker.units).map((unit) => unit.symbol)
  const unit = unitSymbols.includes(query.unit ?? '')
    ? (query.unit as string)
    : preferredUnit(marker.units, system)
  const sex = query.sex === 'm' || query.sex === 'f' ? query.sex : ''
  const ageValue = parseValue(query.age)
  const age = ageValue !== null && ageValue >= 0 && ageValue <= 120 ? String(ageValue) : ''
  const phase = sex === 'f' && query.phase && query.phase in CYCLE_PHASE_LABELS ? query.phase : ''
  const value = parseValue(query.wert)
  const result = evaluateGauge({
    units: marker.units,
    ranges: marker.ranges,
    value,
    unit,
    person: { sex: sex || null, age: age ? Number(age) : null, cyclePhase: phase || null },
  })
  const phases = [
    ...new Set(marker.ranges.flatMap((range) => (range.cyclePhase ? [range.cyclePhase] : []))),
  ].map((entry) => ({ value: entry, label: CYCLE_PHASE_LABELS[entry] }))
  return {
    value: value === null ? '' : String(query.wert ?? ''),
    unit,
    units: unitSymbols,
    sex,
    age,
    phase,
    phases,
    bands: result.bands,
    marker: result.marker,
    minLabel: formatBloodNumber(result.min),
    maxLabel: formatBloodNumber(result.max),
    statements: describeGauge(result),
    missing: result.missing,
  }
}

function markerView(
  guide: BloodGuide,
  marker: Marker,
  query: Query,
  system: UnitSystem,
  linker: GlossaryLinker,
): BloodMarkerView {
  const sources = new SourceList(sourceRegistry(guide))
  const category = guide.categories.find((entry) => entry.id === marker.category)
  const ranges = rangeViews(marker, sources, system)
  for (const id of marker.sources) sources.number(id)
  const calculators = (marker.calculators ?? []).map((id) => ({
    href: id === 'units' ? `${BLOOD_BASE}/rechner/einheiten` : `${BLOOD_BASE}/rechner/${id}`,
    label: id === 'units' ? UNIT_CONVERTER_TEXT.title : (BLOOD_CALCULATOR_TEXT[id]?.title ?? id),
  }))
  const causes = (
    [
      ['high', 'Erhöhte Werte', marker.highCauses],
      ['low', 'Erniedrigte Werte', marker.lowCauses],
    ] as const
  )
    .filter(([, , items]) => items.length > 0)
    .map(([direction, title, items]) => ({
      direction,
      title,
      items: items.map((item) => ({
        text: item.text,
        mechanism: item.mechanism ? renderProse(item.mechanism) : '',
        frequency: item.frequency ? FREQUENCY_LABELS[item.frequency] : '',
      })),
    }))
  const html = {
    summary: renderProse(marker.summary, linker),
    physiology: renderProse(marker.physiology, linker),
    mechanism: renderProse(marker.mechanism, linker),
    halfLife: renderProse(marker.halfLife, linker),
    pedTrt: renderProse(marker.pedTrtContext, linker),
    evidenceSummary: renderProse(marker.evidenceSummary, linker),
  }
  const toc = [
    ...(marker.tldr ? [{ id: 'kurz', label: 'Kurz gesagt' }] : []),
    { id: 'kurzfassung', label: SECTION_LABELS.summary },
    ...(marker.ranges.length > 0 ? [{ id: 'einordner', label: SECTION_LABELS.gauge }] : []),
    { id: 'bereiche', label: SECTION_LABELS.ranges },
    { id: 'physiologie', label: SECTION_LABELS.physiology, expert: true },
    ...(causes.length > 0 ? [{ id: 'ursachen', label: SECTION_LABELS.causes }] : []),
    { id: 'praeanalytik', label: SECTION_LABELS.preanalytics },
    ...(html.pedTrt ? [{ id: 'ped-trt', label: SECTION_LABELS.pedTrt, expert: true }] : []),
    { id: 'kapillar', label: SECTION_LABELS.capillary },
    ...(marker.pitfalls.length > 0 ? [{ id: 'fallstricke', label: SECTION_LABELS.pitfalls }] : []),
    ...(marker.figures.length > 0 ? [{ id: 'grafiken', label: SECTION_LABELS.figures }] : []),
    ...(marker.clusterWith.length > 0 || calculators.length > 0
      ? [{ id: 'cluster', label: SECTION_LABELS.cluster }]
      : []),
    ...(marker.faq.length > 0 ? [{ id: 'faq', label: SECTION_LABELS.faq }] : []),
    { id: 'evidenz', label: SECTION_LABELS.evidence, expert: true },
    { id: 'quellen', label: SECTION_LABELS.sources },
  ]
  return {
    view: 'marker',
    slug: marker.slug,
    name: marker.name,
    tldr: marker.tldr ?? [],
    abbreviations: marker.abbreviations,
    synonyms: marker.synonyms,
    englishName: marker.englishName,
    category: {
      href: href(BLOOD_BASE, { kategorie: marker.category }),
      label: category?.title ?? marker.category,
    },
    matrix: marker.matrix,
    tube: marker.tube ?? null,
    evidence: marker.evidence,
    evidenceText: evidenceText(marker.evidence),
    lastReviewed: formatReviewDate(marker.lastReviewed),
    lastReviewedIso: marker.lastReviewed,
    units: marker.units,
    displayUnit: preferredUnit(marker.units, system),
    rangesRaw: marker.ranges,
    ranges,
    html,
    causes,
    preanalytics: {
      fasting: FASTING_LABELS[marker.preanalytics.fasting],
      timeOfDay: renderProse(marker.preanalytics.timeOfDay),
      trainingPause: renderProse(marker.preanalytics.trainingPause),
      interferences: marker.preanalytics.interferences,
    },
    confounders: marker.confounders,
    pitfalls: marker.pitfalls,
    capillary: {
      fingerprick: {
        value: marker.capillary.fingerprick,
        label: CAPILLARY_LABELS[marker.capillary.fingerprick],
      },
      tasso: { value: marker.capillary.tasso, label: CAPILLARY_LABELS[marker.capillary.tasso] },
      note: renderProse(marker.capillary.note, linker),
    },
    cluster: links(guide, marker.clusterWith),
    calculators,
    figures: marker.figures,
    faq: marker.faq.map((entry) => ({
      question: entry.question,
      answer: renderProse(entry.answer, linker),
    })),
    sources: sources.views(),
    toc,
    gauge: gaugeView(marker, query, system),
    tags: marker.tags.map((tag) => ({ value: tag, label: TAG_LABELS[tag] })),
  }
}

type ImageResolver = (slot: BloodImageSlot | undefined) => ImageView | null

function chapterView(
  guide: BloodGuide,
  slug: string,
  linker: GlossaryLinker,
  image: ImageResolver = () => null,
): BloodChapterView | null {
  const chapter = guide.chapters.find((entry) => entry.slug === slug)
  if (!chapter) return null
  const sources = new SourceList(sourceRegistry(guide))
  for (const id of chapter.sources) sources.number(id)
  const category = guide.categories.find((entry) => entry.id === chapter.category)
  const sections = chapter.sections.map((section) => ({
    id: section.id,
    title: section.title,
    html: renderProse(section.body, linker),
    image: image(section.image),
  }))
  const markers = chapter.markers.flatMap((markerSlug) => {
    const marker = guide.markers.find((entry) => entry.slug === markerSlug)
    return marker
      ? [{ href: `${BLOOD_BASE}/${marker.slug}`, label: marker.name, evidence: marker.evidence }]
      : []
  })
  return {
    view: 'chapter',
    slug: chapter.slug,
    title: chapter.title,
    tldr: chapter.tldr ?? [],
    category: {
      href: href(BLOOD_BASE, { kategorie: chapter.category }),
      label: category?.title ?? chapter.category,
    },
    summary: renderProse(chapter.summary, linker),
    sections,
    markers,
    figures: chapter.figures,
    sources: sources.views(),
    toc: [
      ...(chapter.tldr ? [{ id: 'kurz', label: 'Kurz gesagt' }] : []),
      ...sections.map((section) => ({ id: section.id, label: section.title })),
      ...(chapter.figures.length > 0 ? [{ id: 'grafiken', label: SECTION_LABELS.figures }] : []),
      ...(markers.length > 0 ? [{ id: 'marker', label: 'Marker' }] : []),
      ...(chapter.sources.length > 0 ? [{ id: 'quellen', label: SECTION_LABELS.sources }] : []),
    ],
    lastReviewed: formatReviewDate(chapter.lastReviewed),
    lastReviewedIso: chapter.lastReviewed,
    evidence: chapter.evidence ?? null,
  }
}

const FILTER_KEYS = ['kategorie', 'evidenz', 'matrix', 'nuechtern', 'kapillar', 'tag'] as const

function filterValue(query: Query, key: (typeof FILTER_KEYS)[number]): string {
  const value = query[key] ?? ''
  const allowed: Record<string, readonly string[]> = {
    evidenz: EVIDENCE_GRADES,
    matrix: MATRICES,
    nuechtern: FASTING,
    kapillar: CAPILLARY,
    tag: TAGS,
  }
  if (key === 'kategorie') return value
  return allowed[key]?.includes(value) ? value : ''
}

function indexView(guide: BloodGuide, query: Query, icons: Record<string, string>): BloodIndexView {
  const active: Query = {}
  for (const key of FILTER_KEYS) {
    const value = filterValue(query, key)
    if (value) active[key] = value
  }
  if (active.kategorie && !guide.categories.some((entry) => entry.id === active.kategorie))
    delete active.kategorie
  const q = (query.q ?? '').trim().slice(0, 100)
  const items: IndexItem[] = [
    ...guide.markers.map((marker) => ({
      slug: marker.slug,
      kind: 'marker' as const,
      href: `${BLOOD_BASE}/${marker.slug}`,
      name: marker.name,
      detail: marker.abbreviations.join(', '),
      evidence: marker.evidence,
      matrix: marker.matrix,
      fasting: marker.preanalytics.fasting,
      capillary: marker.capillary.fingerprick,
      tags: marker.tags,
      category: marker.category,
    })),
    ...guide.chapters.map((chapter) => ({
      slug: chapter.slug,
      kind: 'chapter' as const,
      href: `${BLOOD_BASE}/${chapter.slug}`,
      name: chapter.title,
      detail: 'Kapitel',
      evidence: chapter.evidence ?? null,
      matrix: '',
      fasting: '',
      capillary: '',
      tags: [],
      category: chapter.category,
    })),
  ]
  const order = new Map(guide.index.map((entry, index) => [entry.slug, index]))
  items.sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0))
  const matches = (item: IndexItem, skip?: string) =>
    (skip === 'kategorie' || !active.kategorie || item.category === active.kategorie) &&
    (skip === 'evidenz' || !active.evidenz || item.evidence === active.evidenz) &&
    (skip === 'matrix' || !active.matrix || item.matrix === active.matrix) &&
    (skip === 'nuechtern' || !active.nuechtern || item.fasting === active.nuechtern) &&
    (skip === 'kapillar' || !active.kapillar || item.capillary === active.kapillar) &&
    (skip === 'tag' || !active.tag || item.tags.includes(active.tag))
  let ranked: IndexItem[] | null = null
  if (q) {
    const prepared = searchEntries(searchIndexFor(guide), q, 200)
    const bySlug = new Map(items.map((item) => [item.slug, item]))
    ranked = prepared.flatMap((result) => {
      const item = bySlug.get(result.entry.id)
      return item ? [item] : []
    })
  }
  const visible = (ranked ?? items).filter((item) => matches(item))
  const option = (key: string, value: string, label: string, count: number) => {
    const next: Query = { ...active, ...(q ? { q } : {}) }
    next[key] = active[key] === value ? '' : value
    return { value, label, href: href(BLOOD_BASE, next), active: active[key] === value, count }
  }
  const counted = (key: (typeof FILTER_KEYS)[number], pick: (item: IndexItem) => string[]) => {
    const pool = (ranked ?? items).filter((item) => matches(item, key))
    const counts = new Map<string, number>()
    for (const item of pool)
      for (const value of pick(item)) counts.set(value, (counts.get(value) ?? 0) + 1)
    return counts
  }
  const evidenceCounts = counted('evidenz', (item) => (item.evidence ? [item.evidence] : []))
  const matrixCounts = counted('matrix', (item) => (item.matrix ? [item.matrix] : []))
  const fastingCounts = counted('nuechtern', (item) => (item.fasting ? [item.fasting] : []))
  const capillaryCounts = counted('kapillar', (item) => (item.capillary ? [item.capillary] : []))
  const tagCounts = counted('tag', (item) => item.tags)
  const filters = [
    {
      key: 'evidenz',
      label: 'Evidenzgrad',
      options: EVIDENCE_GRADES.map((grade) =>
        option('evidenz', grade, `Grad ${grade}`, evidenceCounts.get(grade) ?? 0),
      ),
    },
    {
      key: 'tag',
      label: 'Kontext',
      options: TAGS.map((tag) => option('tag', tag, TAG_LABELS[tag], tagCounts.get(tag) ?? 0)),
    },
    {
      key: 'matrix',
      label: 'Probenmatrix',
      options: MATRICES.filter(
        (matrix) => (matrixCounts.get(matrix) ?? 0) > 0 || active.matrix === matrix,
      ).map((matrix) => option('matrix', matrix, matrix, matrixCounts.get(matrix) ?? 0)),
    },
    {
      key: 'nuechtern',
      label: 'Nüchtern',
      options: FASTING.map((value) =>
        option('nuechtern', value, FASTING_LABELS[value], fastingCounts.get(value) ?? 0),
      ),
    },
    {
      key: 'kapillar',
      label: 'Fingerprick',
      options: CAPILLARY.map((value) =>
        option('kapillar', value, CAPILLARY_LABELS[value], capillaryCounts.get(value) ?? 0),
      ),
    },
  ].filter((group) => group.options.length > 0)
  const categoryCounts = counted('kategorie', (item) => [item.category])
  const categories = guide.categories
    .filter((category) => category.id !== 'methodik')
    .map((category) => ({
      id: category.id,
      title: category.title,
      summary: category.summary,
      icon: icons[`tabler:${category.icon}`] ?? '',
      count: categoryCounts.get(category.id) ?? 0,
      href: href(BLOOD_BASE, {
        ...active,
        ...(q ? { q } : {}),
        kategorie: active.kategorie === category.id ? '' : category.id,
      }),
    }))
  const groups = ranked
    ? visible.length > 0
      ? [{ id: 'treffer', title: 'Treffer', items: visible }]
      : []
    : guide.categories
        .map((category) => ({
          id: category.id,
          title: category.title,
          items: visible.filter((item) => item.category === category.id),
        }))
        .filter((group) => group.items.length > 0)
  const methods = guide.chapters
    .filter((chapter) => chapter.kind === 'methodik')
    .map((chapter) => ({ href: `${BLOOD_BASE}/${chapter.slug}`, label: chapter.title }))
  const filtered = Object.keys(active).length > 0 || Boolean(q)
  return {
    view: 'index',
    query: { ...active, ...(q ? { q } : {}) },
    filters,
    categories,
    groups,
    methods,
    tools: BLOOD_TOOLS.map((tool) => ({
      href: toolHref(tool.slug),
      label: tool.title,
      detail: tool.text,
    })),
    total: items.length,
    shown: visible.length,
    resetHref: filtered ? BLOOD_BASE : null,
    searchActive: Boolean(q),
  }
}

const preparedCache = new WeakMap<BloodGuide, ReturnType<typeof prepareEntry>[]>()
let searchSource: CompiledGuide['search'] = []

function searchIndexFor(guide: BloodGuide) {
  let prepared = preparedCache.get(guide)
  if (!prepared) {
    prepared = searchSource
      .filter((entry) => entry.kind === 'marker' || entry.kind === 'chapter')
      .map((entry) => prepareEntry(entry))
    preparedCache.set(guide, prepared)
  }
  return prepared
}

function calculatorView(guide: BloodGuide, id: string, query: Query): CalculatorView | null {
  if (!Object.hasOwn(BLOOD_CALCULATORS, id) || !Object.hasOwn(BLOOD_CALCULATOR_TEXT, id))
    return null
  const spec = BLOOD_CALCULATORS[id as keyof typeof BLOOD_CALCULATORS]
  const text = BLOOD_CALCULATOR_TEXT[id]
  const result = computeBloodCalculator(id, query)
  if (!spec || !text || !result) return null
  const sources = new SourceList(sourceRegistry(guide))
  for (const source of spec.sources) sources.number(source)
  const visible = (when: string | undefined) => {
    if (!when) return true
    const negated = when.startsWith('!')
    const flag = Boolean(result.flags[negated ? when.slice(1) : when])
    return negated ? !flag : flag
  }
  const digits = BLOOD_CALCULATOR_DIGITS as Record<string, number>
  return {
    view: 'calculator',
    id,
    title: text.title,
    intro: text.intro,
    formula: text.formula,
    fields: spec.fields.map((field) => ({
      key: field.key,
      label: text.fields[field.key]?.label ?? field.key,
      hint: text.fields[field.key]?.hint ?? null,
      units: field.units,
      unit: String(result.input[`${field.key}Unit`] ?? field.units[0]),
      value: String(result.input[field.key] ?? ''),
    })),
    selects: spec.selects.map((select) => ({
      key: select.key,
      label: SELECT_LABELS[select.key]?.label ?? select.key,
      value: String(result.input[select.key] ?? select.fallback),
      options: select.options.map((value) => ({
        value,
        label: SELECT_LABELS[select.key]?.options[value] ?? value,
      })),
    })),
    outputs: text.outputs.map((output) => ({
      key: output.key,
      label: output.label,
      unit: output.unit ?? '',
      value: result.flags.ready
        ? formatBloodNumber(result.values[output.key], digits[output.key])
        : '',
      when: output.when ?? null,
      hidden: !result.flags.ready || !visible(output.when),
    })),
    notes: text.notes.map((note) => ({
      text: note.text,
      when: note.when ?? null,
      hidden: !visible(note.when),
    })),
    ready: Boolean(result.flags.ready),
    sources: sources.views(),
    markers: links(guide, spec.markers),
    digits,
  }
}

function converterView(guide: BloodGuide, query: Query): ConverterView {
  const analytes = Object.entries(BLOOD_CONVERSIONS)
    .filter(([, entry]) => entry.units.some((unit: Unit) => unit.factorToBase !== null))
    .map(([key, entry]) => ({
      value: key,
      label: ANALYTE_LABELS[key] ?? key,
      units: entry.units.map((unit: Unit) => unit.symbol),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'de'))
  const analyte = analytes.some((entry) => entry.value === query.analyt)
    ? (query.analyt as string)
    : 'glucose'
  const entry = BLOOD_CONVERSIONS[analyte as keyof typeof BLOOD_CONVERSIONS]
  const units: Unit[] = entry.units
  const from = units.some((unit) => unit.symbol === query.von)
    ? (query.von as string)
    : (units[0]?.symbol ?? '')
  const value = parseValue(query.wert)
  const results =
    value === null
      ? []
      : units
          .filter((unit) => unit.symbol !== from)
          .map((unit) => ({
            unit: unit.symbol,
            value: formatBloodNumber(
              convertWithUnits(units, value, from, unit.symbol) ?? Number.NaN,
            ),
          }))
          .filter((row) => row.value !== '')
  const notes = units.flatMap((unit) => (unit.conversionNote ? [unit.conversionNote] : []))
  const sources = new SourceList(sourceRegistry(guide))
  for (const id of entry.sources) sources.number(id)
  return {
    view: 'converter',
    analytes,
    analyte,
    value: value === null ? '' : (query.wert ?? ''),
    from,
    results,
    note: notes.length > 0 ? notes.join(' ') : null,
    approximate:
      analyte === 'lipoproteinA'
        ? `Lp(a) in mg/dl und nmol/l messen verschiedene Größen. Eine grobe Näherung ist ${LPA_APPROXIMATION.low} bis ${LPA_APPROXIMATION.high} nmol/l je mg/dl, abhängig von der Isoformgröße.`
        : null,
    sources: sources.views(),
  }
}

function patternsView(guide: BloodGuide, query: Query): PatternsView {
  const active = guide.patterns.some((entry) => entry.slug === query.muster)
    ? (query.muster as string)
    : (guide.patterns[0]?.slug ?? '')
  return {
    view: 'patterns',
    active,
    patterns: guide.patterns.map((pattern) => {
      const sources = new SourceList(sourceRegistry(guide))
      for (const id of pattern.sources) sources.number(id)
      const values: Record<string, string> = {}
      for (const axis of pattern.axes) {
        const raw = pattern.slug === active ? query[axis.key] : ''
        values[axis.key] = raw === 'niedrig' || raw === 'normal' || raw === 'hoch' ? raw : ''
      }
      const chosen = Object.values(values).some(Boolean)
      return {
        slug: pattern.slug,
        title: pattern.title,
        intro: renderProse(pattern.intro),
        axes: pattern.axes.map((axis) => ({
          key: axis.key,
          label: axis.label,
          marker: markerLink(guide, axis.marker) ?? { href: BLOOD_BASE, label: axis.marker },
          value: values[axis.key] ?? '',
        })),
        rows: pattern.rows.map((row) => ({
          when: row.when,
          label: row.label,
          interpretation: renderProse(row.interpretation),
          evidence: row.evidence,
          next: links(guide, row.next),
          match:
            chosen &&
            Object.entries(row.when).every(
              ([key, level]) => level === 'beliebig' || !values[key] || values[key] === level,
            ),
        })),
        sources: sources.views(),
      }
    }),
  }
}

function compareView(guide: BloodGuide, query: Query, system: UnitSystem): CompareView {
  const selected = (query.m ?? '')
    .split(',')
    .filter((slug) => guide.markers.some((marker) => marker.slug === slug))
    .slice(0, 3)
  const columns = selected.flatMap((slug) => {
    const marker = guide.markers.find((entry) => entry.slug === slug)
    if (!marker) return []
    const displays = rangeDisplays(marker)[system]
    const byType = (type: Range['type']) =>
      marker.ranges
        .map((range, index) => ({ range, display: displays[index] ?? '' }))
        .filter(({ range }) => range.type === type)
        .map(({ range, display }) => `${display} (${whoLabel(range)}, ${range.evidence})`)
        .join('<br>') || 'Keine Angabe'
    const escape = (value: string) =>
      value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    const plain = (value: string) => escape(value)
    return [
      {
        slug,
        href: `${BLOOD_BASE}/${slug}`,
        name: marker.name,
        evidence: marker.evidence,
        rows: [
          { label: 'Matrix', html: plain(marker.matrix) },
          { label: 'Einheiten', html: plain(marker.units.map((unit) => unit.symbol).join(', ')) },
          { label: 'Referenzbereich', html: byType('referenz') },
          { label: 'Optimalbereich', html: byType('optimal') },
          { label: 'Klinische Schwellen', html: byType('klinische-schwelle') },
          { label: 'Nüchtern', html: plain(FASTING_LABELS[marker.preanalytics.fasting]) },
          {
            label: 'Tageszeit',
            html: renderProse(marker.preanalytics.timeOfDay) || 'Keine Vorgabe',
          },
          {
            label: 'Trainingspause',
            html: renderProse(marker.preanalytics.trainingPause) || 'Keine Vorgabe',
          },
          { label: 'Fingerprick', html: plain(CAPILLARY_LABELS[marker.capillary.fingerprick]) },
          { label: 'Halbwertszeit', html: renderProse(marker.halfLife) || 'Keine Angabe' },
          { label: 'Evidenz', html: `Grad ${marker.evidence}` },
          {
            label: 'Störfaktoren',
            html:
              marker.confounders.length > 0
                ? `<ul>${marker.confounders.map((item) => `<li>${plain(item)}</li>`).join('')}</ul>`
                : 'Keine Angabe',
          },
        ],
      },
    ]
  })
  const presets = [
    ['ferritin', 'transferrinsaettigung', 'eisen'],
    ['apolipoprotein-b', 'ldl-cholesterin', 'non-hdl-cholesterin'],
    ['hba1c', 'nuechtern-glukose', 'nuechtern-insulin'],
    ['testosteron', 'shbg', 'estradiol'],
    ['tsh', 'ft4', 'ft3'],
  ]
    .map((slugs) => slugs.filter((slug) => guide.markers.some((marker) => marker.slug === slug)))
    .filter((slugs) => slugs.length >= 2)
    .map((slugs) => ({
      href: href(`${BLOOD_BASE}/vergleich`, { m: slugs.join(',') }),
      label: slugs.map((slug) => markerLink(guide, slug)?.label ?? slug).join(', '),
    }))
  return {
    view: 'compare',
    options: guide.markers
      .map((marker) => ({ value: marker.slug, label: marker.name }))
      .sort((a, b) => a.label.localeCompare(b.label, 'de')),
    selected,
    columns,
    presets,
  }
}

function panelMarker(marker: Marker): PanelMarkerView {
  return {
    slug: marker.slug,
    href: `${BLOOD_BASE}/${marker.slug}`,
    name: marker.name,
    matrix: marker.matrix,
    fasting: FASTING_LABELS[marker.preanalytics.fasting],
    fastingValue: marker.preanalytics.fasting,
    timeOfDay: marker.preanalytics.timeOfDay ?? '',
    trainingPause: marker.preanalytics.trainingPause ?? '',
    fingerprick: CAPILLARY_LABELS[marker.capillary.fingerprick],
    tasso: CAPILLARY_LABELS[marker.capillary.tasso],
  }
}

function panelView(guide: BloodGuide, query: Query): PanelView {
  const panel = guide.panels.find((entry) => entry.slug === query.ziel) ?? null
  let active: PanelView['active'] = null
  if (panel) {
    const markers = panel.markers.flatMap((slug) => {
      const marker = guide.markers.find((entry) => entry.slug === slug)
      return marker ? [panelMarker(marker)] : []
    })
    const fasting = markers.some((marker) => marker.fastingValue === 'zwingend')
      ? 'Nüchtern zwingend: mindestens 8 Stunden ohne Kalorien, Wasser erlaubt.'
      : markers.some((marker) => marker.fastingValue === 'empfohlen')
        ? 'Nüchtern empfohlen: am besten morgens vor dem Frühstück.'
        : 'Nüchternstatus für dieses Panel ohne Einfluss.'
    const timed = markers.filter((marker) => marker.timeOfDay)
    const training = markers.filter((marker) => marker.trainingPause)
    const sources = new SourceList(sourceRegistry(guide))
    for (const id of panel.sources) sources.number(id)
    active = {
      slug: panel.slug,
      title: panel.title,
      intro: renderProse(panel.intro),
      notes: panel.notes,
      markers,
      summary: [
        fasting,
        ...(timed.length > 0
          ? [`Tageszeit beachten bei ${timed.map((marker) => marker.name).join(', ')}.`]
          : []),
        ...(training.length > 0
          ? [`Trainingspause beachten bei ${training.map((marker) => marker.name).join(', ')}.`]
          : []),
      ],
      sources: sources.views(),
    }
  }
  return {
    view: 'panel',
    panels: guide.panels.map((entry) => ({
      slug: entry.slug,
      title: entry.title,
      intro: entry.intro,
      href: href(`${BLOOD_BASE}/panel`, { ziel: entry.slug }),
      active: entry.slug === panel?.slug,
    })),
    active,
  }
}

function checklistView(guide: BloodGuide, query: Query): ChecklistView {
  const panel = guide.panels.find((entry) => entry.slug === query.ziel) ?? null
  const panelItems = panel
    ? panel.markers.flatMap((slug) => {
        const marker = guide.markers.find((entry) => entry.slug === slug)
        if (!marker) return []
        const link = { href: `${BLOOD_BASE}/${marker.slug}`, label: marker.name }
        const items: Array<{ id: string; text: string; marker: BloodLink }> = []
        if (marker.preanalytics.fasting !== 'irrelevant')
          items.push({
            id: `${slug}-nuechtern`,
            text: `${marker.name}: ${FASTING_LABELS[marker.preanalytics.fasting]}`,
            marker: link,
          })
        if (marker.preanalytics.timeOfDay)
          items.push({
            id: `${slug}-zeit`,
            text: `${marker.name}: ${marker.preanalytics.timeOfDay}`,
            marker: link,
          })
        if (marker.preanalytics.trainingPause)
          items.push({
            id: `${slug}-training`,
            text: `${marker.name}: ${marker.preanalytics.trainingPause}`,
            marker: link,
          })
        return items
      })
    : []
  return {
    view: 'checklist',
    items: guide.checklist.map((item) => ({
      id: item.id,
      text: item.text,
      detail: renderProse(item.detail),
      markers: links(guide, item.markers),
    })),
    panel: panel ? { title: panel.title, items: panelItems } : null,
    panels: guide.panels.map((entry) => ({
      slug: entry.slug,
      title: entry.title,
      href: href(`${BLOOD_BASE}/checkliste`, { ziel: entry.slug }),
      active: entry.slug === panel?.slug,
    })),
  }
}

function networkView(compiled: CompiledGuide): NetworkView {
  const { guide, network } = compiled
  const position = new Map(network.nodes.map((node) => [node.slug, node]))
  const neighbors = new Map<string, string[]>()
  for (const [from, to] of network.edges) {
    neighbors.set(from, [...(neighbors.get(from) ?? []), to])
    neighbors.set(to, [...(neighbors.get(to) ?? []), from])
  }
  const categoryIndex = new Map(guide.categories.map((category, index) => [category.id, index]))
  return {
    view: 'network',
    width: network.width,
    height: network.height,
    nodes: network.nodes.map((node) => {
      const marker = guide.markers.find((entry) => entry.slug === node.slug)
      return {
        ...node,
        name: marker?.name ?? node.title,
        href: `${BLOOD_BASE}/${node.slug}`,
        neighbors: neighbors.get(node.slug) ?? [],
        tldr: marker?.tldr?.[0] ?? marker?.metaDescription ?? '',
        categoryTitle:
          guide.categories.find((category) => category.id === node.category)?.title ?? '',
      }
    }),
    edges: network.edges.flatMap(([from, to]) => {
      const a = position.get(from)
      const b = position.get(to)
      return a && b ? [{ from, to, x1: a.x, y1: a.y, x2: b.x, y2: b.y }] : []
    }),
    categories: guide.categories
      .filter((category) => guide.markers.some((marker) => marker.category === category.id))
      .map((category) => ({
        id: category.id,
        title: category.title,
        index: categoryIndex.get(category.id) ?? 0,
      })),
    list: guide.markers
      .filter((marker) => (neighbors.get(marker.slug) ?? []).length > 0)
      .map((marker) => ({
        slug: marker.slug,
        href: `${BLOOD_BASE}/${marker.slug}`,
        name: marker.name,
        neighbors: links(guide, neighbors.get(marker.slug) ?? []),
      })),
  }
}

function glossaryView(guide: BloodGuide): GlossaryView {
  return {
    view: 'glossary',
    terms: [...guide.glossary]
      .sort((a, b) => a.term.localeCompare(b.term, 'de'))
      .map((term) => ({
        slug: term.slug,
        term: term.term,
        html: renderProse(term.definition),
        related: term.related.flatMap((slug) => {
          const marker = markerLink(guide, slug)
          if (marker) return [marker]
          const other = guide.glossary.find((entry) => entry.slug === slug)
          return other ? [{ href: `#${other.slug}`, label: other.term }] : []
        }),
      })),
  }
}

function infoView(): InfoView {
  return {
    view: 'info',
    sections: INFO_SECTIONS.map((section) => ({
      id: section.id,
      title: section.title,
      html: renderProse(section.body),
    })),
  }
}

function escapeJson(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
}

function jsonLd(
  origin: string,
  canonical: string,
  heading: string,
  description: string,
  crumbs: BloodLink[],
  page: BloodView,
  guide: BloodGuide,
): string {
  const graph: unknown[] = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.label,
        item: `${origin}${crumb.href}`,
      })),
    },
  ]
  const webPage: Record<string, unknown> = {
    '@type': 'MedicalWebPage',
    '@id': `${canonical}#page`,
    url: canonical,
    name: heading,
    description,
    inLanguage: 'de',
  }
  if (page.view === 'marker') {
    const marker = guide.markers.find((entry) => entry.slug === page.slug)
    webPage.lastReviewed = page.lastReviewedIso
    webPage.about = { '@id': `${canonical}#test` }
    graph.push({
      '@type': 'MedicalTest',
      '@id': `${canonical}#test`,
      name: page.name,
      alternateName: [...page.abbreviations, ...page.synonyms, page.englishName],
      description: marker?.metaDescription ?? description,
    })
    if (page.faq.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: (marker?.faq ?? []).map((entry) => ({
          '@type': 'Question',
          name: entry.question,
          acceptedAnswer: { '@type': 'Answer', text: entry.answer },
        })),
      })
    }
  }
  if (page.view === 'chapter') webPage.lastReviewed = page.lastReviewedIso
  graph.push(webPage)
  return escapeJson({ '@context': 'https://schema.org', '@graph': graph })
}

const NAV = [
  { slug: '', label: 'Übersicht' },
  { slug: 'rechner', label: 'Rechner' },
  { slug: 'muster', label: 'Muster' },
  { slug: 'vergleich', label: 'Vergleich' },
  { slug: 'panel', label: 'Panel' },
  { slug: 'checkliste', label: 'Checkliste' },
  { slug: 'netzwerk', label: 'Netzwerk' },
  { slug: 'glossar', label: 'Glossar' },
  { slug: 'grafiken', label: 'Grafiken' },
  { slug: 'hinweise', label: 'Hinweise' },
]

interface Resolved {
  page: BloodView
  heading: string
  intro: string
  description: string
  section: string
  crumbs: BloodLink[]
  sensitive: boolean
}

function resolvePage(
  assets: BloodAssets,
  segments: string[],
  query: Query,
  settings: { title: string; intro: string },
  image: ImageResolver,
  system: UnitSystem,
): Resolved | null {
  const { guide } = assets.compiled
  searchSource = assets.compiled.search
  const linker = glossaryLinker(guide, GLOSSARY_BASE)
  const heading = settings.title || 'Blutwerte-Guide'
  const root = { href: BLOOD_BASE, label: heading }
  const base = (
    page: BloodView,
    title: string,
    intro: string,
    section: string,
    extra: BloodLink[] = [],
    sensitive = false,
  ): Resolved => ({
    page,
    heading: title,
    intro,
    description: intro || settings.intro,
    section,
    crumbs: [root, ...extra],
    sensitive,
  })
  const [first, second, ...rest] = segments
  if (rest.length > 0) return null
  if (!first) {
    return base(
      indexView(guide, query, assets.icons),
      heading,
      settings.intro ||
        'Laborwerte mechanistisch erklärt: Referenz- und Optimalbereiche getrennt, mit Evidenzgrad, Präanalytik und Quellen.',
      '',
    )
  }
  if (first === 'rechner') {
    const calculatorsLink = { href: `${BLOOD_BASE}/rechner`, label: 'Rechner' }
    if (!second) {
      const items = [
        ...Object.entries(BLOOD_CALCULATOR_TEXT).map(([id, text]) => ({
          href: `${BLOOD_BASE}/rechner/${id}`,
          label: text.title,
          detail: text.intro,
        })),
        {
          href: `${BLOOD_BASE}/rechner/einheiten`,
          label: UNIT_CONVERTER_TEXT.title,
          detail: UNIT_CONVERTER_TEXT.intro,
        },
      ]
      return base(
        { view: 'calculators', items },
        'Rechner',
        'Formeln aus der Primärliteratur. Die Ergebnisse beschreiben, sie bewerten nicht.',
        'rechner',
        [calculatorsLink],
      )
    }
    if (second === 'einheiten') {
      const view = converterView(guide, query)
      return base(
        view,
        UNIT_CONVERTER_TEXT.title,
        UNIT_CONVERTER_TEXT.intro,
        'rechner',
        [
          calculatorsLink,
          { href: `${BLOOD_BASE}/rechner/einheiten`, label: UNIT_CONVERTER_TEXT.title },
        ],
        view.value !== '',
      )
    }
    const view = calculatorView(guide, second, query)
    if (!view) return null
    return base(
      view,
      view.title,
      view.intro,
      'rechner',
      [calculatorsLink, { href: `${BLOOD_BASE}/rechner/${second}`, label: view.title }],
      view.fields.some((field) => field.value !== ''),
    )
  }
  if (second) return null
  const tool = BLOOD_TOOLS.find((entry) => entry.slug === first)
  if (tool) {
    const crumb = [{ href: `${BLOOD_BASE}/${tool.slug}`, label: tool.title }]
    const views: Record<string, () => BloodView> = {
      muster: () => patternsView(guide, query),
      vergleich: () => compareView(guide, query, system),
      panel: () => panelView(guide, query),
      checkliste: () => checklistView(guide, query),
      netzwerk: () => networkView(assets.compiled),
      hinweise: () => infoView(),
      grafiken: () => ({ view: 'figures', figures: [...FIGURE_IDS] }),
    }
    const build = views[tool.slug]
    if (!build) return null
    const sensitive = tool.slug === 'muster' && Object.keys(query).some((key) => key !== 'muster')
    return base(build(), tool.title, tool.text, tool.slug, crumb, sensitive)
  }
  const marker = guide.markers.find((entry) => entry.slug === first)
  if (marker) {
    const view = markerView(guide, marker, query, system, linker)
    return {
      ...base(
        view,
        marker.name,
        marker.metaDescription,
        '',
        [view.category, { href: `${BLOOD_BASE}/${marker.slug}`, label: marker.name }],
        view.gauge.value !== '',
      ),
      description: marker.metaDescription,
    }
  }
  const chapter = chapterView(guide, first, linker, image)
  if (chapter) {
    const source = guide.chapters.find((entry) => entry.slug === first)
    return {
      ...base(chapter, chapter.title, source?.metaDescription ?? '', '', [
        chapter.category,
        { href: `${BLOOD_BASE}/${chapter.slug}`, label: chapter.title },
      ]),
      description: source?.metaDescription ?? '',
    }
  }
  return null
}

export function buildBloodModel(
  snapshot: Snapshot,
  assets: BloodAssets,
  options: { origin: string; path: string; segments: string[]; query: Query },
): BloodPageModel | null {
  const settings = bloodSettings(snapshot)
  if (!settings.enabled) return null
  const system = unitSystemOf(options.query)
  const image: ImageResolver = (slot) => {
    const id = slot ? settings.images[slot] : null
    return id
      ? imageView(snapshot.media[id], id, '', '(min-width: 48rem) 40rem, calc(100vw - 2.5rem)', 640)
      : null
  }
  const resolved = resolvePage(assets, options.segments, options.query, settings, image, system)
  if (!resolved) return null
  const base = chrome(snapshot, options.origin, options.path)
  const guidesTitle = guidesSchema.parse(snapshot.settings.guides ?? {}).title || 'Guides'
  const crumbs = [{ href: `/${GUIDES_PATH}`, label: guidesTitle }, ...resolved.crumbs]
  const unitPage = resolved.page.view === 'marker' || resolved.page.view === 'compare'
  const title = base.title ? `${resolved.heading} · ${base.title}` : resolved.heading
  const ogFile = assets.compiled.og?.[options.segments.join('/')]
  return {
    ...base,
    ogImage: ogFile ? `${options.origin}${BLOOD_OG_BASE}/${ogFile}` : base.ogImage,
    kind: 'blood',
    title,
    description: resolved.description || base.description,
    indexable: base.indexable && !resolved.sensitive,
    sensitive: resolved.sensitive,
    basePath: BLOOD_BASE,
    heading: resolved.heading,
    intro: resolved.intro,
    crumbs,
    nav: NAV.map((entry) => ({
      href: entry.slug ? toolHref(entry.slug) : BLOOD_BASE,
      label: entry.label,
      current: entry.slug === resolved.section,
    })),
    unitSystem: system,
    unitToggle: unitPage
      ? {
          konventionell: href(options.path, { ...options.query, einheit: '' }),
          SI: href(options.path, { ...options.query, einheit: 'si' }),
        }
      : null,
    jsonLd: jsonLd(
      options.origin,
      base.canonical,
      resolved.heading,
      resolved.description,
      crumbs,
      resolved.page,
      assets.compiled.guide,
    ),
    legend: EVIDENCE_GRADES.map((grade) => ({ grade, text: EVIDENCE_LEGEND[grade] })),
    glossary: [],
    footerNote:
      'Bildungsinhalt, keine Diagnose und keine Therapieempfehlung. Eingegebene Werte bleiben im Browser.',
    page: resolved.page,
  }
}

export function buildGlossaryModel(
  snapshot: Snapshot,
  assets: BloodAssets,
  options: { origin: string; path: string },
): BloodPageModel {
  const { guide } = assets.compiled
  const base = chrome(snapshot, options.origin, options.path)
  const guidesTitle = guidesSchema.parse(snapshot.settings.guides ?? {}).title || 'Guides'
  const heading = 'Glossar'
  const intro = 'Fachbegriffe aus allen Guides, kurz und verständlich erklärt.'
  const crumbs = [
    { href: `/${GUIDES_PATH}`, label: guidesTitle },
    { href: GLOSSARY_BASE, label: heading },
  ]
  const page = glossaryView(guide)
  const ogFile = assets.compiled.og?.[GLOSSARY_PATH]
  return {
    ...base,
    ogImage: ogFile ? `${options.origin}${BLOOD_OG_BASE}/${ogFile}` : base.ogImage,
    kind: 'blood',
    title: base.title ? `${heading} · ${base.title}` : heading,
    description: intro,
    sensitive: false,
    basePath: BLOOD_BASE,
    heading,
    intro,
    crumbs,
    nav: [],
    unitSystem: 'konventionell',
    unitToggle: null,
    jsonLd: jsonLd(options.origin, base.canonical, heading, intro, crumbs, page, guide),
    legend: EVIDENCE_GRADES.map((grade) => ({ grade, text: EVIDENCE_LEGEND[grade] })),
    glossary: [],
    footerNote: 'Bildungsinhalt, keine Diagnose und keine Therapieempfehlung.',
    page,
  }
}

export function bloodEntry(snapshot: Snapshot, assets: BloodAssets | null) {
  const settings = bloodSettings(snapshot)
  if (!settings.enabled || !assets || assets.compiled.guide.markers.length === 0) return null
  return {
    href: BLOOD_BASE,
    title: settings.title || 'Blutwerte-Guide',
    intro:
      settings.intro ||
      'Laborwerte mechanistisch erklärt, mit Evidenzgraden, Präanalytik und Rechnern.',
  }
}

export function resolveBlood(
  event: H3Event,
  path: string,
  segments: string[],
  snapshot: Snapshot,
  origin: string,
  assets: BloodAssets | null,
): 'handled' | 'missing' | 'other' {
  if (segments[0] !== BLOOD_PATH) return 'other'
  if (!assets) return 'missing'
  const model = buildBloodModel(snapshot, assets, {
    origin,
    path,
    segments: segments.slice(1),
    query: readQuery(event),
  })
  if (!model) return 'missing'
  event.context.publicModel = model
  return 'handled'
}
