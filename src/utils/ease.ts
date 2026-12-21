export function ease(step: number, stepsTotal: number, reverse = false): number {
  const t = Math.max(0, Math.min(1, step / stepsTotal))

  // 2. Ease In (Quadratic)
  return reverse ? 1 - t * t : t * t
}
