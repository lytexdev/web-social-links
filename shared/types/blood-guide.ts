import type { BloodGuide, EvidenceGrade, FigureId, Range, Unit } from '../schemas/blood-guide'
import type { ChromeModel, ImageView } from './public'

export interface SearchField {
  kind: string
  text: string
}

export interface SearchEntry {
  id: string
  kind: 'marker' | 'chapter' | 'category' | 'calculator' | 'tool' | 'glossary'
  title: string
  href: string
  category: string
  categoryTitle: string
  detail: string
  fields: SearchField[]
}

export interface NetworkNode {
  slug: string
  title: string
  category: string
  x: number
  y: number
}

export interface Network {
  width: number
  height: number
  nodes: NetworkNode[]
  edges: Array<[string, string]>
}

export interface CompiledGuide {
  guide: BloodGuide
  search: SearchEntry[]
  network: Network
  og?: Record<string, string>
}

export interface BloodLink {
  href: string
  label: string
  detail?: string
}

export interface BloodSourceView {
  number: number
  id: string
  citation: string
  type: string
  doi: string | null
  pmid: string | null
  url: string | null
}

export interface BloodRangeView {
  type: Range['type']
  typeLabel: string
  label: string
  who: string
  low: number | null
  high: number | null
  unit: string
  display: string
  evidence: EvidenceGrade
  basis: string | null
  sources: number[]
}

export interface GaugeBand {
  type: string
  label: string
  evidence: string
  low: number | null
  high: number | null
  from: number
  to: number
  position: 'below' | 'inside' | 'above' | null
}

export interface GaugeView {
  value: string
  unit: string
  units: string[]
  sex: string
  age: string
  phase: string
  phases: Array<{ value: string; label: string }>
  bands: GaugeBand[]
  marker: number | null
  minLabel: string
  maxLabel: string
  statements: string[]
  missing: boolean
}

export interface TocEntry {
  id: string
  label: string
  expert?: boolean
}

export interface BloodMarkerView {
  view: 'marker'
  slug: string
  name: string
  tldr: string[]
  abbreviations: string[]
  synonyms: string[]
  englishName: string
  category: BloodLink
  matrix: string
  tube: string | null
  evidence: EvidenceGrade
  evidenceText: string
  lastReviewed: string
  lastReviewedIso: string
  units: Unit[]
  displayUnit: string
  rangesRaw: Range[]
  ranges: BloodRangeView[]
  html: {
    summary: string
    physiology: string
    mechanism: string
    halfLife: string
    pedTrt: string
    evidenceSummary: string
  }
  causes: Array<{
    direction: 'high' | 'low'
    title: string
    items: Array<{ text: string; mechanism: string; frequency: string }>
  }>
  preanalytics: {
    fasting: string
    timeOfDay: string
    trainingPause: string
    interferences: string[]
  }
  confounders: string[]
  pitfalls: string[]
  capillary: {
    fingerprick: { value: string; label: string }
    tasso: { value: string; label: string }
    note: string
  }
  cluster: BloodLink[]
  calculators: BloodLink[]
  figures: FigureId[]
  faq: Array<{ question: string; answer: string }>
  sources: BloodSourceView[]
  toc: TocEntry[]
  gauge: GaugeView
  tags: Array<{ value: string; label: string }>
}

export interface BloodChapterView {
  view: 'chapter'
  slug: string
  title: string
  tldr: string[]
  category: BloodLink
  summary: string
  sections: Array<{ id: string; title: string; html: string; image: ImageView | null }>
  markers: Array<BloodLink & { evidence: EvidenceGrade }>
  figures: FigureId[]
  sources: BloodSourceView[]
  toc: TocEntry[]
  lastReviewed: string
  lastReviewedIso: string
  evidence: EvidenceGrade | null
}

export interface FilterOption {
  value: string
  label: string
  href: string
  active: boolean
  count: number
}

export interface FilterGroup {
  key: string
  label: string
  options: FilterOption[]
}

export interface IndexItem {
  slug: string
  kind: 'marker' | 'chapter'
  href: string
  name: string
  detail: string
  evidence: EvidenceGrade | null
  matrix: string
  fasting: string
  capillary: string
  tags: string[]
  category: string
}

export interface BloodIndexView {
  view: 'index'
  query: Record<string, string>
  filters: FilterGroup[]
  categories: Array<{
    id: string
    title: string
    summary: string
    icon: string
    count: number
    href: string
  }>
  groups: Array<{ id: string; title: string; items: IndexItem[] }>
  methods: BloodLink[]
  tools: BloodLink[]
  total: number
  shown: number
  resetHref: string | null
  searchActive: boolean
}

export interface CalculatorFieldView {
  key: string
  label: string
  hint: string | null
  units: string[]
  unit: string
  value: string
}

export interface CalculatorView {
  view: 'calculator'
  id: string
  title: string
  intro: string
  formula: string[]
  fields: CalculatorFieldView[]
  selects: Array<{
    key: string
    label: string
    value: string
    options: Array<{ value: string; label: string }>
  }>
  outputs: Array<{
    key: string
    label: string
    unit: string
    value: string
    when: string | null
    hidden: boolean
  }>
  notes: Array<{ text: string; when: string | null; hidden: boolean }>
  ready: boolean
  sources: BloodSourceView[]
  markers: BloodLink[]
  digits: Record<string, number>
}

export interface CalculatorIndexView {
  view: 'calculators'
  items: BloodLink[]
}

export interface ConverterView {
  view: 'converter'
  analytes: Array<{ value: string; label: string; units: string[] }>
  analyte: string
  value: string
  from: string
  results: Array<{ unit: string; value: string }>
  note: string | null
  approximate: string | null
  sources: BloodSourceView[]
}

export interface PatternView {
  slug: string
  title: string
  intro: string
  axes: Array<{ key: string; label: string; marker: BloodLink; value: string }>
  rows: Array<{
    when: Record<string, string>
    label: string
    interpretation: string
    evidence: EvidenceGrade
    next: BloodLink[]
    match: boolean
  }>
  sources: BloodSourceView[]
}

export interface PatternsView {
  view: 'patterns'
  patterns: PatternView[]
  active: string
}

export interface CompareView {
  view: 'compare'
  options: Array<{ value: string; label: string }>
  selected: string[]
  columns: Array<{
    slug: string
    href: string
    name: string
    evidence: EvidenceGrade
    rows: Array<{ label: string; html: string }>
  }>
  presets: BloodLink[]
}

export interface PanelMarkerView {
  slug: string
  href: string
  name: string
  matrix: string
  fasting: string
  fastingValue: string
  timeOfDay: string
  trainingPause: string
  fingerprick: string
  tasso: string
}

export interface PanelView {
  view: 'panel'
  panels: Array<{ slug: string; title: string; intro: string; href: string; active: boolean }>
  active: {
    slug: string
    title: string
    intro: string
    notes: string[]
    markers: PanelMarkerView[]
    summary: string[]
    sources: BloodSourceView[]
  } | null
}

export interface ChecklistView {
  view: 'checklist'
  items: Array<{ id: string; text: string; detail: string; markers: BloodLink[] }>
  panel: { title: string; items: Array<{ id: string; text: string; marker: BloodLink }> } | null
  panels: Array<{ slug: string; title: string; href: string; active: boolean }>
}

export interface NetworkView {
  view: 'network'
  width: number
  height: number
  nodes: Array<{
    slug: string
    title: string
    name: string
    category: string
    x: number
    y: number
    href: string
    neighbors: string[]
    tldr: string
    categoryTitle: string
  }>
  edges: Array<{ from: string; to: string; x1: number; y1: number; x2: number; y2: number }>
  categories: Array<{ id: string; title: string; index: number }>
  list: Array<{ slug: string; href: string; name: string; neighbors: BloodLink[] }>
}

export interface GlossaryView {
  view: 'glossary'
  terms: Array<{ slug: string; term: string; html: string; related: BloodLink[] }>
}

export interface FiguresView {
  view: 'figures'
  figures: FigureId[]
}

export interface InfoView {
  view: 'info'
  sections: Array<{ id: string; title: string; html: string }>
}

export type BloodView =
  | BloodIndexView
  | BloodMarkerView
  | BloodChapterView
  | CalculatorIndexView
  | CalculatorView
  | ConverterView
  | PatternsView
  | CompareView
  | PanelView
  | ChecklistView
  | NetworkView
  | GlossaryView
  | InfoView
  | FiguresView

export interface BloodPageModel extends ChromeModel {
  kind: 'blood'
  sensitive: boolean
  basePath: string
  heading: string
  intro: string
  crumbs: BloodLink[]
  nav: Array<BloodLink & { current: boolean }>
  unitSystem: 'konventionell' | 'SI'
  unitToggle: { konventionell: string; SI: string } | null
  jsonLd: string
  legend: Array<{ grade: EvidenceGrade; text: string }>
  glossary: Array<{ slug: string; term: string; definition: string }>
  footerNote: string
  page: BloodView
}
