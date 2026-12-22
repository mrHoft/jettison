/** Formats a credit amount with thousands separators. */
export function formatCredits(value: number): string {
  return (value | 0).toLocaleString('en-US')
}
