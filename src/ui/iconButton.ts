import { Application, Container, Graphics, Rectangle, Sprite, Text } from 'pixi.js'
import type { DestroyOptions, Texture, Ticker } from 'pixi.js'

import { inject } from '~/utils/inject'
import { UI_FONT } from '~/ui/label'
import { COLOR } from '~/ui/const'

const HOVER_FADE_SPEED = 0.007
const BUTTON_RADIUS = 10
const TEXTURE_PADDING = 26
const BUTTON_SIZES = [100, 86, 64, 48]

export type Component = Container

export interface IconButtonOptions {
  alias: string
  label: string
  onClick: () => void
  size?: number
}

interface IconButtonTextureSet {
  idle: Texture
  hover: Texture
  active: Texture
}

/** Shared cache of pre-rendered button textures, one set per size. */
class IconButtonTextures {
  private static singleton: IconButtonTextures | null = null
  private readonly cache = new Map<number, IconButtonTextureSet>()

  public static getInstance(): IconButtonTextures {
    if (!IconButtonTextures.singleton) {
      IconButtonTextures.singleton = new IconButtonTextures()
    }
    return IconButtonTextures.singleton
  }

  public get(size: number): IconButtonTextureSet {
    const cached = this.cache.get(size)
    if (cached) return cached
    const app = inject(Application)
    const textures = {
      idle: this.render(app, size, 'idle'),
      hover: this.render(app, size, 'hover'),
      active: this.render(app, size, 'active'),
    }
    this.cache.set(size, textures)
    return textures
  }

  private render(app: Application, size: number, state: 'idle' | 'hover' | 'active'): Texture {
    const half = size / 2
    const container = new Container()
    let glow: Sprite | null = null

    if (state === 'hover') {
      glow = Sprite.from('blur_rect_rounded')
      glow.anchor.set(0.5)
      glow.setSize(size)
      glow.tint = COLOR.c60
      container.addChild(glow)
    }

    const face = new Graphics().roundRect(-half, -half, size, size, BUTTON_RADIUS)
    if (state === 'active') {
      face.fill({ color: COLOR.orange60, alpha: 0.18 })
      face.stroke({ width: 1, color: COLOR.orange60, alpha: 0.95 })
    } else {
      face.fill({ color: COLOR.c10, alpha: 0.72 })
      face.stroke({ width: 1, color: COLOR.c60, alpha: 0.7 })
    }
    container.addChild(face)

    const texture = app.renderer.generateTexture({
      target: container,
      frame: new Rectangle(
        -half - TEXTURE_PADDING,
        -half - TEXTURE_PADDING,
        size + TEXTURE_PADDING * 2,
        size + TEXTURE_PADDING * 2,
      ),
    })

    container.removeChildren()
    glow?.destroy()
    face.destroy({ context: true })
    container.destroy()
    return texture
  }
}

const iconButtonTextures = IconButtonTextures.getInstance()

/** Square icon button with a small caption, used by the hangar menu column. */
export class IconButton extends Container {
  private readonly textures: IconButtonTextureSet
  private readonly base: Sprite
  private readonly hover: Sprite
  private readonly icon: Sprite
  private readonly labelLayer = new Container()
  private readonly text: Text
  private readonly size: number
  private readonly ticker = inject(Application).ticker
  private labelText: string
  private customLabel: Component | null = null
  private hovered = false
  private active = false
  private enabled = true
  private hoverTarget = 0
  private ticking = false

  constructor(options: IconButtonOptions) {
    super()
    const requested = options.size ?? 100
    this.size = BUTTON_SIZES.reduce((best, size) => {
      const bestDiff = best > requested ? best - requested : requested - best
      const sizeDiff = size > requested ? size - requested : requested - size
      return sizeDiff < bestDiff ? size : best
    })
    this.textures = iconButtonTextures.get(this.size)
    this.base = new Sprite(this.textures.idle)
    this.base.anchor.set(0.5)
    this.hover = new Sprite(this.textures.hover)
    this.hover.anchor.set(0.5)
    this.hover.alpha = 0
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
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 1,
        fill: COLOR.ice,
      },
    })
    this.labelLayer.position.set(0, this.size / 2 - 10)
    this.labelLayer.addChild(this.text)

    const half = this.size / 2
    this.hitArea = new Rectangle(-half, -half, this.size, this.size)
    this.eventMode = 'static'
    this.cursor = 'pointer'
    this.on('pointerover', () => {
      if (!this.enabled) return
      this.hovered = true
      if (!this.active) this.fadeIn()
    })
    this.on('pointerout', () => {
      this.hovered = false
      if (!this.active) this.fadeOut()
    })
    this.on('pointertap', () => {
      this.hovered = false
      this.resetHover()
      if (this.enabled) options.onClick()
    })

    this.addChild(this.base, this.hover, this.icon, this.labelLayer)
  }

  public setLabel(label: string | Component) {
    if (typeof label === 'string') {
      const text = label.toUpperCase()
      if (this.customLabel) {
        this.customLabel.removeFromParent()
        this.customLabel.destroy({ children: true })
        this.customLabel = null
        this.labelLayer.addChild(this.text)
      }
      if (text === this.labelText) return
      this.labelText = text
      this.text.text = text
      return
    }
    if (label === this.customLabel) return
    if (this.customLabel) {
      this.customLabel.removeFromParent()
      this.customLabel.destroy({ children: true })
    } else {
      this.text.removeFromParent()
    }
    this.customLabel = label
    this.labelLayer.addChild(label)
  }

  public setActive(active: boolean) {
    if (this.active === active) return
    this.active = active
    this.base.texture = active ? this.textures.active : this.textures.idle
    if (active) {
      this.resetHover()
    } else if (this.hovered && this.enabled) {
      this.fadeIn()
    }
  }

  public setEnabled(enabled: boolean) {
    if (this.enabled === enabled) return
    this.enabled = enabled
    this.cursor = enabled ? 'pointer' : 'default'
    if (!enabled) {
      this.hovered = false
      this.resetHover()
    }
    this.alpha = enabled ? 1 : 0.32
  }

  public override destroy(options?: DestroyOptions) {
    this.stopTicking()
    super.destroy(options)
  }

  protected fadeIn() {
    this.tweenHoverTo(1)
  }

  protected fadeOut() {
    this.tweenHoverTo(0)
  }

  private tweenHoverTo(target: number) {
    this.hoverTarget = target
    if (this.hover.alpha === target) {
      this.stopTicking()
      return
    }
    if (this.ticking) return
    this.ticking = true
    this.ticker.add(this.tick)
  }

  private readonly tick = (ticker: Ticker) => {
    const step = ticker.deltaMS * HOVER_FADE_SPEED
    const current = this.hover.alpha
    const target = this.hoverTarget
    if (current < target) {
      const next = current + step
      this.hover.alpha = next >= target ? target : next
    } else if (current > target) {
      const next = current - step
      this.hover.alpha = next <= target ? target : next
    }
    if (this.hover.alpha === target) {
      this.stopTicking()
    }
  }

  private resetHover() {
    this.stopTicking()
    this.hoverTarget = 0
    this.hover.alpha = 0
  }

  private stopTicking() {
    if (!this.ticking) return
    this.ticking = false
    this.ticker.remove(this.tick)
  }
}
