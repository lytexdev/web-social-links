import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parse } from 'yaml'
import type { z } from 'zod'
import { BLOOD_CALCULATORS } from '../../shared/calc/blood-calculators.js'
import { BLOOD_CONVERSIONS } from '../../shared/calc/blood-units.js'
import {
  CALCULATOR_IDS,
  CATEGORY_IDS,
  OUTCOME_SOURCE_TYPES,
  categorySchema,
  chapterSchema,
  RESERVED_GUIDE_SLUGS,
  checklistItemSchema,
  glossarySchema,
  indexEntrySchema,
  panelSchema,
  patternSchema,
  markerSchema,
  sourceSchema,
  type BloodGuide,
  type Category,
  type Chapter,
  type GlossaryEntry,
  type IndexEntry,
  type Marker,
  type MarkerInput,
  type Source,
  type Unit,
} from '../../shared/schemas/blood-guide.ts'

export interface Problem {
  file: string
  message: string
}

export interface OpenCheck {
  scope: string
  field: string
  note: string
}

export interface LoadResult {
  guide: BloodGuide
  problems: Problem[]
  checks: OpenCheck[]
}

interface Conversion {
  base: string
  molarMass: number | null
  sources: string[]
  units: Unit[]
  verify: string[]
}

const CONVERSIONS = BLOOD_CONVERSIONS as Record<string, Conversion>
const CALCULATORS = BLOOD_CALCULATORS as Record<
  string,
  { sources: string[]; markers: string[]; verify?: string[] }
>

function readYaml(file: string, problems: Problem[]): unknown {
  try {
    return parse(readFileSync(file, 'utf8'))
  } catch (error) {
    problems.push({ file, message: `yaml: ${(error as Error).message}` })
    return undefined
  }
}

function issues(file: string, error: z.ZodError, problems: Problem[]) {
  for (const issue of error.issues) {
    problems.push({ file, message: `${issue.path.join('.') || '(root)'}: ${issue.message}` })
  }
}

function parseList<T>(
  file: string,
  schema: z.ZodType<T>,
  problems: Problem[],
): Array<{ value: T; file: string }> {
  if (!existsSync(file)) {
    problems.push({ file, message: 'missing' })
    return []
  }
  const raw = readYaml(file, problems)
  if (raw === undefined) return []
  if (!Array.isArray(raw)) {
    problems.push({ file, message: 'expected a list' })
    return []
  }
  const result: Array<{ value: T; file: string }> = []
  raw.forEach((entry, index) => {
    const parsed = schema.safeParse(entry)
    if (parsed.success) result.push({ value: parsed.data, file: `${file}#${index}` })
    else issues(`${file}#${index}`, parsed.error, problems)
  })
  return result
}

function parseFolder<T extends { slug: string }>(
  folder: string,
  schema: z.ZodType<T>,
  problems: Problem[],
): Array<{ value: T; file: string }> {
  if (!existsSync(folder)) return []
  const result: Array<{ value: T; file: string }> = []
  for (const name of readdirSync(folder).sort()) {
    if (!name.endsWith('.yaml')) continue
    const file = join(folder, name)
    const raw = readYaml(file, problems)
    if (raw === undefined) continue
    const parsed = schema.safeParse(raw)
    if (!parsed.success) {
      issues(file, parsed.error, problems)
      continue
    }
    if (parsed.data.slug !== basename(name, '.yaml')) {
      problems.push({ file, message: `slug ${parsed.data.slug} does not match the file name` })
    }
    result.push({ value: parsed.data, file })
  }
  return result
}

function checkConversions(registry: Map<string, Source>, problems: Problem[], checks: OpenCheck[]) {
  for (const [key, table] of Object.entries(CONVERSIONS)) {
    const file = `shared/calc/blood-units.js#${key}`
    if (table.sources.length === 0 && table.verify.length === 0) {
      problems.push({ file, message: 'conversion needs a source or a verify note' })
    }
    for (const id of table.sources) {
      if (!registry.has(id)) problems.push({ file, message: `unknown source ${id}` })
    }
    const symbols = table.units.map((unit) => unit.symbol)
    if (new Set(symbols).size !== symbols.length) {
      problems.push({ file, message: 'duplicate unit symbol' })
    }
    const base = table.units.find((unit) => unit.symbol === table.base)
    if (!base) problems.push({ file, message: `base unit ${table.base} missing` })
    else if (base.factorToBase !== 1 && base.factorToBase !== null) {
      problems.push({ file, message: 'base unit needs factor 1' })
    }
    for (const note of table.verify)
      checks.push({ scope: `Umrechnung ${key}`, field: 'factor', note })
  }
}

function checkCalculators(
  registry: Map<string, Source>,
  planned: Set<string>,
  problems: Problem[],
  checks: OpenCheck[],
) {
  const declared = new Set<string>(CALCULATOR_IDS.filter((id) => id !== 'units'))
  for (const id of declared) {
    if (!CALCULATORS[id])
      problems.push({ file: 'shared/calc/blood-calculators.js', message: `missing ${id}` })
  }
  for (const [id, calculator] of Object.entries(CALCULATORS)) {
    const file = `shared/calc/blood-calculators.js#${id}`
    if (!declared.has(id)) problems.push({ file, message: 'not listed in CALCULATOR_IDS' })
    if (calculator.sources.length === 0 && (calculator.verify ?? []).length === 0) {
      problems.push({ file, message: 'calculator needs a source or a verify note' })
    }
    for (const source of calculator.sources) {
      if (!registry.has(source)) problems.push({ file, message: `unknown source ${source}` })
    }
    for (const slug of calculator.markers) {
      if (!planned.has(slug)) problems.push({ file, message: `unknown marker ${slug}` })
    }
    for (const note of calculator.verify ?? []) {
      checks.push({ scope: `Rechner ${id}`, field: 'formula', note })
    }
  }
}

function resolveUnits(marker: MarkerInput, file: string, problems: Problem[]): Unit[] {
  if (marker.units) return marker.units
  const table = marker.conversion ? CONVERSIONS[marker.conversion] : undefined
  if (!table) {
    problems.push({ file, message: `unknown conversion ${marker.conversion}` })
    return []
  }
  return table.units
}

function checkMarker(
  marker: MarkerInput,
  units: Unit[],
  file: string,
  context: {
    registry: Map<string, Source>
    slugs: Set<string>
    today: string
  },
  problems: Problem[],
) {
  const add = (message: string) => problems.push({ file, message })
  const symbols = new Set(units.map((unit) => unit.symbol))
  const own = new Set(marker.sources)
  for (const id of marker.sources) if (!context.registry.has(id)) add(`unknown source ${id}`)
  marker.ranges.forEach((range, index) => {
    if (!symbols.has(range.unit)) add(`ranges.${index}: unit ${range.unit} not offered`)
    for (const id of range.sourceIds) {
      if (!own.has(id)) add(`ranges.${index}: source ${id} not listed in sources`)
    }
    if (range.type === 'optimal' && (range.evidence === 'A' || range.evidence === 'B')) {
      const outcome = range.sourceIds.some((id) =>
        OUTCOME_SOURCE_TYPES.has(context.registry.get(id)?.type ?? ''),
      )
      if (!outcome)
        add(`ranges.${index}: optimal range graded ${range.evidence} without outcome data`)
    }
  })
  for (const slug of marker.clusterWith) {
    if (slug === marker.slug) add('clusterWith contains the marker itself')
    else if (!context.slugs.has(slug)) add(`clusterWith: unknown marker ${slug}`)
  }
  if (marker.lastReviewed > context.today) add('lastReviewed lies in the future')
}

function parseSources(folder: string, problems: Problem[]) {
  if (!existsSync(folder)) {
    problems.push({ file: folder, message: 'missing' })
    return []
  }
  return readdirSync(folder)
    .filter((name) => name.endsWith('.yaml'))
    .sort()
    .flatMap((name) => parseList(join(folder, name), sourceSchema, problems))
}

export function loadBloodGuide(
  dir: string,
  options: { today: string; partial?: boolean; glossary?: string },
): LoadResult {
  const problems: Problem[] = []
  const checks: OpenCheck[] = []

  const categoryEntries = parseList(join(dir, 'categories.yaml'), categorySchema, problems)
  const indexEntries = parseList(join(dir, 'index.yaml'), indexEntrySchema, problems)
  const sourceEntries = parseSources(join(dir, 'sources'), problems)
  const glossaryEntries = parseList(
    options.glossary ?? join(dir, '..', 'glossar.yaml'),
    glossarySchema,
    problems,
  )
  const patternEntries = parseList(join(dir, 'patterns.yaml'), patternSchema, problems)
  const panelEntries = parseList(join(dir, 'panels.yaml'), panelSchema, problems)
  const checklistEntries = parseList(join(dir, 'checklist.yaml'), checklistItemSchema, problems)
  const markerEntries = parseFolder(join(dir, 'markers'), markerSchema, problems)
  const chapterEntries = parseFolder(join(dir, 'chapters'), chapterSchema, problems)

  const categories: Category[] = categoryEntries.map((entry) => entry.value)
  const categoryIds = new Set(categories.map((category) => category.id))
  for (const id of CATEGORY_IDS) {
    if (!categoryIds.has(id)) problems.push({ file: 'categories.yaml', message: `missing ${id}` })
  }
  if (categoryIds.size !== categories.length) {
    problems.push({ file: 'categories.yaml', message: 'duplicate category' })
  }

  const registry = new Map<string, Source>()
  for (const { value, file } of sourceEntries) {
    if (registry.has(value.id)) problems.push({ file, message: `duplicate source ${value.id}` })
    registry.set(value.id, value)
  }

  const slugs = new Set<string>()
  for (const { value, file } of [...markerEntries, ...chapterEntries]) {
    if (slugs.has(value.slug)) problems.push({ file, message: `duplicate slug ${value.slug}` })
    slugs.add(value.slug)
  }
  const index: IndexEntry[] = indexEntries.map((entry) => entry.value)
  const planned = new Map<string, IndexEntry>()
  for (const entry of index) {
    if (planned.has(entry.slug)) {
      problems.push({ file: 'index.yaml', message: `duplicate slug ${entry.slug}` })
    }
    planned.set(entry.slug, entry)
    if (RESERVED_GUIDE_SLUGS.has(entry.slug)) {
      problems.push({ file: 'index.yaml', message: `${entry.slug} is reserved for a guide page` })
    }
  }
  const markerSlugs = new Set(
    index.filter((entry) => entry.kind === 'marker').map((entry) => entry.slug),
  )
  const written = new Map<string, { kind: 'marker' | 'chapter'; category: string }>()
  for (const { value } of markerEntries)
    written.set(value.slug, { kind: 'marker', category: value.category })
  for (const { value } of chapterEntries)
    written.set(value.slug, { kind: 'chapter', category: value.category })
  for (const [slug, entry] of written) {
    const plan = planned.get(slug)
    if (!plan) problems.push({ file: 'index.yaml', message: `${slug} is not listed` })
    else if (plan.kind !== entry.kind || plan.category !== entry.category) {
      problems.push({ file: 'index.yaml', message: `${slug} differs in kind or category` })
    }
  }
  if (!options.partial) {
    for (const entry of index) {
      if (!written.has(entry.slug)) {
        problems.push({ file: 'index.yaml', message: `${entry.slug} has no content file` })
      }
    }
    for (const { value, file } of [...markerEntries, ...chapterEntries]) {
      if (!value.tldr) problems.push({ file, message: 'tldr is missing' })
    }
  }

  checkConversions(registry, problems, checks)
  checkCalculators(registry, markerSlugs, problems, checks)

  const markers: Marker[] = markerEntries.map(({ value, file }) => {
    const units = resolveUnits(value, file, problems)
    checkMarker(
      value,
      units,
      file,
      { registry, slugs: markerSlugs, today: options.today },
      problems,
    )
    for (const entry of value.verify) checks.push({ scope: value.name, ...entry })
    const { conversion, units: _inline, ...rest } = value
    return { ...rest, conversion: conversion ?? null, units }
  })

  const chapters: Chapter[] = chapterEntries.map(({ value, file }) => {
    for (const slug of value.markers) {
      if (!markerSlugs.has(slug))
        problems.push({ file, message: `markers: unknown marker ${slug}` })
    }
    for (const id of value.sources) {
      if (!registry.has(id)) problems.push({ file, message: `unknown source ${id}` })
    }
    if (value.lastReviewed > options.today) {
      problems.push({ file, message: 'lastReviewed lies in the future' })
    }
    for (const entry of value.verify) checks.push({ scope: value.title, ...entry })
    return value
  })

  const known = new Set([...planned.keys(), ...glossaryEntries.map((entry) => entry.value.slug)])
  const glossary: GlossaryEntry[] = glossaryEntries.map(({ value, file }) => {
    for (const slug of value.related) {
      if (!known.has(slug)) problems.push({ file, message: `related: unknown entry ${slug}` })
    }
    return value
  })
  const checkRefs = (file: string, slugsUsed: string[], sources: string[]) => {
    for (const slug of slugsUsed) {
      if (!markerSlugs.has(slug)) problems.push({ file, message: `unknown marker ${slug}` })
    }
    for (const id of sources) {
      if (!registry.has(id)) problems.push({ file, message: `unknown source ${id}` })
    }
  }
  const patterns = patternEntries.map(({ value, file }) => {
    checkRefs(
      file,
      [...value.axes.map((axis) => axis.marker), ...value.rows.flatMap((row) => row.next)],
      value.sources,
    )
    for (const entry of value.verify) checks.push({ scope: `Muster ${value.title}`, ...entry })
    return value
  })
  const panels = panelEntries.map(({ value, file }) => {
    checkRefs(file, value.markers, value.sources)
    for (const entry of value.verify) checks.push({ scope: `Panel ${value.title}`, ...entry })
    return value
  })
  const checklist = checklistEntries.map(({ value, file }) => {
    checkRefs(file, value.markers, value.sources)
    for (const entry of value.verify) checks.push({ scope: `Checkliste ${value.id}`, ...entry })
    return value
  })
  const order = new Map(index.map((entry, position) => [entry.slug, position]))
  markers.sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0))
  chapters.sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0))

  return {
    guide: {
      categories,
      index,
      markers,
      chapters,
      sources: [...registry.values()],
      glossary,
      patterns,
      panels,
      checklist,
    },
    problems,
    checks,
  }
}

export function renderVerifyList(checks: OpenCheck[]): string {
  const lines = [
    '# Offene Prüfpunkte',
    '',
    'Diese Datei wird von `scripts/build-blood-guide.ts` erzeugt. Sie listet jede Angabe im Blutwerte-Guide, die noch gegen eine Primärquelle geprüft werden muss.',
    '',
  ]
  if (checks.length === 0) return [...lines, 'Keine offenen Prüfpunkte.', ''].join('\n')
  const scopes = [...new Set(checks.map((check) => check.scope))].sort((a, b) =>
    a.localeCompare(b, 'de'),
  )
  for (const scope of scopes) {
    lines.push(`## ${scope}`, '')
    for (const check of checks.filter((entry) => entry.scope === scope)) {
      lines.push(`- \`${check.field}\`: ${check.note}`)
    }
    lines.push('')
  }
  return lines.join('\n')
}
