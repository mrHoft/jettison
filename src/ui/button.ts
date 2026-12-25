import { Container, Graphics, Text } from 'pixi.js'

import { UI_FONT } from '~/ui/label'
import { COLOR } from '~/ui/const'

export interface ButtonOptions {
  label: string
  onClick: () => void
  primary?: boolean
  width?: number
  height?: number
  fontSize?: number
}

/** Simple text button centered on its own origin. */
export class Button extends Container {
  private readonly bg = new Graphics()
  private readonly text: Text
  private readonly w: number
  private readonly h: number
  private readonly primary: boolean
  private labelText: string
  private hovered = false
  private enabled = true

  constructor(options: ButtonOptions) {
    super()
    this.w = options.width ?? 220
    this.h = options.height ?? 46
    this.primary = options.primary ?? false
    this.labelText = options.label.toUpperCase()
    this.text = new Text({
      text: this.labelText,
      anchor: 0.5,
      style: {
        fontFamily: UI_FONT,
        fontSize: options.fontSize ?? 13,
        fontWeight: 'bold',
        letterSpacing: 2,
        fill: this.primary ? COLOR.c10 : COLOR.ice,
      },
    })

    this.eventMode = 'static'
    this.cursor = 'pointer'
    this.on('pointerover', () => {
      if (!this.enabled) return
      this.hovered = true
      this.draw()
    })
    this.on('pointerout', () => {
      this.hovered = false
      this.draw()
    })
    this.on('pointertap', () => {
      if (this.enabled) options.onClick()
    })

    this.addChild(this.bg, this.text)
    this.draw()
  }

  public setLabel(label: string) {
    const text = label.toUpperCase()
    if (text === this.labelText) return
    this.labelText = text
    this.text.text = text
  }

  public setEnabled(enabled: boolean) {
    if (this.enabled === enabled) return
    this.enabled = enabled
    this.cursor = enabled ? 'pointer' : 'default'
    if (!enabled) this.hovered = false
    this.alpha = enabled ? 1 : 0.4
    this.draw()
  }

  private draw() {
    const radius = Math.min(8, this.h / 2)
    this.bg.clear()
    this.bg.roundRect(-this.w / 2, -this.h / 2, this.w, this.h, radius)
    if (this.primary) {
      this.bg.fill({ color: this.hovered ? COLOR.orange80 : COLOR.orange60 })
    } else {
      this.bg.fill({ color: this.hovered ? COLOR.c30 : COLOR.c10, alpha: this.hovered ? 0.92 : 0.72 })
      this.bg.stroke({ width: 1, color: this.hovered ? COLOR.ice : COLOR.c60, alpha: 0.85 })
    }
  }
}
