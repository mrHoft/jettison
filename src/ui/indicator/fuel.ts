import { Container, Graphics } from 'pixi.js'

import type { Indicator } from '~/ui/indicator/types'
import { COLOR } from '~/ui/const'
import { clamp, round } from '~/utils/math'

const PROPS = {
  size: 64,
  width: 40,
  height: 54,
  top: -26,
  bulge: 3,
  padding: 0,
  gap: 1,
  sections: 8,
  inset: {
    top: 6,
    bottom: 0
  },
  rim: {
    height: 4
  },
  normalColor: COLOR.orange80
}

/** Barrel-shaped fuel tank gauge: horizontal fuel sections inside a banded barrel. */
export class FuelIndicator extends Container implements Indicator {
  private graphics = new Graphics()
  private signature = 0
  public readonly dms = { width: PROPS.size, height: PROPS.height }

  constructor() {
    super()
    this.addChild(this.graphics)
    this.draw(0)
  }

  public setValue(fuel: number | string, max?: number) {
    const ratio = max && max > 0 ? clamp((Number(fuel) || 0) / max, 0, 1) : 0
    const filled = round(ratio * PROPS.sections)
    if (filled === this.signature) return
    this.signature = filled
    this.draw(filled)
  }

  private draw(filled: number) {
    const graphics = this.graphics
    graphics.clear()

    const halfWidth = PROPS.width * 0.5
    const top = PROPS.top
    const bottom = top + PROPS.height
    const mid = top + PROPS.height * 0.5

    // barrel body with bulging sides
    graphics
      .moveTo(-halfWidth, top)
      .bezierCurveTo(-halfWidth - PROPS.bulge, top + (mid - top) * 0.5, -halfWidth - PROPS.bulge, mid + (bottom - mid) * 0.5, -halfWidth, bottom)
      .lineTo(halfWidth, bottom)
      .bezierCurveTo(halfWidth + PROPS.bulge, mid + (bottom - mid) * 0.5, halfWidth + PROPS.bulge, top + (mid - top) * 0.5, halfWidth, top)
      .closePath()
      .stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })

    // bottom rim (behind the barrel body)
    graphics
      .ellipse(0, bottom, halfWidth, PROPS.rim.height)
      .fill({ color: COLOR.c30 })
      .stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })

    // fuel sections
    const innerWidth = PROPS.width - PROPS.padding * 2
    const innerTop = top + PROPS.inset.top
    const innerBottom = bottom - PROPS.inset.bottom
    const innerHeight = innerBottom - innerTop
    const rowHeight = (innerHeight - PROPS.gap * (PROPS.sections - 1)) / PROPS.sections
    for (let i = 0; i < PROPS.sections; i += 1) {
      const y = innerBottom - (i + 1) * rowHeight - i * PROPS.gap
      const active = i < filled
      const color = active ? PROPS.normalColor : COLOR.c20
      graphics.rect(-innerWidth * 0.5, y, innerWidth, rowHeight).fill({ color, alpha: active ? 0.95 : 0.8 })
    }

    // top rim with bung cap
    graphics
      .ellipse(0, top, halfWidth, PROPS.rim.height)
      .fill({ color: COLOR.c30, alpha: 0.9 })
      .stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })
    graphics
      .ellipse(halfWidth * 0.4, top - 1, 4, 2)
      .fill({ color: COLOR.c60, alpha: 0.95 })
  }
}
