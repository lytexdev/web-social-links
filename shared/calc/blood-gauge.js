import { convertWithUnits } from './blood-units.js'

export const GAUGE_TYPES = ['referenz', 'optimal', 'klinische-schwelle', 'risiko']

export function applicableRanges(ranges, person) {
  const sex = person.sex === 'm' || person.sex === 'f' ? person.sex : null
  const age = typeof person.age === 'number' && Number.isFinite(person.age) ? person.age : null
  const phase = person.cyclePhase || null
  return ranges.filter((range) => {
    if (range.sex !== 'all' && range.sex !== sex) return false
    if (age !== null && range.ageMin !== undefined && age < range.ageMin) return false
    if (age !== null && range.ageMax !== undefined && age > range.ageMax) return false
    if (range.cyclePhase && range.cyclePhase !== phase) return false
    return true
  })
}

export function rangePosition(value, low, high) {
  if (low !== null && value < low) return 'below'
  if (high !== null && value > high) return 'above'
  return 'inside'
}

function niceBounds(values) {
  const finite = values.filter((value) => Number.isFinite(value))
  if (finite.length === 0) return [0, 1]
  let min = Math.min(...finite)
  let max = Math.max(...finite)
  if (min === max) {
    min = min === 0 ? 0 : min * 0.5
    max = max === 0 ? 1 : max * 1.5
  }
  const pad = (max - min) * 0.15
  return [Math.max(min > 0 ? 0 : -Infinity, min - pad), max + pad]
}

export function evaluateGauge(input) {
  const { units, ranges, value, unit, person } = input
  const target = unit
  const converted = applicableRanges(ranges, person)
    .map((range) => {
      const low =
        range.low === undefined ? null : convertWithUnits(units, range.low, range.unit, target)
      const high =
        range.high === undefined ? null : convertWithUnits(units, range.high, range.unit, target)
      if ((range.low !== undefined && low === null) || (range.high !== undefined && high === null))
        return null
      return { ...range, low, high }
    })
    .filter(Boolean)
  const hasValue = typeof value === 'number' && Number.isFinite(value)
  const points = converted
    .flatMap((range) => [range.low, range.high])
    .filter((item) => item !== null)
  if (hasValue) points.push(value)
  const [min, max] = niceBounds(points)
  const span = max - min || 1
  const x = (number) => Math.max(0, Math.min(100, ((number - min) / span) * 100))
  const bands = converted.map((range) => ({
    type: range.type,
    label: range.label,
    evidence: range.evidence,
    low: range.low,
    high: range.high,
    from: range.low === null ? 0 : x(range.low),
    to: range.high === null ? 100 : x(range.high),
    position: hasValue ? rangePosition(value, range.low, range.high) : null,
  }))
  return {
    unit: target,
    min,
    max,
    hasValue,
    marker: hasValue ? x(value) : null,
    bands,
    missing: ranges.length > 0 && converted.length === 0,
  }
}
