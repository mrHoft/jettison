import { Container, Graphics } from 'pixi.js'

import type { Indicator } from '~/ui/indicator/types'
import type { CargoSection } from '~/ui/indicator/types'
import { COLOR } from '~/ui/const'
import { clamp } from '~/utils/math'

export type { CargoSection }

const PROPS = {
  width: 196,
  height: 34,
  radius: 10,
  padding: 5
}

/** Bottom-center rounded cargo bay gauge split into capacity-sized sections. */
export class CargoGauge extends Container implements Indicator {
  private graphics = new Graphics()
  private signature = ''
  private used = 0
  private capacity = 0
  private colors: number[] = []
  public readonly dms = { width: PROPS.width, height: PROPS.height }

  constructor() {
    super()
    this.addChild(this.graphics)
    this.draw()
  }

  public setValue(used: number | string, capacity?: number, stacks: readonly CargoSection[] = []) {
    const cap = capacity && capacity > 0 ? capacity | 0 : 0
    const safeUsed = clamp(Number(used) || 0, 0, cap) | 0
    let signature = `${safeUsed}:${cap}`
    for (const stack of stacks) signature += `:${stack.size}:${stack.color}`
    if (signature === this.signature) return

    this.signature = signature
    this.capacity = cap
    this.used = safeUsed
    this.colors = []
    let filled = 0
    for (const stack of stacks) {
      const size = Math.max(0, stack.size | 0)
      for (let i = 0; i < size && filled < safeUsed; i += 1) {
        this.colors[filled] = stack.color
        filled += 1
      }
    }
    while (filled < safeUsed) {
      this.colors[filled] = COLOR.orange80
      filled += 1
    }
    this.draw()
  }

  private draw() {
    this.graphics.clear()
    const left = -PROPS.width >> 1
    const top = -PROPS.height >> 1
    this.graphics.roundRect(left, top, PROPS.width, PROPS.height, PROPS.radius).fill({ color: COLOR.c10, alpha: 0.8 }).stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })
    if (this.capacity <= 0) return

    const innerWidth = PROPS.width - (PROPS.padding << 1)
    const innerHeight = PROPS.height - (PROPS.padding << 1)
    const gap = this.capacity > 64 ? 0 : this.capacity > 32 ? 1 : 2
    const segmentWidth = (innerWidth - gap * (this.capacity - 1)) / this.capacity
    const radius = segmentWidth >= 6 ? 2 : segmentWidth >= 3 ? 1 : 0
    for (let i = 0; i < this.capacity; i += 1) {
      const x = left + PROPS.padding + i * (segmentWidth + gap)
      const filled = i < this.used
      const color = filled ? this.colors[i] ?? COLOR.orange80 : COLOR.c20
      this.graphics.roundRect(x, -innerHeight >> 1, segmentWidth, innerHeight, radius).fill({ color, alpha: filled ? 0.95 : 0.85 })
    }
  }
}
