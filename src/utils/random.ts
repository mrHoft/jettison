const UINT32_SCALE = 2.3283064365386963e-10

/** 32-bit integer multiply using bitwise operations instead of Math.imul. */
const imul = (a: number, b: number): number => {
  const aLow = a & 0xffff
  const aHigh = a >>> 16
  const bLow = b & 0xffff
  const bHigh = b >>> 16
  return ((aLow * bLow) + (((aHigh * bLow + aLow * bHigh) << 16) >>> 0)) | 0
}

/** Small deterministic PRNG (mulberry32) for reproducible world content. */
export class Random {
  private state: number

  constructor(seed: number) {
    this.state = seed >>> 0
  }

  public next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0
    let value = this.state
    value = imul(value ^ (value >>> 15), value | 1)
    value ^= value + imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) * UINT32_SCALE
  }

  /** Generates a non-deterministic 32-bit seed for per-session content. */
  public static seed(): number {
    const values = new Uint32Array(1)
    crypto.getRandomValues(values)
    return values[0]
  }

  public range(min: number, max: number): number {
    return min + (max - min) * this.next()
  }

  public int(min: number, max: number): number {
    const value = this.range(min, max + 1)
    const truncated = value | 0
    return value < 0 && value !== truncated ? truncated - 1 : truncated
  }
}
