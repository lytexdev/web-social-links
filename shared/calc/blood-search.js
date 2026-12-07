export const SEARCH_WEIGHTS = {
  name: 10,
  abbreviation: 9,
  synonym: 7,
  english: 6,
  keyword: 5,
  category: 3,
  pitfall: 1,
}

export function normalizeSearch(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function tokenize(value) {
  return normalizeSearch(value).split(' ').filter(Boolean)
}

export function editDistance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  const rows = a.length + 1
  const cols = b.length + 1
  let previousPrevious = null
  let previous = Array.from({ length: cols }, (_, index) => index)
  for (let i = 1; i < rows; i++) {
    const current = [i]
    let best = current[0]
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
      if (previousPrevious && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, previousPrevious[j - 2] + 1)
      }
      current.push(value)
      if (value < best) best = value
    }
    if (best > limit) return limit + 1
    previousPrevious = previous
    previous = current
  }
  return previous[cols - 1]
}

function tolerance(term) {
  if (term.length >= 8) return 2
  if (term.length >= 4) return 1
  return 0
}

function termScore(term, words, phrase) {
  if (words.includes(term)) return 1
  if (words.some((word) => word.startsWith(term))) return term.length >= 2 ? 0.8 : 0
  if (term.length >= 3 && phrase.includes(term)) return 0.6
  const limit = tolerance(term)
  if (limit === 0) return 0
  for (const word of words) {
    const head = word.slice(0, term.length + 1)
    if (editDistance(term, word, limit) <= limit || editDistance(term, head, limit) <= limit) {
      return 0.45
    }
  }
  return 0
}

export function prepareEntry(entry) {
  return {
    ...entry,
    fields: entry.fields.map((field) => {
      const phrase = normalizeSearch(field.text)
      return { ...field, phrase, words: phrase.split(' ').filter(Boolean) }
    }),
  }
}

export function scoreEntry(entry, terms) {
  if (terms.length === 0) return null
  let total = 0
  let best = null
  for (const term of terms) {
    let termBest = 0
    let termField = null
    for (const field of entry.fields) {
      const score = termScore(term, field.words, field.phrase) * (SEARCH_WEIGHTS[field.kind] ?? 1)
      if (score > termBest) {
        termBest = score
        termField = field
      }
    }
    if (termBest === 0) return null
    total += termBest
    if (!best || termBest > best.score) best = { score: termBest, field: termField }
  }
  const whole = terms.join(' ')
  const exact = entry.fields.some(
    (field) => (field.kind === 'name' || field.kind === 'abbreviation') && field.phrase === whole,
  )
  return { score: total + (exact ? 20 : 0), match: best?.field ?? null }
}

export function searchEntries(prepared, query, limit = 50) {
  const terms = tokenize(query)
  if (terms.length === 0) return []
  const results = []
  for (const entry of prepared) {
    const scored = scoreEntry(entry, terms)
    if (scored) results.push({ entry, score: scored.score, match: scored.match })
  }
  results.sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title, 'de'))
  return results.slice(0, limit)
}

export function highlightRanges(text, query) {
  const terms = tokenize(query).filter((term) => term.length >= 2)
  if (terms.length === 0) return []
  const source = String(text)
  const lowered = source.toLowerCase()
  const ranges = []
  for (const term of terms) {
    const plain = term.replace(/ae/g, 'ä').replace(/oe/g, 'ö').replace(/ue/g, 'ü')
    for (const needle of new Set([term, plain])) {
      let index = lowered.indexOf(needle)
      while (index !== -1) {
        ranges.push([index, index + needle.length])
        index = lowered.indexOf(needle, index + needle.length)
      }
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const range of ranges) {
    const last = merged.at(-1)
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1])
    else merged.push([...range])
  }
  return merged
}
