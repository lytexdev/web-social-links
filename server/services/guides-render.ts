import type { H3Event } from 'h3'
import { sendRedirect } from 'h3'
import { BLOOD_PATH } from '../../shared/constants/blood-guide-text'
import { GLOSSARY_BASE, GLOSSARY_PATH, GUIDES_PATH } from '../../shared/constants/routing'
import { guidesSchema } from '../../shared/schemas/settings'
import type { IndexListModel } from '../../shared/types/public'
import {
  calculatorBase,
  calculatorSettings,
  enabledCalculators,
  resolveCalculators,
} from './calculators-render'
import {
  bloodEntry,
  buildGlossaryModel,
  resolveBlood,
  type BloodAssets,
} from './blood-guide-render'
import type { Snapshot } from './publish'
import { chrome } from './render'

type GuideEntry = IndexListModel['items'][number]

export function guideEntries(snapshot: Snapshot, blood: BloodAssets | null = null): GuideEntry[] {
  const entries: GuideEntry[] = []
  const bloodItem = bloodEntry(snapshot, blood)
  if (bloodItem) entries.push(bloodItem)
  if (enabledCalculators(snapshot).length > 0) {
    const calculators = calculatorSettings(snapshot)
    entries.push({
      href: calculatorBase(calculators.path),
      title: calculators.indexTitle,
      intro: calculators.indexIntro,
    })
  }
  if (blood && entries.length > 0 && blood.compiled.guide.glossary.length > 0) {
    entries.push({
      href: GLOSSARY_BASE,
      title: 'Glossar',
      intro: 'Fachbegriffe aus allen Guides, kurz und verständlich erklärt.',
    })
  }
  return entries
}

export function buildGuidesIndex(
  snapshot: Snapshot,
  options: { origin: string; path: string },
  blood: BloodAssets | null = null,
): IndexListModel | null {
  const items = guideEntries(snapshot, blood)
  if (items.length === 0) return null
  const settings = guidesSchema.parse(snapshot.settings.guides ?? {})
  const base = chrome(snapshot, options.origin, options.path)
  const heading = settings.title || 'Guides'
  return {
    ...base,
    kind: 'guides',
    title: base.title ? `${heading} · ${base.title}` : heading,
    description: settings.intro || base.description,
    heading,
    intro: settings.intro,
    back: { href: '/', label: base.text.home },
    items,
  }
}

function legacyTarget(event: H3Event, path: string, snapshot: Snapshot): string | null {
  const segments = path.split('/').filter(Boolean)
  if (enabledCalculators(snapshot).length === 0) return null
  if (segments[0] !== calculatorSettings(snapshot).path) return null
  const index = event.path.indexOf('?')
  const query = index >= 0 ? event.path.slice(index) : ''
  return `/${GUIDES_PATH}${path}${query}`
}

export function resolveGuides(
  event: H3Event,
  path: string,
  snapshot: Snapshot,
  origin: string,
  blood: BloodAssets | null = null,
): 'handled' | 'missing' | 'other' | Promise<void> {
  const legacy = legacyTarget(event, path, snapshot)
  if (legacy) return sendRedirect(event, legacy, 301)
  const segments = path.split('/').filter(Boolean)
  if (segments[0] !== GUIDES_PATH) return 'other'
  if (segments.length === 1) {
    const model = buildGuidesIndex(snapshot, { origin, path }, blood)
    if (!model) return 'missing'
    event.context.publicModel = model
    return 'handled'
  }
  if (segments[1] === BLOOD_PATH && segments[2] === GLOSSARY_PATH && segments.length === 3) {
    return sendRedirect(event, GLOSSARY_BASE, 301)
  }
  if (segments[1] === GLOSSARY_PATH) {
    const listed = guideEntries(snapshot, blood).some((entry) => entry.href === GLOSSARY_BASE)
    if (segments.length > 2 || !blood || !listed) return 'missing'
    event.context.publicModel = buildGlossaryModel(snapshot, blood, { origin, path })
    return 'handled'
  }
  const bloodResult = resolveBlood(event, path, segments.slice(1), snapshot, origin, blood)
  if (bloodResult !== 'other') return bloodResult
  const calculators = resolveCalculators(event, path, segments.slice(1), snapshot, origin)
  return calculators === 'other' ? 'missing' : calculators
}
