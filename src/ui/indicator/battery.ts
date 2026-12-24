import { Container, Graphics } from 'pixi.js'

import type { Indicator } from './types'
import { COLOR } from '~/ui/const'

const PROPS = {
  size: 52,
  width: 38,
  height: 52,
  radius: 8,
  padding: 4,
  gap: 1,
  sections: 8,
  normalColor: COLOR.orange60,
  top: {
    width: 14,
    height: 4,
    posY: -24
  }
}

/** Battery-view generator gauge: horizontal charge sections relative to max consumption. */
export class BatteryIndicator extends Container implements Indicator {
  private readonly graphics = new Graphics()
  private signature = '0:0'
  public dms = { width: PROPS.size, height: PROPS.height }

  constructor() {
    super()
    this.addChild(this.graphics)
    this.draw(0, false)
  }

  public setValue(generation: number | string, consumption?: number) {
    const value = Number(generation) || 0
    const max = consumption || 0
    const ratio = max > 0 ? value / max : 1
    const filled = Math.min(PROPS.sections, Math.max(0, Math.round(ratio * PROPS.sections)))
    const deficit = max >= value
    const signature = `${filled}:${deficit ? 1 : 0}`
    if (signature === this.signature) return
    this.signature = signature
    this.draw(filled, deficit)
  }

  private draw(filled: number, deficit: boolean) {
    const graphics = this.graphics
    graphics.clear()

    const bodyLeft = -PROPS.width * 0.5
    graphics
      .roundRect(-PROPS.top.width * 0.5, PROPS.top.posY - PROPS.top.height, PROPS.top.width, PROPS.top.height, 2)
      .fill({ color: COLOR.c60, alpha: 0.9 })
    graphics
      .roundRect(bodyLeft, PROPS.top.posY, PROPS.width, PROPS.height, PROPS.radius)
      .fill({ color: COLOR.c10, alpha: 0.8 })
      .stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })

    const innerWidth = PROPS.width - PROPS.padding * 2
    const innerHeight = PROPS.height - PROPS.padding * 2
    const rowHeight = (innerHeight - PROPS.gap * (PROPS.sections - 1)) / PROPS.sections
    const bottom = PROPS.top.posY + PROPS.height - PROPS.padding
    const rowX = bodyLeft + PROPS.padding
    for (let i = 0; i < PROPS.sections; i += 1) {
      const y = bottom - (i + 1) * rowHeight - i * PROPS.gap
      const active = i < filled
      const color = active ? (deficit ? COLOR.red : PROPS.normalColor) : COLOR.c20
      graphics.rect(rowX, y, innerWidth, rowHeight).fill({ color, alpha: active ? 0.95 : 0.8 })
    }
  }
}
