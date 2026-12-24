import { Container, Graphics, Sprite, type Text } from 'pixi.js'

import type { Indicator } from './types'
import { COLOR } from '~/ui/const'
import { createLabel } from '~/ui/label'
import { clamp, round } from '~/utils/math'

const PROPS = {
  width: 168,
  height: 72,
  segments: 12,
  curve: {
    width: 156,
    height: 58,
  },
  thickness: 6,
  steepness: 8,
  section: {
    gap: 0.0025,
    steps: 4
  },
  icon: {
    size: 32,
    x: 36,
    y: 20
  },
  text: {
    x: 22,
    y: 12
  },
  gainHold: 0.75,
  loseHold: 0.45
}

const ATAN_NORM = Math.atan(PROPS.steepness)

type AtanSegmentState = 'off' | 'on' | 'gain' | 'lose'

/** One segmented arctangent curve gauge. New sections flash green, lost sections flash red. */
export class StatAtan extends Container implements Indicator {
  private graphics = new Graphics()
  private icon: Sprite
  private valueText: Text
  private normalColor: number
  private states: AtanSegmentState[] = new Array(PROPS.segments).fill('off')
  private timers: number[] = new Array(PROPS.segments).fill(0)
  private target = 0
  public readonly dms = { width: PROPS.width, height: PROPS.height }

  constructor(alias: string, color: number, flip?: boolean) {
    super()
    this.normalColor = color
    this.icon = Sprite.from(alias)
    this.icon.anchor.set(0.5)
    this.icon.tint = color
    this.icon.alpha = 0.85
    const { width, height } = this.icon.texture
    const scale = PROPS.icon.size / Math.max(width, height)
    this.icon.scale.set(scale)
    this.icon.position.set(flip ? PROPS.icon.x : -PROPS.icon.x, PROPS.icon.y)
    this.valueText = createLabel('', { size: 10, color, alpha: 0.95, weight: 'bold', anchor: 0.5 })
    this.valueText.position.set(flip ? (PROPS.width >> 1) - PROPS.text.x : PROPS.text.x - PROPS.width >> 1, PROPS.text.y - PROPS.height >> 1)
    this.addChild(this.graphics, this.icon, this.valueText)
    this.draw(flip)
  }

  public setValue(value: number | string) {
    const text = typeof value === 'number' ? `${round(value)}` : value
    if (this.valueText.text === text) return
    this.valueText.text = text
  }

  public setRatio(ratio: number, animate = true) {
    const next = ((clamp(ratio, 0, 1) * PROPS.segments) + 0.5) | 0
    if (next === this.target && animate) return

    const previous = this.target
    this.target = next

    if (!animate) {
      for (let i = 0; i < PROPS.segments; i += 1) {
        this.states[i] = i < next ? 'on' : 'off'
        this.timers[i] = 0
      }
      this.draw()
      return
    }

    if (next > previous) {
      for (let i = previous; i < next; i += 1) {
        this.states[i] = 'gain'
        this.timers[i] = PROPS.gainHold
      }
    } else if (next < previous) {
      for (let i = next; i < previous; i += 1) {
        this.states[i] = 'lose'
        this.timers[i] = PROPS.loseHold
      }
    }
    this.draw()
  }

  public update(deltaMS: number) {
    if (deltaMS <= 0) return
    let changed = false
    for (let i = 0; i < PROPS.segments; i += 1) {
      if (this.timers[i] <= 0) continue
      this.timers[i] -= deltaMS * 0.001
      if (this.timers[i] > 0) continue
      this.timers[i] = 0
      if (this.states[i] === 'gain') this.states[i] = 'on'
      else if (this.states[i] === 'lose') this.states[i] = 'off'
      changed = true
    }
    if (changed) this.draw()
  }

  private draw(flip?: boolean) {
    this.graphics.clear()
    const step = 1 / PROPS.segments
    for (let i = 0; i < PROPS.segments; i += 1) {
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
      const start = i * step + PROPS.section.gap
      const end = (i + 1) * step - PROPS.section.gap
      for (let j = 0; j <= PROPS.section.steps; j += 1) {
        const t = start + (end - start) * (j / PROPS.section.steps)
        const x = -PROPS.curve.width * 0.5 + t * PROPS.curve.width
        const y = PROPS.curve.height * 0.5 - (Math.atan(PROPS.steepness * t) / ATAN_NORM) * PROPS.curve.height
        if (j === 0) this.graphics.moveTo(x, y)
        else this.graphics.lineTo(x, y)
      }
      this.graphics.stroke({ width: PROPS.thickness + (PROPS.segments - i), color, alpha })
    }
    if (flip) this.graphics.scale.x = -1
  }
}
