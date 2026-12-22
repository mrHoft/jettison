import { Container, Sprite, type Text } from 'pixi.js'

import { COLOR } from './const'
import { formatCredits } from './format'
import { createLabel } from './label'

const ICON_SIZE = 24
const ICON_GAP = 20

/** Top-right credit balance: currency icon followed by the formatted amount. */
export class Credits extends Container {
  private readonly icon = Sprite.from('icon.credits')
  private readonly valueText: Text

  constructor() {
    super()
    this.valueText = createLabel('', { size: 20, color: COLOR.orange80, letterSpacing: 1, weight: 'bold' })
    this.valueText.anchor.set(1, 0)
    this.icon.anchor.set(0.5)
    this.icon.tint = COLOR.c80
    const { width, height } = this.icon.texture
    this.icon.scale.set(ICON_SIZE / Math.max(width, height))
    this.addChild(this.icon, this.valueText)
    this.layout()
  }

  public setCredits(value: number) {
    this.valueText.text = formatCredits(value)
    this.layout()
  }

  /** Aligns the icon to the left of the right-anchored label. */
  public layout() {
    this.icon.position.set(-this.valueText.width - ICON_GAP, this.valueText.height / 2)
  }
}
