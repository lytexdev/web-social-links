import { BLOOD_CALCULATOR_TEXT, BLOOD_TOOLS } from '../../shared/constants/blood-guide-text.ts'
import type { BloodGuide } from '../../shared/schemas/blood-guide.ts'
import type { Network, SearchEntry } from '../../shared/types/blood-guide.ts'

export function buildSearchIndex(guide: BloodGuide, base: string): SearchEntry[] {
  const categoryTitle = new Map(guide.categories.map((category) => [category.id, category.title]))
  const categoryKeywords = new Map(
    guide.categories.map((category) => [category.id, category.keywords]),
  )
  const entries: SearchEntry[] = []
  for (const marker of guide.markers) {
    entries.push({
      id: marker.slug,
      kind: 'marker',
      title: marker.name,
      href: `${base}/${marker.slug}`,
      category: marker.category,
      categoryTitle: categoryTitle.get(marker.category) ?? '',
      detail: marker.abbreviations.join(', '),
      fields: [
        { kind: 'name', text: marker.name },
        ...marker.abbreviations.map((text) => ({ kind: 'abbreviation', text })),
        ...marker.synonyms.map((text) => ({ kind: 'synonym', text })),
        { kind: 'english', text: marker.englishName },
        { kind: 'category', text: categoryTitle.get(marker.category) ?? '' },
        ...(categoryKeywords.get(marker.category) ?? []).map((text) => ({
          kind: 'category',
          text,
        })),
        ...marker.pitfalls.map((text) => ({ kind: 'pitfall', text })),
      ],
    })
  }
  for (const chapter of guide.chapters) {
    entries.push({
      id: chapter.slug,
      kind: 'chapter',
      title: chapter.title,
      href: `${base}/${chapter.slug}`,
      category: chapter.category,
      categoryTitle: categoryTitle.get(chapter.category) ?? '',
      detail: 'Kapitel',
      fields: [
        { kind: 'name', text: chapter.title },
        ...chapter.keywords.map((text) => ({ kind: 'keyword', text })),
        { kind: 'category', text: categoryTitle.get(chapter.category) ?? '' },
      ],
    })
  }
  for (const category of guide.categories) {
    entries.push({
      id: `kategorie-${category.id}`,
      kind: 'category',
      title: category.title,
      href: `${base}?kategorie=${category.id}`,
      category: category.id,
      categoryTitle: category.title,
      detail: 'Kategorie',
      fields: [
        { kind: 'name', text: category.title },
        ...category.keywords.map((text) => ({ kind: 'keyword', text })),
      ],
    })
  }
  for (const [id, text] of Object.entries(BLOOD_CALCULATOR_TEXT)) {
    entries.push({
      id: `rechner-${id}`,
      kind: 'calculator',
      title: text.title,
      href: `${base}/rechner/${id}`,
      category: 'rechner',
      categoryTitle: 'Rechner',
      detail: 'Rechner',
      fields: [
        { kind: 'name', text: text.title },
        { kind: 'keyword', text: 'Rechner' },
        { kind: 'keyword', text: 'berechnen' },
      ],
    })
  }
  entries.push({
    id: 'rechner-einheiten',
    kind: 'calculator',
    title: 'Einheitenumrechner',
    href: `${base}/rechner/einheiten`,
    category: 'rechner',
    categoryTitle: 'Rechner',
    detail: 'Rechner',
    fields: [
      { kind: 'name', text: 'Einheitenumrechner' },
      { kind: 'keyword', text: 'Einheiten umrechnen' },
      { kind: 'keyword', text: 'mg/dl mmol/l SI-Einheit' },
    ],
  })
  for (const tool of BLOOD_TOOLS) {
    entries.push({
      id: `tool-${tool.slug}`,
      kind: 'tool',
      title: tool.title,
      href: `${base}/${tool.slug}`,
      category: 'werkzeuge',
      categoryTitle: 'Werkzeuge',
      detail: tool.text,
      fields: [
        { kind: 'name', text: tool.title },
        { kind: 'keyword', text: tool.text },
      ],
    })
  }
  for (const term of guide.glossary) {
    entries.push({
      id: `glossar-${term.slug}`,
      kind: 'glossary',
      title: term.term,
      href: `${base}/glossar#${term.slug}`,
      category: 'glossar',
      categoryTitle: 'Glossar',
      detail: 'Glossar',
      fields: [{ kind: 'keyword', text: term.term }],
    })
  }
  return entries
}

function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function layoutNetwork(guide: BloodGuide, width = 960, height = 720): Network {
  const random = seeded(20261207)
  const categories = guide.categories.map((category) => category.id)
  const nodes = guide.markers.map((marker) => {
    const sector = categories.indexOf(marker.category)
    const angle = (sector / categories.length) * Math.PI * 2
    return {
      slug: marker.slug,
      title: marker.abbreviations[0] ?? marker.name,
      category: marker.category,
      x: width / 2 + Math.cos(angle) * width * 0.3 + (random() - 0.5) * 40,
      y: height / 2 + Math.sin(angle) * height * 0.3 + (random() - 0.5) * 40,
      vx: 0,
      vy: 0,
    }
  })
  const position = new Map(nodes.map((node, index) => [node.slug, index]))
  const seen = new Set<string>()
  const edges: Array<[string, string]> = []
  for (const marker of guide.markers) {
    for (const other of marker.clusterWith) {
      if (!position.has(other)) continue
      const key = [marker.slug, other].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)
      edges.push([marker.slug, other])
    }
  }
  const iterations = 400
  for (let step = 0; step < iterations; step++) {
    const cooling = 1 - step / iterations
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        if (!a || !b) continue
        let dx = a.x - b.x
        let dy = a.y - b.y
        let distance = Math.hypot(dx, dy)
        if (distance < 0.01) {
          dx = random() - 0.5
          dy = random() - 0.5
          distance = 0.5
        }
        const force = 1800 / (distance * distance)
        a.vx += (dx / distance) * force
        a.vy += (dy / distance) * force
        b.vx -= (dx / distance) * force
        b.vy -= (dy / distance) * force
      }
    }
    for (const [from, to] of edges) {
      const a = nodes[position.get(from) ?? -1]
      const b = nodes[position.get(to) ?? -1]
      if (!a || !b) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distance = Math.max(1, Math.hypot(dx, dy))
      const force = (distance - 70) * 0.02
      a.vx += (dx / distance) * force
      a.vy += (dy / distance) * force
      b.vx -= (dx / distance) * force
      b.vy -= (dy / distance) * force
    }
    for (const node of nodes) {
      const sector = categories.indexOf(node.category)
      const angle = (sector / categories.length) * Math.PI * 2
      const homeX = width / 2 + Math.cos(angle) * width * 0.28
      const homeY = height / 2 + Math.sin(angle) * height * 0.28
      node.vx += (homeX - node.x) * 0.01
      node.vy += (homeY - node.y) * 0.01
      node.x += Math.max(-12, Math.min(12, node.vx)) * cooling
      node.y += Math.max(-12, Math.min(12, node.vy)) * cooling
      node.x = Math.max(30, Math.min(width - 30, node.x))
      node.y = Math.max(24, Math.min(height - 24, node.y))
      node.vx *= 0.6
      node.vy *= 0.6
    }
  }
  return {
    width,
    height,
    nodes: nodes.map(({ slug, title, category, x, y }) => ({
      slug,
      title,
      category,
      x: Math.round(x),
      y: Math.round(y),
    })),
    edges,
  }
}
