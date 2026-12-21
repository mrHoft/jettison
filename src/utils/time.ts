export function formatHours(ms: number) {
  const h = (ms / 3600000) | 0
  const m = ((ms - h * 3600000) / 60000) | 0

  return (h < 10 ? '0' + h : h) + ':' + (m < 10 ? '0' + m : m)
}

export function formatMinutes(ms: number) {
  const m = (ms / 60000) | 0
  if (m > 59) return '59:59'
  const s = ((ms / 1000) | 0) - m * 60

  return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s)
}

export function formatSeconds(ms: number) {
  const s = (ms / 1000) | 0
  const msPart = (ms / 100) % 10 | 0

  return `${s}.${msPart}`
}
