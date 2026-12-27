export const clamp = (value: number, min: number, max: number) => {
  const upper = max < min ? min : max
  return value < min ? min : value > upper ? upper : value
}

export const round = (value: number) => (value + (value < 0 ? -0.5 : 0.5)) | 0

export function ratioOf(value: number, max: number): number {
  return max <= 0 ? 0 : clamp(value / max, 0, 1)
}

/** Wraps a coordinate into the [0, span) range. */
export function wrap(value: number, span: number): number {
  if (span <= 0) return value
  const wrapped = value % span
  return wrapped < 0 ? wrapped + span : wrapped
}
