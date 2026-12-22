import { Container, Graphics, Sprite, type Text } from 'pixi.js'

import { clamp } from '~/utils/math'
import { COLOR } from './const'
import { createLabel } from './label'

const ARC_SEGMENTS = 12
const ARC_RADIUS = 36
const ARC_THICKNESS = 6
export const ARC_SIZE = 84
const ARC_START = Math.PI * 0.75
const ARC_SPAN = Math.PI * 1.5
const ARC_GAP = 0.02
const ICON_SIZE = 32
const GAIN_HOLD = 0.75
const LOSE_HOLD = 0.45

export const CARGO_WIDTH = 196
export const CARGO_HEIGHT = 34
const CARGO_RADIUS = 10
const CARGO_PADDING = 5
const HUD_GAP = 12
const HUD_BASE_WIDTH = ARC_SIZE * 4 + CARGO_WIDTH + HUD_GAP * 4

/** Multiplier applied to thrust to obtain the speedometer's full-scale value. */
export const SPEED_GAUGE_MULTIPLIER = 2

type ArcSegmentState = 'off' | 'on' | 'gain' | 'lose'

export interface ShipHudValues {
  speed: number
  speedMax: number
  fuel: number
  fuelMax: number
  hull: number
  hullMax: number
  energy: number
  energyMax: number
}

export interface CargoSection {
  size: number
  color: number
}

export function ratioOf(value: number, max: number): number {
  if (max <= 0) return 0
  return clamp(value / max, 0, 1)
}

/** One segmented bottom arc gauge. New sections flash green, lost sections flash red. */
export class StatArc extends Container {
  private readonly graphics = new Graphics()
  private readonly icon: Sprite
  private readonly valueText: Text
  private readonly normalColor: number
  private readonly states: ArcSegmentState[] = new Array(ARC_SEGMENTS).fill('off')
  private readonly timers: number[] = new Array(ARC_SEGMENTS).fill(0)
  private target = 0

  constructor(alias: string, color: number) {
    super()
    this.normalColor = color
    this.icon = Sprite.from(alias)
    this.icon.anchor.set(0.5)
    this.icon.tint = color
    this.icon.alpha = 0.85
    const { width, height } = this.icon.texture
    const scale = ICON_SIZE / Math.max(width, height)
    this.icon.scale.set(scale)
    this.valueText = createLabel('', {
      size: 10,
      color,
      alpha: 0.95,
      weight: 'bold',
      anchor: 0.5,
    })
    this.valueText.position.set(0, ARC_SIZE * 0.5 - 10)
    this.addChild(this.graphics, this.icon, this.valueText)
    this.draw()
  }

  public setValue(value: number | string) {
    const text = typeof value === 'number' ? `${Math.round(value)}` : value
    if (this.valueText.text === text) return
    this.valueText.text = text
  }

  public setRatio(ratio: number, animate = true) {
    const next = ((clamp(ratio, 0, 1) * ARC_SEGMENTS) + 0.5) | 0
    if (next === this.target && animate) return

    const previous = this.target
    this.target = next

    if (!animate) {
      for (let i = 0; i < ARC_SEGMENTS; i += 1) {
        this.states[i] = i < next ? 'on' : 'off'
        this.timers[i] = 0
      }
      this.draw()
      return
    }

    if (next > previous) {
      for (let i = previous; i < next; i += 1) {
        this.states[i] = 'gain'
        this.timers[i] = GAIN_HOLD
      }
    } else if (next < previous) {
      for (let i = next; i < previous; i += 1) {
        this.states[i] = 'lose'
        this.timers[i] = LOSE_HOLD
      }
    }
    this.draw()
  }

  public update(deltaMS: number) {
    if (deltaMS <= 0) return
    const seconds = deltaMS * 0.001
    let changed = false
    for (let i = 0; i < ARC_SEGMENTS; i += 1) {
      if (this.timers[i] <= 0) continue
      this.timers[i] -= seconds
      if (this.timers[i] > 0) continue
      this.timers[i] = 0
      if (this.states[i] === 'gain') this.states[i] = 'on'
      else if (this.states[i] === 'lose') this.states[i] = 'off'
      changed = true
    }
    if (changed) this.draw()
  }

  private draw() {
    const graphics = this.graphics
    graphics.clear()
    const step = ARC_SPAN / ARC_SEGMENTS
    for (let i = 0; i < ARC_SEGMENTS; i += 1) {
      const state = this.states[i]
      let color = COLOR.c20
      let alpha = 0.78
      if (state === 'on') {
        color = this.normalColor
        alpha = 0.95
      } else if (state === 'gain') {
        color = COLOR.green
        alpha = 1
      } else if (state === 'lose') {
        color = COLOR.red
        alpha = 1
      }
      const start = ARC_START + i * step + ARC_GAP
      const end = ARC_START + (i + 1) * step - ARC_GAP
      graphics
        .arc(0, 0, ARC_RADIUS, start, end)
        .stroke({ width: ARC_THICKNESS, color, alpha, cap: 'butt' })
    }
  }
}

/** Bottom-center rounded cargo bay gauge split into capacity-sized sections. */
export class CargoGauge extends Container {
  private readonly graphics = new Graphics()
  private signature = ''
  private used = 0
  private capacity = 0
  private colors: number[] = []

  constructor() {
    super()
    this.addChild(this.graphics)
    this.draw()
  }

  public setCargo(used: number, capacity: number, stacks: readonly CargoSection[] = []) {
    const cap = capacity > 0 ? capacity | 0 : 0
    const safeUsed = clamp(used, 0, cap) | 0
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
    const graphics = this.graphics
    graphics.clear()
    const left = -CARGO_WIDTH * 0.5
    const top = -CARGO_HEIGHT * 0.5
    graphics
      .roundRect(left, top, CARGO_WIDTH, CARGO_HEIGHT, CARGO_RADIUS)
      .fill({ color: COLOR.c10, alpha: 0.8 })
      .stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })
    if (this.capacity <= 0) return

    const innerWidth = CARGO_WIDTH - CARGO_PADDING * 2
    const innerHeight = CARGO_HEIGHT - CARGO_PADDING * 2
    const gap = this.capacity > 64 ? 0 : this.capacity > 32 ? 1 : 2
    const segmentWidth = (innerWidth - gap * (this.capacity - 1)) / this.capacity
    const radius = segmentWidth >= 6 ? 2 : segmentWidth >= 3 ? 1 : 0
    for (let i = 0; i < this.capacity; i += 1) {
      const x = left + CARGO_PADDING + i * (segmentWidth + gap)
      const filled = i < this.used
      const color = filled ? this.colors[i] ?? COLOR.orange80 : COLOR.c20
      graphics
        .roundRect(x, -innerHeight * 0.5, segmentWidth, innerHeight, radius)
        .fill({ color, alpha: filled ? 0.95 : 0.85 })
    }
  }
}

/** Shared bottom HUD: speed, fuel, cargo, hull and energy sectioned gauges. */
export class ShipHud extends Container {
  private readonly speedArc = new StatArc('icon.engine', COLOR.cerulean)
  private readonly fuelArc = new StatArc('icon.fuel_tank', COLOR.orange80)
  private readonly cargo = new CargoGauge()
  private readonly hullArc = new StatArc('icon.hull', COLOR.ice)
  private readonly energyArc = new StatArc('icon.generator', COLOR.orange60)
  private readonly items = [this.speedArc, this.fuelArc, this.cargo, this.hullArc, this.energyArc]
  private readonly widths = [ARC_SIZE, ARC_SIZE, CARGO_WIDTH, ARC_SIZE, ARC_SIZE]

  constructor() {
    super()
    this.addChild(...this.items)
    this.layout(HUD_BASE_WIDTH)
  }

  public setValues(values: ShipHudValues, animate = true) {
    this.speedArc.setRatio(ratioOf(values.speed, values.speedMax), animate)
    this.speedArc.setValue(values.speed)
    this.fuelArc.setRatio(ratioOf(values.fuel, values.fuelMax), animate)
    this.fuelArc.setValue(values.fuel)
    this.hullArc.setRatio(ratioOf(values.hull, values.hullMax), animate)
    this.hullArc.setValue(values.hull)
    this.energyArc.setRatio(ratioOf(values.energy, values.energyMax), animate)
    this.energyArc.setValue(values.energy)
  }

  public setCargo(used: number, capacity: number, stacks?: readonly CargoSection[]) {
    this.cargo.setCargo(used, capacity, stacks)
  }

  public update(deltaMS: number) {
    this.speedArc.update(deltaMS)
    this.fuelArc.update(deltaMS)
    this.hullArc.update(deltaMS)
    this.energyArc.update(deltaMS)
  }

  /** Centers the row at the container origin, scaling it down to fit `maxWidth`. */
  public layout(maxWidth: number) {
    const scale = maxWidth > 0 && maxWidth < HUD_BASE_WIDTH ? maxWidth / HUD_BASE_WIDTH : 1
    this.scale.set(scale)
    let cursor = -HUD_BASE_WIDTH * 0.5
    for (let i = 0; i < this.items.length; i += 1) {
      const width = this.widths[i]
      this.items[i].position.set(cursor + width * 0.5, 0)
      cursor += width + HUD_GAP
    }
  }
}
