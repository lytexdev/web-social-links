export function smartDigits(value) {
  const size = Math.abs(value)
  if (size >= 100) return 0
  if (size >= 10) return 1
  if (size >= 1) return 2
  if (size >= 0.1) return 3
  return 4
}

export function formatBloodNumber(value, digits) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return ''
  return new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits ?? smartDigits(value),
  }).format(value)
}

export function formatSpan(low, high, unit) {
  const a = low === null || low === undefined ? null : formatBloodNumber(low)
  const b = high === null || high === undefined ? null : formatBloodNumber(high)
  if (a !== null && b !== null) return `${a} bis ${b} ${unit}`
  if (a !== null) return `ab ${a} ${unit}`
  if (b !== null) return `bis ${b} ${unit}`
  return ''
}

export const GAUGE_PHRASES = {
  referenz: 'des publizierten Referenzbereichs',
  optimal: 'des Optimalbereichs',
  'klinische-schwelle': 'der klinischen Schwelle',
  risiko: 'der Risikoklasse',
}

export const GAUGE_POSITIONS = {
  below: 'unterhalb',
  inside: 'innerhalb',
  above: 'oberhalb',
}

export function describeGauge(result) {
  if (!result.hasValue) return []
  return result.bands.map((band) => {
    const span = formatSpan(band.low, band.high, result.unit)
    const phrase = GAUGE_PHRASES[band.type] ?? band.type
    const position = GAUGE_POSITIONS[band.position] ?? ''
    return `Der Wert liegt ${position} ${phrase} „${band.label}“ (${span}, Evidenzgrad ${band.evidence}).`
  })
}
