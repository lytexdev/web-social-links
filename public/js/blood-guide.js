import { computeBloodCalculator } from './calc/blood-calculators.js'
import { describeGauge, formatBloodNumber } from './calc/blood-format.js'
import { evaluateGauge } from './calc/blood-gauge.js'
import { highlightRanges, prepareEntry, searchEntries } from './calc/blood-search.js'
import { BLOOD_CONVERSIONS, convertWithUnits } from './calc/blood-units.js'

const root = document.querySelector('[data-blood]')
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const store = {
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : fallback
    } catch {
      return fallback
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      return
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key)
    } catch {
      return
    }
  },
}

const HASH_PREFIX = '#v:'

function readHash() {
  if (!location.hash.startsWith(HASH_PREFIX)) return null
  return new URLSearchParams(location.hash.slice(HASH_PREFIX.length))
}

function writeHash(params) {
  const text = params.toString()
  if (!text && !location.hash.startsWith(HASH_PREFIX)) return
  const url = `${location.pathname}${location.search}${text ? HASH_PREFIX + text : ''}`
  history.replaceState(null, '', url)
}

function stripQuery(keys) {
  const params = new URLSearchParams(location.search)
  let changed = false
  for (const key of keys) {
    if (params.has(key)) {
      params.delete(key)
      changed = true
    }
  }
  if (!changed) return
  const search = params.toString()
  history.replaceState(null, '', `${location.pathname}${search ? `?${search}` : ''}${location.hash}`)
}

function formEntries(form) {
  const entries = {}
  for (const [name, value] of new FormData(form).entries()) entries[name] = String(value)
  return entries
}

function fillForm(form, params) {
  for (const [name, value] of params.entries()) {
    const fields = form.querySelectorAll(`[name="${CSS.escape(name)}"]`)
    for (const field of fields) {
      if (field.type === 'radio') field.checked = field.value === value
      else if (field.type !== 'hidden') field.value = value
    }
  }
}

function syncHash(form, sensitive) {
  const entries = formEntries(form)
  const params = new URLSearchParams()
  for (const key of sensitive) if (entries[key]) params.set(key, entries[key])
  for (const [key, value] of Object.entries(entries)) {
    if (!sensitive.includes(key) && value && params.has(sensitive[0] ?? '')) params.set(key, value)
  }
  writeHash(params)
}

function debounce(fn, wait) {
  let timer = 0
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
}

function initUnits() {
  const links = document.querySelectorAll('[data-unit-choice]')
  if (links.length === 0 || !root) return
  for (const link of links) {
    link.addEventListener('click', () => store.write('blood-units', link.dataset.unitChoice))
  }
  const preferred = store.read('blood-units', null)
  const current = root.dataset.unitSystem
  const explicit = new URLSearchParams(location.search).has('einheit')
  if (preferred && preferred !== current && !explicit) {
    const target = [...links].find((link) => link.dataset.unitChoice === preferred)
    if (target) location.replace(target.href + location.hash)
  }
}

function initSearch() {
  const input = document.querySelector('[data-b-search]')
  const list = document.querySelector('[data-b-suggest]')
  const status = document.querySelector('[data-b-suggest-status]')
  if (!input || !list) return
  let prepared = null
  let loading = null
  let active = -1
  let results = []
  const load = () => {
    loading ??= fetch('/js/guide/search.json')
      .then((response) => (response.ok ? response.json() : []))
      .then((entries) => {
        prepared = entries.map((entry) => prepareEntry(entry))
      })
      .catch(() => {
        prepared = []
      })
    return loading
  }
  const highlight = (text, query) => {
    const fragment = document.createDocumentFragment()
    let position = 0
    for (const [start, end] of highlightRanges(text, query)) {
      if (start > position) fragment.append(text.slice(position, start))
      const mark = document.createElement('mark')
      mark.textContent = text.slice(start, end)
      fragment.append(mark)
      position = end
    }
    fragment.append(text.slice(position))
    return fragment
  }
  const close = () => {
    list.hidden = true
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
    active = -1
  }
  const select = (index) => {
    const items = list.querySelectorAll('[role="option"]')
    items.forEach((item, position) => item.setAttribute('aria-selected', String(position === index)))
    active = index
    const item = items[index]
    if (item) {
      input.setAttribute('aria-activedescendant', item.id)
      item.scrollIntoView({ block: 'nearest' })
    } else input.removeAttribute('aria-activedescendant')
  }
  const render = () => {
    const query = input.value.trim()
    list.replaceChildren()
    if (!prepared || query.length < 2) {
      close()
      if (status) status.textContent = ''
      return
    }
    results = searchEntries(prepared, query, 8)
    results.forEach((result, index) => {
      const item = document.createElement('li')
      item.id = `b-option-${index}`
      item.setAttribute('role', 'option')
      item.setAttribute('aria-selected', 'false')
      const link = document.createElement('a')
      link.href = result.entry.href
      link.tabIndex = -1
      const title = document.createElement('span')
      title.append(highlight(result.entry.title, query))
      const meta = document.createElement('small')
      const match = result.match && result.match.kind !== 'name' ? result.match.text : ''
      meta.textContent = [result.entry.categoryTitle, result.entry.detail, match]
        .filter(Boolean)
        .filter((value, position, all) => all.indexOf(value) === position)
        .join(' · ')
      link.append(title, meta)
      item.append(link)
      list.append(item)
    })
    list.hidden = results.length === 0
    input.setAttribute('aria-expanded', String(results.length > 0))
    active = -1
    if (status) {
      status.textContent =
        results.length === 0
          ? 'Keine Vorschläge'
          : `${results.length} ${results.length === 1 ? 'Vorschlag' : 'Vorschläge'}`
    }
  }
  input.setAttribute('role', 'combobox')
  input.setAttribute('aria-expanded', 'false')
  input.addEventListener('focus', load, { once: true })
  input.addEventListener(
    'input',
    debounce(() => load().then(render), 80),
  )
  input.addEventListener('keydown', (event) => {
    const count = list.querySelectorAll('[role="option"]').length
    if (event.key === 'ArrowDown' && count > 0) {
      event.preventDefault()
      list.hidden = false
      select((active + 1) % count)
    } else if (event.key === 'ArrowUp' && count > 0) {
      event.preventDefault()
      select(active <= 0 ? count - 1 : active - 1)
    } else if (event.key === 'Enter' && active >= 0 && results[active]) {
      event.preventDefault()
      location.href = results[active].entry.href
    } else if (event.key === 'Escape') {
      close()
    }
  })
  input.addEventListener('blur', () => setTimeout(close, 150))
}

function initBookmarks() {
  const key = 'blood-bookmarks'
  const button = document.querySelector('[data-b-bookmark]')
  if (button) {
    const slug = button.dataset.bBookmark
    const name = button.dataset.bBookmarkName
    const paint = () => {
      const saved = store.read(key, []).some((entry) => entry.slug === slug)
      button.setAttribute('aria-pressed', String(saved))
      button.textContent = saved ? 'Gemerkt, entfernen' : 'Merken'
    }
    button.hidden = false
    paint()
    button.addEventListener('click', () => {
      const list = store.read(key, [])
      const next = list.some((entry) => entry.slug === slug)
        ? list.filter((entry) => entry.slug !== slug)
        : [...list, { slug, name }].slice(-30)
      if (next.length === 0) store.remove(key)
      else store.write(key, next)
      paint()
    })
  }
  const section = document.querySelector('[data-b-bookmarks]')
  const target = document.querySelector('[data-b-bookmark-list]')
  const clear = document.querySelector('[data-b-bookmarks-clear]')
  if (!section || !target || !root) return
  const base = root.querySelector('.b-search')?.getAttribute('action') ?? ''
  const paint = () => {
    const list = store.read(key, [])
    target.replaceChildren(
      ...list.map((entry) => {
        const item = document.createElement('li')
        const link = document.createElement('a')
        link.className = 'r-chip'
        link.href = `${base}/${encodeURIComponent(entry.slug)}`
        link.textContent = entry.name
        item.append(link)
        return item
      }),
    )
    section.hidden = list.length === 0
  }
  paint()
  clear?.addEventListener('click', () => {
    store.remove(key)
    paint()
  })
}

function initGauge() {
  const section = document.querySelector('[data-b-gauge]')
  const form = document.querySelector('[data-b-gauge-form]')
  if (!section || !form) return
  const data = JSON.parse(section.getAttribute('data-b-gauge') || '{}')
  const chart = section.querySelector('[data-b-gauge-chart]')
  const text = section.querySelector('[data-b-gauge-text]')
  const clear = section.querySelector('[data-b-gauge-clear]')
  const submit = form.querySelector('[data-b-gauge-submit]')
  if (submit) submit.hidden = true
  const keys = ['wert', 'unit', 'sex', 'age', 'phase']
  const fromQuery = new URLSearchParams(location.search)
  if (fromQuery.has('wert')) {
    stripQuery(keys)
    fillForm(form, fromQuery)
  }
  const hash = readHash()
  if (hash) fillForm(form, hash)
  const number = (raw) => {
    const value = Number(String(raw || '').replace(',', '.'))
    return raw && Number.isFinite(value) ? value : null
  }
  const svgRow = (band, marker) => {
    const ns = 'http://www.w3.org/2000/svg'
    const row = document.createElement('div')
    row.className = 'b-gauge-row'
    row.dataset.type = band.type
    const label = document.createElement('span')
    label.className = 'b-gauge-label'
    label.textContent = `${band.label} `
    const grade = document.createElement('span')
    grade.className = 'b-grade'
    grade.dataset.grade = band.evidence
    grade.textContent = band.evidence
    label.append(grade)
    const svg = document.createElementNS(ns, 'svg')
    svg.setAttribute('class', 'b-gauge-track')
    svg.setAttribute('viewBox', '0 0 100 12')
    svg.setAttribute('preserveAspectRatio', 'none')
    svg.setAttribute('aria-hidden', 'true')
    const rect = (cls, x, y, width, height) => {
      const node = document.createElementNS(ns, 'rect')
      node.setAttribute('class', cls)
      node.setAttribute('x', String(x))
      node.setAttribute('y', String(y))
      node.setAttribute('width', String(width))
      node.setAttribute('height', String(height))
      node.setAttribute('rx', '2')
      return node
    }
    svg.append(rect('b-gauge-base', 0, 4, 100, 4))
    svg.append(rect('b-gauge-band', band.from, 2, Math.max(0.5, band.to - band.from), 8))
    if (marker !== null) {
      const line = document.createElementNS(ns, 'line')
      line.setAttribute('class', 'b-gauge-marker')
      line.setAttribute('x1', String(marker))
      line.setAttribute('x2', String(marker))
      line.setAttribute('y1', '0')
      line.setAttribute('y2', '12')
      line.setAttribute('vector-effect', 'non-scaling-stroke')
      svg.append(line)
    }
    row.append(label, svg)
    return row
  }
  const apply = () => {
    const entries = formEntries(form)
    const value = number(entries.wert)
    const age = number(entries.age)
    const result = evaluateGauge({
      units: data.units,
      ranges: data.ranges,
      value,
      unit: entries.unit,
      person: {
        sex: entries.sex || null,
        age,
        cyclePhase: entries.sex === 'f' ? entries.phase || null : null,
      },
    })
    if (chart) {
      const rows = result.bands.map((band) => svgRow(band, result.marker))
      if (result.bands.length > 0) {
        const axis = document.createElement('div')
        axis.className = 'b-gauge-axis'
        axis.setAttribute('aria-hidden', 'true')
        for (const part of [formatBloodNumber(result.min), result.unit, formatBloodNumber(result.max)]) {
          const span = document.createElement('span')
          span.textContent = part
          axis.append(span)
        }
        rows.push(axis)
      }
      chart.replaceChildren(...rows)
    }
    if (text) {
      text.replaceChildren(
        ...describeGauge(result).map((statement) => {
          const item = document.createElement('li')
          item.textContent = statement
          return item
        }),
      )
    }
    const params = new URLSearchParams()
    if (entries.wert) for (const key of keys) if (entries[key]) params.set(key, entries[key])
    writeHash(params)
    if (clear) clear.hidden = !entries.wert
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    apply()
  })
  form.addEventListener('input', debounce(apply, 120))
  form.addEventListener('change', apply)
  clear?.addEventListener('click', () => {
    form.reset()
    for (const field of form.querySelectorAll('input:not([type="hidden"])')) field.value = ''
    apply()
  })
  apply()
}

function initCalculator() {
  const page = document.querySelector('[data-b-calculator]')
  const form = document.querySelector('[data-b-calc-form]')
  if (!page || !form) return
  const id = page.getAttribute('data-b-calculator')
  const digits = JSON.parse(page.getAttribute('data-b-digits') || '{}')
  const submit = form.querySelector('[data-b-calc-submit]')
  const empty = page.querySelector('[data-b-calc-empty]')
  const clear = page.querySelector('[data-b-calc-clear]')
  if (submit) submit.hidden = true
  const names = [...new Set([...form.elements].map((field) => field.name).filter(Boolean))]
  const fromQuery = new URLSearchParams(location.search)
  if (names.some((name) => fromQuery.has(name))) {
    stripQuery(names)
    fillForm(form, fromQuery)
  }
  const hash = readHash()
  if (hash) fillForm(form, hash)
  const visible = (when, flags) => {
    if (!when) return true
    const negated = when.startsWith('!')
    const flag = Boolean(flags[negated ? when.slice(1) : when])
    return negated ? !flag : flag
  }
  const apply = () => {
    const entries = formEntries(form)
    const result = computeBloodCalculator(id, entries)
    if (!result) return
    const ready = Boolean(result.flags.ready)
    for (const node of page.querySelectorAll('[data-b-value]')) {
      const key = node.getAttribute('data-b-value')
      node.textContent = ready ? formatBloodNumber(result.values[key], digits[key]) : ''
    }
    for (const node of page.querySelectorAll('[data-b-output]')) {
      node.hidden = !ready || !visible(node.getAttribute('data-b-when'), result.flags)
    }
    for (const node of page.querySelectorAll('.b-notes [data-b-when], .b-notes li')) {
      node.hidden = !visible(node.getAttribute('data-b-when'), result.flags)
    }
    if (empty) empty.hidden = ready
    const params = new URLSearchParams()
    const filled = names.some((name) => !name.endsWith('Unit') && entries[name] && form.elements[name]?.tagName === 'INPUT' && form.elements[name].type !== 'hidden')
    if (filled) for (const name of names) if (entries[name]) params.set(name, entries[name])
    writeHash(params)
    if (clear) clear.hidden = !filled
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    apply()
  })
  form.addEventListener('input', debounce(apply, 120))
  form.addEventListener('change', apply)
  clear?.addEventListener('click', () => {
    for (const field of form.querySelectorAll('input:not([type="hidden"])')) field.value = ''
    apply()
  })
  apply()
}

function initConverter() {
  const page = document.querySelector('[data-b-converter]')
  const form = document.querySelector('[data-b-converter-form]')
  if (!page || !form) return
  const results = page.querySelector('[data-b-converter-results]')
  const submit = form.querySelector('[data-b-calc-submit]')
  if (submit) submit.hidden = true
  const analyte = form.elements.analyt
  const from = form.elements.von
  const value = form.elements.wert
  const fromQuery = new URLSearchParams(location.search)
  if (fromQuery.has('wert')) {
    stripQuery(['wert'])
    if (!readHash()) writeHash(new URLSearchParams({ wert: fromQuery.get('wert') || '' }))
  }
  const hash = readHash()
  if (hash?.get('wert')) value.value = hash.get('wert')
  const fillUnits = () => {
    const entry = BLOOD_CONVERSIONS[analyte.value]
    if (!entry) return
    const previous = from.value
    from.replaceChildren(
      ...entry.units.map((unit) => {
        const option = document.createElement('option')
        option.value = unit.symbol
        option.textContent = unit.symbol
        option.selected = unit.symbol === previous
        return option
      }),
    )
  }
  const apply = () => {
    const entry = BLOOD_CONVERSIONS[analyte.value]
    const number = Number(String(value.value).replace(',', '.'))
    const rows = []
    if (entry && value.value && Number.isFinite(number)) {
      for (const unit of entry.units) {
        if (unit.symbol === from.value) continue
        const converted = convertWithUnits(entry.units, number, from.value, unit.symbol)
        if (converted === null) continue
        const wrap = document.createElement('div')
        wrap.className = 'b-result'
        const dt = document.createElement('dt')
        dt.textContent = unit.symbol
        const dd = document.createElement('dd')
        dd.textContent = formatBloodNumber(converted)
        wrap.append(dt, dd)
        rows.push(wrap)
      }
    }
    results?.replaceChildren(...rows)
    const params = new URLSearchParams()
    if (value.value) params.set('wert', value.value)
    writeHash(params)
    const query = new URLSearchParams({ analyt: analyte.value, von: from.value })
    history.replaceState(null, '', `${location.pathname}?${query}${location.hash}`)
  }
  analyte.addEventListener('change', () => {
    fillUnits()
    apply()
  })
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    apply()
  })
  form.addEventListener('input', debounce(apply, 120))
  form.addEventListener('change', apply)
  apply()
}

function initCompare() {
  const form = document.querySelector('[data-b-compare-form]')
  if (!form) return
  const slots = [...form.querySelectorAll('[data-b-compare-slot]')]
  const hidden = form.querySelector('[data-b-compare-value]')
  for (const slot of slots) {
    slot.addEventListener('change', () => {
      const values = [...new Set(slots.map((entry) => entry.value).filter(Boolean))]
      if (hidden) hidden.value = values.join(',')
      if (values.length >= 2) form.requestSubmit()
    })
  }
}

function initPatterns() {
  for (const form of document.querySelectorAll('[data-b-pattern-form]')) {
    const section = form.closest('[data-b-pattern]')
    const submit = form.querySelector('[data-b-calc-submit]')
    if (submit) submit.hidden = true
    const hash = readHash()
    if (hash && hash.get('muster') === form.elements.muster.value) fillForm(form, hash)
    const apply = () => {
      const entries = formEntries(form)
      const chosen = Object.entries(entries).filter(([key, value]) => key !== 'muster' && value)
      for (const row of section.querySelectorAll('tr[data-when]')) {
        const when = JSON.parse(row.getAttribute('data-when') || '{}')
        const match =
          chosen.length > 0 &&
          chosen.every(([key, value]) => !when[key] || when[key] === 'beliebig' || when[key] === value)
        row.toggleAttribute('data-match', match)
      }
      const params = new URLSearchParams()
      if (chosen.length > 0) {
        params.set('muster', entries.muster)
        for (const [key, value] of chosen) params.set(key, value)
      }
      if (!section.hidden) writeHash(params)
    }
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      apply()
    })
    form.addEventListener('change', apply)
    apply()
  }
}

function initChecklist() {
  const list = document.querySelector('[data-b-checklist]')
  if (!list) return
  const key = 'blood-checklist'
  const boxes = [...list.querySelectorAll('[data-b-check]')]
  const clear = list.querySelector('[data-b-checks-clear]')
  const saved = new Set(store.read(key, []))
  for (const box of boxes) {
    box.checked = saved.has(box.dataset.bCheck)
    box.addEventListener('change', () => {
      const next = new Set(store.read(key, []))
      if (box.checked) next.add(box.dataset.bCheck)
      else next.delete(box.dataset.bCheck)
      if (next.size === 0) store.remove(key)
      else store.write(key, [...next])
      if (clear) clear.hidden = next.size === 0
    })
  }
  if (clear) {
    clear.hidden = saved.size === 0
    clear.addEventListener('click', () => {
      store.remove(key)
      for (const box of boxes) box.checked = false
      clear.hidden = true
    })
  }
}

function initPrint() {
  for (const button of document.querySelectorAll('[data-b-print]')) {
    button.hidden = false
    button.addEventListener('click', () => window.print())
  }
}

function initToc() {
  const links = [...document.querySelectorAll('[data-b-toc]')]
  if (links.length === 0) return
  const byId = new Map(links.map((link) => [link.getAttribute('href').slice(1), link]))
  for (const link of links) {
    link.addEventListener('click', (event) => {
      const target = document.getElementById(link.getAttribute('href').slice(1))
      if (!target) return
      event.preventDefault()
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
      target.setAttribute('tabindex', '-1')
      target.focus({ preventScroll: true })
    })
  }
  if (!('IntersectionObserver' in window)) return
  const visible = new Set()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id)
        else visible.delete(entry.target.id)
      }
      const first = [...byId.keys()].find((id) => visible.has(id))
      if (!first) return
      for (const [id, link] of byId) {
        if (id === first) link.setAttribute('aria-current', 'true')
        else link.removeAttribute('aria-current')
      }
    },
    { rootMargin: '0px 0px -60% 0px' },
  )
  for (const id of byId.keys()) {
    const section = document.getElementById(id)
    if (section) observer.observe(section)
  }
}

function initView() {
  const inputs = [...document.querySelectorAll('[data-b-view]')]
  if (inputs.length === 0) return
  const pick = (value) => {
    for (const input of inputs) input.checked = input.value === value
  }
  const saved = store.read('blood-view', null)
  if (saved === 'einfach' || saved === 'ausfuehrlich') pick(saved)
  for (const input of inputs) {
    input.addEventListener('change', () => store.write('blood-view', input.value))
  }
  const reveal = () => {
    if (!location.hash || location.hash.startsWith(HASH_PREFIX)) return
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
    if (target?.closest('[data-expert]')) {
      pick('ausfuehrlich')
      target.scrollIntoView()
    }
  }
  reveal()
  window.addEventListener('hashchange', reveal)
}

function initNetwork() {
  const network = document.querySelector('[data-b-network]')
  if (!network) return
  const svg = network.querySelector('.b-network-svg')
  const stage = network.querySelector('[data-b-stage]')
  const card = network.querySelector('[data-b-network-card]')
  if (!svg || !stage || !card) return
  const nodes = [...network.querySelectorAll('.b-node')]
  const edges = [...network.querySelectorAll('.b-network-edges line')]
  let shown = null
  const focus = (slug) => {
    if (!slug) {
      network.removeAttribute('data-focus')
      for (const node of nodes) node.removeAttribute('data-near')
      for (const edge of edges) edge.removeAttribute('data-near')
      return
    }
    const node = nodes.find((entry) => entry.dataset.slug === slug)
    const near = new Set([slug, ...(node?.dataset.neighbors || '').split(' ').filter(Boolean)])
    network.setAttribute('data-focus', slug)
    for (const entry of nodes) entry.toggleAttribute('data-near', near.has(entry.dataset.slug))
    for (const edge of edges) {
      edge.toggleAttribute('data-near', edge.dataset.from === slug || edge.dataset.to === slug)
    }
  }
  const showCard = (node) => {
    shown = node
    focus(node.dataset.slug)
    card.querySelector('[data-b-card-cat]').textContent = node.dataset.category || ''
    card.querySelector('[data-b-card-name]').textContent =
      node.querySelector('title')?.textContent || ''
    card.querySelector('[data-b-card-text]').textContent = node.dataset.tldr || ''
    card.querySelector('[data-b-card-link]').href = node.getAttribute('href')
    card.hidden = false
    const box = stage.getBoundingClientRect()
    const dot = node.querySelector('circle').getBoundingClientRect()
    const left = Math.min(
      Math.max(dot.left + dot.width / 2 - box.left - card.offsetWidth / 2, 8),
      box.width - card.offsetWidth - 8,
    )
    const below = dot.bottom - box.top + 8
    const top =
      below + card.offsetHeight > box.height
        ? Math.max(dot.top - box.top - card.offsetHeight - 8, 8)
        : below
    card.style.left = `${left}px`
    card.style.top = `${top}px`
    node.setAttribute('aria-describedby', 'b-network-card')
  }
  const hideCard = () => {
    if (!shown) return
    shown.removeAttribute('aria-describedby')
    shown = null
    card.hidden = true
    focus(null)
  }
  let lastPointer = 'mouse'
  let moved = false
  for (const node of nodes) {
    node.addEventListener('mouseenter', () => lastPointer === 'mouse' && showCard(node))
    node.addEventListener('focus', () => node.matches(':focus-visible') && showCard(node))
    node.addEventListener('mouseleave', () => {
      if (lastPointer === 'mouse' && !card.matches(':hover')) hideCard()
    })
    node.addEventListener('click', (event) => {
      if (moved) {
        event.preventDefault()
        return
      }
      if (lastPointer !== 'mouse' && shown !== node) {
        event.preventDefault()
        showCard(node)
      }
    })
  }
  card.addEventListener('mouseleave', () => lastPointer === 'mouse' && hideCard())
  network.addEventListener('focusout', (event) => {
    if (!network.contains(event.relatedTarget)) hideCard()
  })

  const base = svg.viewBox.baseVal
  const full = { x: base.x, y: base.y, w: base.width, h: base.height }
  let view = { ...full }
  const expanded = () =>
    document.fullscreenElement === stage || stage.hasAttribute('data-expanded')
  const apply = () => {
    view.x = Math.min(Math.max(view.x, full.x), full.x + full.w - view.w)
    view.y = Math.min(Math.max(view.y, full.y), full.y + full.h - view.h)
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`)
    network.toggleAttribute('data-zoomed', view.w < full.w - 0.5)
    if (shown) showCard(shown)
  }
  const zoomAt = (factor, cx, cy) => {
    const w = Math.min(Math.max(view.w * factor, full.w / 6), full.w)
    const k = w / view.w
    view = { x: cx - (cx - view.x) * k, y: cy - (cy - view.y) * k, w, h: view.h * k }
    apply()
  }
  const toSvg = (clientX, clientY) => {
    const box = svg.getBoundingClientRect()
    const scale = Math.max(view.w / box.width, view.h / box.height)
    return {
      x: view.x + view.w / 2 + (clientX - box.left - box.width / 2) * scale,
      y: view.y + view.h / 2 + (clientY - box.top - box.height / 2) * scale,
    }
  }
  const center = () => ({ x: view.x + view.w / 2, y: view.y + view.h / 2 })

  const tools = network.querySelector('.b-network-tools')
  tools.hidden = false
  network.querySelector('.b-network-hint').hidden = false
  for (const button of network.querySelectorAll('[data-b-zoom]')) {
    button.addEventListener('click', () => {
      const mode = button.dataset.bZoom
      if (mode === 'reset') {
        view = { ...full }
        apply()
        return
      }
      const { x, y } = center()
      zoomAt(mode === 'in' ? 0.7 : 1 / 0.7, x, y)
    })
  }
  const fullscreen = network.querySelector('[data-b-fullscreen]')
  const syncExpanded = () => {
    const on = expanded()
    fullscreen.setAttribute('aria-pressed', String(on))
    fullscreen.textContent = on ? 'Vollbild beenden' : 'Vollbild'
    document.documentElement.toggleAttribute('data-b-locked', stage.hasAttribute('data-expanded'))
  }
  fullscreen.addEventListener('click', async () => {
    if (expanded()) {
      if (document.fullscreenElement) await document.exitFullscreen()
      stage.removeAttribute('data-expanded')
    } else if (stage.requestFullscreen) {
      try {
        await stage.requestFullscreen()
      } catch {
        stage.setAttribute('data-expanded', '')
      }
    } else {
      stage.setAttribute('data-expanded', '')
    }
    syncExpanded()
  })
  document.addEventListener('fullscreenchange', syncExpanded)
  stage.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && stage.hasAttribute('data-expanded')) {
      stage.removeAttribute('data-expanded')
      syncExpanded()
      fullscreen.focus()
      return
    }
    if (event.target.closest('button')) return
    const { x, y } = center()
    if (event.key === '+' || event.key === '=') zoomAt(0.7, x, y)
    else if (event.key === '-') zoomAt(1 / 0.7, x, y)
    else if (event.key === '0') {
      view = { ...full }
      apply()
    } else return
    event.preventDefault()
  })

  svg.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey && !expanded()) return
      event.preventDefault()
      const point = toSvg(event.clientX, event.clientY)
      zoomAt(Math.exp(event.deltaY * 0.002), point.x, point.y)
    },
    { passive: false },
  )
  const pointers = new Map()
  let start = null
  svg.addEventListener('pointerdown', (event) => {
    lastPointer = event.pointerType
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    moved = false
    start = { x: event.clientX, y: event.clientY }
  })
  svg.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId)
    if (!previous) return
    const box = svg.getBoundingClientRect()
    const scale = Math.max(view.w / box.width, view.h / box.height)
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      const before = Math.hypot(a.x - b.x, a.y - b.y)
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      const [c, d] = [...pointers.values()]
      const after = Math.hypot(c.x - d.x, c.y - d.y)
      if (before > 0 && after > 0) {
        const mid = toSvg((c.x + d.x) / 2, (c.y + d.y) / 2)
        zoomAt(before / after, mid.x, mid.y)
      }
      moved = true
      return
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) moved = true
    if (!moved || !network.hasAttribute('data-zoomed')) return
    view.x -= (event.clientX - previous.x) * scale
    view.y -= (event.clientY - previous.y) * scale
    apply()
  })
  const release = (event) => {
    pointers.delete(event.pointerId)
    if (pointers.size === 0) setTimeout(() => (moved = false), 0)
  }
  svg.addEventListener('pointerup', release)
  svg.addEventListener('pointercancel', release)
  svg.addEventListener('pointerleave', release)
  document.addEventListener('pointerdown', (event) => {
    lastPointer = event.pointerType
    if (shown && !network.contains(event.target)) hideCard()
  })
}

initUnits()
initSearch()
initBookmarks()
initGauge()
initCalculator()
initConverter()
initCompare()
initPatterns()
initChecklist()
initPrint()
initToc()
initView()
initNetwork()
