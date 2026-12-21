import { Container, Graphics, Sprite, Text } from 'pixi.js'

export const UI_FONT = 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif'

export interface LabelOptions {
  size?: number
  color?: number
  alpha?: number
  letterSpacing?: number
  weight?: 'normal' | 'bold'
  anchor?: number
}

export function createLabel(text: string, options: LabelOptions = {}) {
  const label = new Text({
    text,
    anchor: options.anchor ?? 0,
    style: {
      fontFamily: UI_FONT,
      fontSize: options.size ?? 14,
      fill: options.color ?? 0xd4e8ec,
      fontWeight: options.weight ?? 'normal',
      letterSpacing: options.letterSpacing ?? 0,
    },
  })
  if (options.alpha !== undefined) label.alpha = options.alpha
  return label
}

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
        fill: this.primary ? 0x0a0c14 : 0xd4e8ec,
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
      this.bg.fill({ color: this.hovered ? 0xffc08a : 0xec9c5d })
    } else {
      this.bg.fill({ color: this.hovered ? 0x2e354f : 0x0a0c14, alpha: this.hovered ? 0.92 : 0.72 })
      this.bg.stroke({ width: 1, color: this.hovered ? 0xd4e8ec : 0x677faa, alpha: 0.85 })
    }
  }
}

/** Scales a sprite so it covers the whole viewport (like CSS `object-fit: cover`). */
export function fitCover(sprite: Sprite, width: number, height: number) {
  const { width: textureWidth, height: textureHeight } = sprite.texture
  const scale = Math.max(width / textureWidth, height / textureHeight)
  sprite.scale.set(scale)
  sprite.position.set((width - textureWidth * scale) / 2, (height - textureHeight * scale) / 2)
}

/** Full-bleed image background with a dark tint for UI contrast. */
export class Backdrop extends Container {
  private readonly image: Sprite
  private readonly shade = new Graphics()
  private readonly dim: number

  constructor(alias: string, dim = 0.25) {
    super()
    this.dim = dim
    this.image = Sprite.from(alias)
    this.addChild(this.image, this.shade)
  }

  public layout(width: number, height: number) {
    fitCover(this.image, width, height)
    this.shade.clear().rect(0, 0, width, height).fill({ color: 0x05060a, alpha: this.dim })
  }
}

/** Deterministically scattered background stars. */
export class Starfield extends Container {
  private readonly stars: { x: number, y: number, size: number, alpha: number }[] = []
  private readonly graphics = new Graphics()

  constructor(count = 180) {
    super()
    let seed = 0x5eed
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0x100000000
    }
    for (let i = 0; i < count; i += 1) {
      this.stars.push({
        x: random(),
        y: random(),
        size: random() < 0.85 ? 1 : 2,
        alpha: 0.25 + random() * 0.65,
      })
    }
    this.addChild(this.graphics)
  }

  public layout(width: number, height: number) {
    this.graphics.clear()
    for (const star of this.stars) {
      this.graphics
        .circle(star.x * width, star.y * height, star.size)
        .fill({ color: 0xd4e8ec, alpha: star.alpha })
    }
  }
}
