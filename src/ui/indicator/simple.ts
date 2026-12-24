import { Container, Graphics, Sprite, type Text } from 'pixi.js'

import type { Indicator } from './types'
import { COLOR } from '~/ui/const'
import { createLabel } from '~/ui/label'

const PROPS = {
  size: 58,
  radius: 10,
  icon: { size: 24 }
}

/** Compact numeric stat badge: icon with its value underneath. */
export class SimpleIndicator extends Container implements Indicator {
  private valueText: Text
  public readonly dms = { width: PROPS.size, height: PROPS.size }

  constructor(alias: string, color: number) {
    super()
    const bg = new Graphics()
      .roundRect(-PROPS.size * 0.5, -PROPS.size * 0.5, PROPS.size, PROPS.size, PROPS.radius)
      .fill({ color: COLOR.c10, alpha: 0.8 })
      .stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })
    const icon = Sprite.from(alias)
    icon.anchor.set(0.5)
    icon.tint = color
    icon.alpha = 0.9
    const { width, height } = icon.texture
    const scale = PROPS.icon.size / Math.max(width, height)
    icon.scale.set(scale)
    icon.position.set(0, -9)
    this.valueText = createLabel('0', { size: 11, color: COLOR.orange80, weight: 'bold', anchor: 0.5 })
    this.valueText.position.set(0, 15)
    this.addChild(bg, icon, this.valueText)
  }

  public setValue(value: number | string) {
    if (this.valueText.text === value) return
    this.valueText.text = value
  }
}
