import { CALORIES_DIGITS, computeCalories } from './calc/calories.js'
import { formatDuration, formatNumber, formatValues } from './calc/format.js'
import { HALFLIFE_DIGITS, computeHalflife, effectShare } from './calc/halflife.js'
import { findSubstance } from './calc/substances.js'
import { createPicker } from './picker.js'
import {
  PEPTIDE_DIGITS,
  SYRINGE,
  computePeptide,
  sprayDots,
  syringeFill,
} from './calc/peptide.js'

const form = document.querySelector('.c-form')
const page = document.querySelector('[data-calculator]')
if (form && page) {
  const kind = page.getAttribute('data-calculator')
  const engines = {
    calories: [computeCalories, CALORIES_DIGITS],
    peptide: [computePeptide, PEPTIDE_DIGITS],
    halflife: [computeHalflife, HALFLIFE_DIGITS],
  }
  const [compute, digits] = engines[kind] ?? engines.peptide
  const durationWords = JSON.parse(page.getAttribute('data-duration-words') ?? '{}')
  const locale = document.documentElement.lang === 'de' ? 'de-DE' : 'en-GB'
  const format = (value, decimals) => formatNumber(locale, value, decimals)
  const submit = form.querySelector('.c-submit')
  if (submit) submit.hidden = true

  const apply = () => {
    const data = new FormData(form)
    const entries = {}
    for (const [name, value] of data.entries()) entries[name] = value
    const result = compute(entries)
    latest = result
    const query = new URLSearchParams()
    for (const [name, value] of data.entries()) if (value !== '') query.set(name, String(value))
    history.replaceState(null, '', `${location.pathname}?${query.toString()}`)
    if (remember?.checked) writeStore(Object.fromEntries(data.entries()))
    const values = formatValues(locale, result.values, digits)
    for (const node of page.querySelectorAll('[data-calc]')) {
      const key = node.getAttribute('data-calc')
      if (key in values) node.textContent = values[key]
    }
    for (const node of page.querySelectorAll('[data-calc-when]')) {
      const raw = node.getAttribute('data-calc-when')
      const negated = raw.startsWith('!')
      const key = negated ? raw.slice(1) : raw
      node.hidden = negated ? Boolean(result.flags[key]) : !result.flags[key]
    }
    for (const node of page.querySelectorAll('[data-calc-duration]')) {
      node.textContent = formatDuration(
        locale,
        result.values[node.getAttribute('data-calc-duration')],
        durationWords,
      )
    }
    const prepNote = page.querySelector('[data-prep-note]')
    if (prepNote && result.input?.preparation) {
      const substance = findSubstance(String(result.input.substance))
      const chosen = substance.preparations.find((item) => item.key === result.input.preparation)
      prepNote.textContent = chosen?.note?.[lang] ?? ''
    }
    const routeNote = page.querySelector('[data-route-note]')
    if (routeNote && result.input?.route) {
      routeNote.textContent = routeNotes[result.input.route] ?? ''
    }
    for (const node of page.querySelectorAll('[data-calc-text]')) {
      const field = result.substance?.[node.getAttribute('data-calc-text')]
      if (field) node.textContent = field[document.documentElement.lang] ?? ''
    }
    const curveOf = (series) => (series === 'effect' ? result.effectCurve : result.curve) ?? ''
    const markerOf = (series) =>
      (series === 'effect' ? result.effectMarker : result.marker) ?? { x: 0, y: 0 }
    for (const node of page.querySelectorAll('[data-calc-curve]')) {
      node.setAttribute('points', curveOf(node.getAttribute('data-calc-curve')))
    }
    for (const node of page.querySelectorAll('[data-calc-area]')) {
      const curve = curveOf(node.getAttribute('data-calc-area'))
      node.setAttribute('points', curve ? `0,100 ${curve} 300,100` : '')
    }
    for (const node of page.querySelectorAll('[data-calc-marker]')) {
      const marker = markerOf(node.getAttribute('data-calc-marker'))
      node.setAttribute('cx', String(marker.x))
      node.setAttribute('cy', String(marker.y))
    }
    if (result.unit) {
      for (const node of page.querySelectorAll('[data-calc-unit]')) node.textContent = result.unit
    }
    if (result.material) {
      for (const node of page.querySelectorAll('[data-label]')) {
        const group = materialLabels[node.getAttribute('data-label')] ?? {}
        const key =
          node.getAttribute('data-label') === 'potency'
            ? result.material.active
            : result.material.kind
        node.textContent = group[key] ?? node.textContent
      }
    }
    for (const node of page.querySelectorAll('[data-calc-fill]')) {
      node.setAttribute('width', String(syringeFill(result.fill ?? 0)))
    }
    for (const node of page.querySelectorAll('[data-calc-seal]')) {
      node.setAttribute('x', String(SYRINGE.start + syringeFill(result.fill ?? 0)))
    }
    for (const node of page.querySelectorAll('[data-calc-dose]')) {
      node.setAttribute('height', String(Math.max(2, Math.round((result.doseShare ?? 0) * 156))))
    }
    if (kind === 'peptide') {
      const levels = sprayDots(result.values.spraysPerDose)
      for (const node of page.querySelectorAll('[data-dot]')) {
        node.setAttribute('data-level', levels[Number(node.getAttribute('data-dot'))] ?? 'empty')
      }
      const sprayText = page.querySelector('[data-spray-text]')
      if (sprayText) sprayText.textContent = `${sprayLabel}: ${values.spraysPerDose}`
      const scaleText = page.querySelector('[data-scale-text]')
      if (scaleText) scaleText.textContent = scaleLabels[result.input.scale] ?? ''
    }
    for (const redraw of chartDraws) redraw()
    for (const row of page.querySelectorAll('[data-alt]')) {
      const alternative = (result.alternatives ?? [])[Number(row.getAttribute('data-alt'))]
      if (!alternative) continue
      const units = row.querySelector('[data-alt-units]')
      const conc = row.querySelector('[data-alt-conc]')
      const fits = row.querySelector('[data-alt-fits]')
      const unfit = row.querySelector('[data-alt-unfit]')
      if (units) units.textContent = format(alternative.units, 1)
      if (conc) conc.textContent = format(alternative.concentrationMgMl, 2)
      if (fits) fits.hidden = !alternative.fits
      if (unfit) unfit.hidden = alternative.fits
      if (alternative.current) row.setAttribute('data-current', 'true')
      else row.removeAttribute('data-current')
    }
  }

  const sprayLabel = page.getAttribute('data-spray-label') ?? ''
  const scaleLabels = JSON.parse(page.getAttribute('data-scale-labels') ?? '{}')
  const tools = page.querySelector('[data-tools]')
  const remember = page.querySelector('[data-remember]')
  const copyButton = page.querySelector('[data-copy-url]')
  const copyLabel = page.querySelector('[data-copy-label]')
  const copyStatus = page.querySelector('[data-copy-status]')
  const storageKey = `wsl-calc-${kind}`
  if (tools) tools.hidden = false

  const readStore = () => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    } catch {
      return null
    }
  }
  const writeStore = (value) => {
    try {
      if (value) localStorage.setItem(storageKey, JSON.stringify(value))
      else localStorage.removeItem(storageKey)
    } catch {
      return
    }
  }

  if (remember) {
    const stored = readStore()
    remember.checked = Boolean(stored)
    if (stored && !location.search) {
      for (const [name, value] of Object.entries(stored)) {
        const field = form.elements[name]
        if (field && typeof value === 'string') field.value = value
      }
    }
    remember.addEventListener('change', () => {
      if (!remember.checked) writeStore(null)
      else writeStore(Object.fromEntries(new FormData(form).entries()))
    })
  }

  for (const link of page.querySelectorAll('[data-reset]')) {
    link.addEventListener('click', () => writeStore(null))
  }

  if (copyButton && copyLabel && navigator.clipboard) {
    const original = copyLabel.textContent
    copyButton.addEventListener('click', async () => {
      await navigator.clipboard.writeText(location.href)
      copyLabel.textContent = copyButton.getAttribute('data-copied')
      if (copyStatus) copyStatus.textContent = copyButton.getAttribute('data-copied')
      setTimeout(() => {
        copyLabel.textContent = original
        if (copyStatus) copyStatus.textContent = ''
      }, 2000)
    })
  } else if (copyButton) {
    copyButton.hidden = true
  }

  const lang = document.documentElement.lang === 'de' ? 'de' : 'en'
  const routeLabels = JSON.parse(page.getAttribute('data-route-labels') ?? '{}')
  const routeNotes = JSON.parse(page.getAttribute('data-route-notes') ?? '{}')
  const materialLabels = JSON.parse(page.getAttribute('data-material-labels') ?? '{}')
  const pickerField = page.querySelector('[data-picker]')
  const substanceSelect = page.querySelector('[data-picker-select]')
  const preparationSelect = page.querySelector('[data-preparation]')
  const routeSelect = page.querySelector('[data-route]')
  const preparationField = page.querySelector('[data-field="preparation"]')
  const routeField = page.querySelector('[data-field="route"]')

  const fillOptions = (select, options, keep) => {
    if (!select) return
    const previous = select.value
    select.textContent = ''
    for (const option of options) {
      const node = document.createElement('option')
      node.value = option.value
      node.textContent = option.label
      select.append(node)
    }
    if (keep && options.some((option) => option.value === previous)) select.value = previous
    else if (options[0]) select.value = options[0].value
  }

  const syncDependent = (keep) => {
    if (!substanceSelect) return
    const substance = findSubstance(substanceSelect.value)
    fillOptions(
      preparationSelect,
      substance.preparations.map((item) => ({ value: item.key, label: item[lang] })),
      keep,
    )
    fillOptions(
      routeSelect,
      substance.routes.map((key) => ({ value: key, label: routeLabels[key] ?? key })),
      keep,
    )
    if (preparationField) preparationField.hidden = substance.preparations.length === 0
    if (routeField) routeField.hidden = substance.routes.length < 2
  }

  let latest = null
  const chartDraws = []
  let timer = 0
  const schedule = () => {
    clearTimeout(timer)
    timer = setTimeout(apply, 120)
  }
  if (pickerField) {
    const labels = JSON.parse(page.getAttribute('data-picker-labels') ?? '{}')
    const picker = createPicker(pickerField, labels, () => {
      syncDependent(false)
      apply()
      picker?.sync()
    })
    syncDependent(true)
  }

  for (const chart of page.querySelectorAll('[data-chart]')) {
    const series = chart.getAttribute('data-chart')
    const probe = chart.querySelector('[data-probe]')
    const probeLine = chart.querySelector('[data-probe-line]')
    const probeDot = chart.querySelector('[data-probe-dot]')
    const readout = chart.querySelector('[data-chart-readout]')
    const template = page.getAttribute(series === 'effect' ? 'data-effect-at' : 'data-chart-at') ?? ''
    const hint = readout?.textContent ?? ''
    let fraction = -1

    const available = () =>
      series === 'effect' ? Boolean(latest?.flags.hasEffect) : Boolean(latest?.flags.model)

    const shareAt = (hours) => {
      if (series === 'effect') return effectShare(latest.effect, hours)
      if (latest.flags.zero) {
        const peak = latest.values.bac
        if (peak <= 0) return 0
        if (hours < 0.5) return hours / 0.5
        return Math.max(0, peak - latest.values.rate * (hours - 0.5)) / peak
      }
      return 0.5 ** (hours / latest.values.half)
    }

    const draw = () => {
      if (!probe || !probeLine || !probeDot || !readout) return
      if (fraction < 0 || !available()) {
        probe.setAttribute('hidden', '')
        readout.textContent = hint
        return
      }
      const span = series === 'effect' ? latest.values.effectSpan : latest.values.span
      const hours = fraction * span
      const share = shareAt(hours)
      probe.removeAttribute('hidden')
      probeLine.setAttribute('x1', String(fraction * 300))
      probeLine.setAttribute('x2', String(fraction * 300))
      probeDot.setAttribute('cx', String(fraction * 300))
      probeDot.setAttribute('cy', String(100 - share * 100))
      readout.textContent = template
        .replace('{time}', formatDuration(locale, hours, durationWords))
        .replace('{percent}', formatNumber(locale, share * 100, 1))
    }

    const fromEvent = (event) => {
      const box = chart.getBoundingClientRect()
      fraction = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
      draw()
    }
    chart.addEventListener('pointermove', fromEvent)
    chart.addEventListener('pointerdown', fromEvent)
    chart.addEventListener('pointerleave', () => {
      fraction = -1
      draw()
    })
    chart.addEventListener('keydown', (event) => {
      const step = event.shiftKey ? 0.1 : 0.02
      if (event.key === 'ArrowRight') fraction = Math.min(1, (fraction < 0 ? 0 : fraction) + step)
      else if (event.key === 'ArrowLeft') fraction = Math.max(0, (fraction < 0 ? 0 : fraction) - step)
      else if (event.key === 'Home') fraction = 0
      else if (event.key === 'End') fraction = 1
      else if (event.key === 'Escape') fraction = -1
      else return
      event.preventDefault()
      draw()
    })
    chart.addEventListener('blur', () => {
      fraction = -1
      draw()
    })
    chartDraws.push(draw)
  }

  form.addEventListener('input', schedule)
  form.addEventListener('change', (event) => {
    if (event.target === substanceSelect) syncDependent(false)
    apply()
  })
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    apply()
  })
  apply()
}
