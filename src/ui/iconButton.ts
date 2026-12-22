import { Container, Graphics, Sprite, Text } from 'pixi.js'

import { UI_FONT } from './label'
import { COLOR } from './const'

export interface IconButtonOptions {
  alias: string
  label: string
  onClick: () => void
  size?: number
}

/** Square icon button with a small caption, used by the hangar menu column. */
export class IconButton extends Container {
  private readonly bg = new Graphics()
  private readonly icon: Sprite
  private readonly text: Text
  private readonly size: number
  private labelText: string
  private hovered = false
  private active = false
  private enabled = true

  constructor(options: IconButtonOptions) {
    super()
    this.size = options.size ?? 100
    this.icon = Sprite.from(options.alias)
    this.icon.tint = COLOR.c80
    this.icon.anchor.set(0.5)
    const max = this.size * 0.64
    const { width, height } = this.icon.texture
    const scale = Math.min(max / width, max / height)
    this.icon.scale.set(scale)
    this.icon.position.set(0, -6)
    this.labelText = options.label.toUpperCase()
    this.text = new Text({
      text: this.labelText,
      anchor: 0.5,
      style: {
        fontFamily: UI_FONT,
        fontSize: 8,
        fontWeight: 'bold',
        letterSpacing: 1,
        fill: COLOR.ice,
      },
    })
    this.text.position.set(0, this.size / 2 - 10)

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
      this.hovered = false
      this.draw()
      if (this.enabled) options.onClick()
    })

    this.addChild(this.bg, this.icon, this.text)
    this.draw()
  }

  public setLabel(label: string) {
    const text = label.toUpperCase()
    if (text === this.labelText) return
    this.labelText = text
    this.text.text = text
  }

  public setActive(active: boolean) {
    if (this.active === active) return
    this.active = active
    this.draw()
  }

  public setEnabled(enabled: boolean) {
    if (this.enabled === enabled) return
    this.enabled = enabled
    this.cursor = enabled ? 'pointer' : 'default'
    if (!enabled) this.hovered = false
    this.alpha = enabled ? 1 : 0.32
    this.draw()
  }

  private draw() {
    const half = this.size / 2
    this.bg.clear()
    this.bg.roundRect(-half, -half, this.size, this.size, 10)
    if (this.active) {
      this.bg.fill({ color: COLOR.orange60, alpha: 0.18 })
      this.bg.stroke({ width: 1, color: COLOR.orange60, alpha: 0.95 })
    } else if (this.hovered) {
      this.bg.fill({ color: COLOR.c30, alpha: 0.9 })
      this.bg.stroke({ width: 1, color: COLOR.ice, alpha: 0.7 })
    } else {
      this.bg.fill({ color: COLOR.c10, alpha: 0.72 })
      this.bg.stroke({ width: 1, color: COLOR.c60, alpha: 0.7 })
    }
  }
}
