import { iconSvgs } from './icons'
import { renderReferenceBlock } from './markdown'
import type { BloodGuide, Marker, Source } from '../../shared/schemas/blood-guide'
import type { BloodSourceView, CompiledGuide } from '../../shared/types/blood-guide'

let compiled: CompiledGuide | null = null

export async function loadCompiledGuide(): Promise<CompiledGuide | null> {
  if (compiled) return compiled
  const stored = await useStorage('assets:server').getItem<CompiledGuide>('guides:blutwerte.json')
  if (!stored || !stored.guide) return null
  compiled = stored
  return compiled
}

export function setCompiledGuide(value: CompiledGuide | null): void {
  compiled = value
  assetsCache = null
}

export function findMarker(guide: BloodGuide, slug: string): Marker | undefined {
  return guide.markers.find((marker) => marker.slug === slug)
}

export class SourceList {
  private readonly order: string[] = []
  constructor(private readonly registry: Map<string, Source>) {}

  number(id: string): number {
    let index = this.order.indexOf(id)
    if (index === -1) {
      this.order.push(id)
      index = this.order.length - 1
    }
    return index + 1
  }

  views(): BloodSourceView[] {
    return this.order.flatMap((id, index) => {
      const source = this.registry.get(id)
      if (!source) return []
      return [
        {
          number: index + 1,
          id,
          citation: source.citation,
          type: source.type,
          doi: source.doi ?? null,
          pmid: source.pmid ?? null,
          url: source.url ?? null,
        },
      ]
    })
  }
}

export function sourceRegistry(guide: BloodGuide): Map<string, Source> {
  return new Map(guide.sources.map((source) => [source.id, source]))
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export interface GlossaryLinker {
  link(html: string): string
}

export function glossaryLinker(guide: BloodGuide, base: string): GlossaryLinker {
  const used = new Set<string>()
  const terms = [...guide.glossary].sort((a, b) => b.term.length - a.term.length)
  const patterns = terms.map((term) => ({
    term,
    regex: new RegExp(`(^|[^\\p{L}\\p{N}])(${escapeRegExp(term.term)})(?=[^\\p{L}\\p{N}]|$)`, 'iu'),
  }))
  return {
    link(html: string): string {
      if (patterns.length === 0) return html
      const parts = html.split(/(<[^>]+>)/)
      let insideLink = 0
      return parts
        .map((part) => {
          if (part.startsWith('<')) {
            if (/^<a[\s>]/i.test(part)) insideLink++
            else if (/^<\/a>/i.test(part)) insideLink = Math.max(0, insideLink - 1)
            return part
          }
          if (insideLink > 0 || part.trim() === '') return part
          let text = part
          for (const { term, regex } of patterns) {
            if (used.has(term.slug)) continue
            const match = regex.exec(text)
            if (!match) continue
            used.add(term.slug)
            const start = match.index + (match[1]?.length ?? 0)
            const word = match[2] ?? ''
            const card = `<span class="b-term"><a class="b-term-link" href="${base}/glossar#${term.slug}" aria-describedby="term-${term.slug}">${word}</a><span class="b-term-card" role="tooltip" id="term-${term.slug}">${escapeHtml(term.definition)}</span></span>`
            text = `${text.slice(0, start)}\u0000${used.size}\u0000${text.slice(start + word.length)}`
            text = text.replace(`\u0000${used.size}\u0000`, card)
          }
          return text
        })
        .join('')
    },
  }
}

export function renderProse(source: string | undefined, linker?: GlossaryLinker): string {
  if (!source) return ''
  const html = renderReferenceBlock(source)
  return linker ? linker.link(html) : html
}

export function formatReviewDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  return `${day}.${month}.${year}`
}

let assetsCache: { compiled: CompiledGuide; icons: Record<string, string> } | null = null

export async function loadBloodAssets(): Promise<{
  compiled: CompiledGuide
  icons: Record<string, string>
} | null> {
  if (assetsCache) return assetsCache
  const guide = await loadCompiledGuide()
  if (!guide) return null
  const icons = await iconSvgs(guide.guide.categories.map((category) => `tabler:${category.icon}`))
  assetsCache = { compiled: guide, icons }
  return assetsCache
}
