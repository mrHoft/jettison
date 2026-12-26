import { Application, Container, FillGradient, Graphics, Sprite, Texture } from 'pixi.js'
import type { DestroyOptions, Ticker } from 'pixi.js'

import type { Indicator } from '~/ui/indicator/types'
import { COLOR } from '~/ui/const'
import { inject } from '~/utils/inject'
import { clamp } from '~/utils/math'

const PROPS = {
  size: 64,
  radius: 10,
  icon: { size: 48, y: -2 },
  bar: {
    height: 4,
    padding: 6
  },
  heat: {
    minAlpha: 0.2,
    maxAlpha: 0.8
  },
  flash: {
    duration: 450,
    alpha: 0.55
  }
}

/** Ship unit slot badge: rounded icon tile with heat fill, integrity bar and loss flash. */
export class UnitIndicator extends Container implements Indicator {
  public readonly dms = { width: PROPS.size, height: PROPS.size }

  private readonly bg = new Graphics()
  private readonly heat = new Graphics()
  private readonly heatMask = new Graphics()
  private readonly heatGradient: FillGradient
  private readonly icon = new Sprite()
  private readonly integrityBar = new Graphics()
  private readonly flashLayer = new Graphics()
  private readonly ticker = inject(Application).ticker
  private iconAlias: string | null = null
  private heatValue = 0
  private integrityValue = 0
  private flash = 0
  private ticking = false

  constructor(icon: string | null = null, color: number = COLOR.ice) {
    super()
    const half = PROPS.size * 0.5
    this.heatGradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: this.heatColor(PROPS.heat.minAlpha) },
        { offset: 1, color: this.heatColor(PROPS.heat.maxAlpha) }
      ],
      textureSpace: 'local'
    })
    this.heat
      .roundRect(-half, -half, PROPS.size, PROPS.size, PROPS.radius)
      .fill(this.heatGradient)
    this.heat.mask = this.heatMask
    this.heat.visible = false

    this.icon.anchor.set(0.5)
    this.icon.position.set(0, PROPS.icon.y)
    this.icon.tint = color
    this.icon.alpha = 0.9
    this.icon.visible = false

    this.addChild(this.bg, this.heat, this.heatMask, this.icon, this.integrityBar, this.flashLayer)
    this.applyIcon(icon, false)
    this.drawBackground()
    this.drawHeat()
    this.drawIntegrity()
  }

  public setIcon(icon: string | null) {
    this.applyIcon(icon, true)
  }

  public setValue(value: number | string, max?: number) {
    if (typeof value === 'string') {
      this.setIcon(value)
      return
    }
    const scaled = max && max > 0 ? (value / max) * 100 : value
    this.setIntegrity(scaled)
  }

  private applyIcon(icon: string | null, flash: boolean) {
    if (icon === this.iconAlias) return
    const hadIcon = this.iconAlias !== null
    this.iconAlias = icon
    this.setHeat(0)
    if (icon) {
      const texture = Texture.from(icon)
      this.icon.texture = texture
      this.icon.visible = true
      const max = texture.width > texture.height ? texture.width : texture.height
      const scale = max > 0 ? PROPS.icon.size / max : 1
      this.icon.scale.set(scale)
      if (!hadIcon) this.setIntegrity(100)
    } else {
      this.icon.visible = false
      this.setIntegrity(0)
      if (hadIcon && flash) this.flashOnce()
    }
    this.drawBackground()
  }

  public setHeat(value: number) {
    const next = clamp(value, 0, 100)
    if (next === this.heatValue) return
    this.heatValue = next
    this.drawHeat()
  }

  public setIntegrity(value: number) {
    const next = clamp(value, 0, 100)
    if (next === this.integrityValue) return
    this.integrityValue = next
    this.drawIntegrity()
  }

  public override destroy(options?: DestroyOptions) {
    this.stopTicking()
    this.heat.mask = null
    this.heat.clear()
    this.heatGradient.destroy()
    super.destroy(options)
  }

  private heatColor(alpha: number): string {
    const red = COLOR.red
    return `rgba(${(red >> 16) & 255}, ${(red >> 8) & 255}, ${red & 255}, ${alpha})`
  }

  private drawBackground() {
    const half = PROPS.size * 0.5
    const graphics = this.bg
    graphics.clear()
    graphics.roundRect(-half, -half, PROPS.size, PROPS.size, PROPS.radius)
    if (this.iconAlias) {
      graphics.fill({ color: COLOR.c10, alpha: 0.8 }).stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })
    } else {
      graphics.fill({ color: COLOR.c10, alpha: 0.5 }).stroke({ width: 1, color: COLOR.c40, alpha: 0.55 })
    }
  }

  private drawHeat() {
    const ratio = this.heatValue * 0.01
    this.heat.visible = ratio > 0
    this.heatMask.clear()
    if (ratio <= 0) return
    const height = PROPS.size * ratio
    const half = PROPS.size * 0.5
    this.heatMask.rect(-half, half - height, PROPS.size, height).fill(0xffffff)
  }

  private drawIntegrity() {
    const graphics = this.integrityBar
    graphics.clear()
    const half = PROPS.size * 0.5
    const padding = PROPS.bar.padding
    const height = PROPS.bar.height
    const left = -half + padding
    const width = PROPS.size - padding * 2
    const bottom = half - padding
    const top = bottom - height
    graphics.roundRect(left, top, width, height, height * 0.5).fill({ color: COLOR.c20, alpha: 0.9 })
    const ratio = this.integrityValue * 0.01
    if (ratio <= 0) return
    const fillWidth = width * ratio
    const color = this.integrityValue <= 25 ? COLOR.red : this.integrityValue <= 50 ? COLOR.orange80 : COLOR.green
    const radius = fillWidth < height ? fillWidth * 0.5 : height * 0.5
    graphics.roundRect(left, top, fillWidth, height, radius).fill({ color, alpha: 0.95 })
  }

  private flashOnce() {
    this.flash = 1
    this.drawFlash()
    if (this.ticking) return
    this.ticking = true
    this.ticker.add(this.tick)
  }

  private readonly tick = (ticker: Ticker) => {
    this.flash -= ticker.deltaMS / PROPS.flash.duration
    if (this.flash <= 0) {
      this.flash = 0
      this.stopTicking()
    }
    this.drawFlash()
  }

  private drawFlash() {
    const graphics = this.flashLayer
    graphics.clear()
    if (this.flash <= 0) return
    const half = PROPS.size * 0.5
    graphics
      .roundRect(-half, -half, PROPS.size, PROPS.size, PROPS.radius)
      .fill({ color: COLOR.red, alpha: PROPS.flash.alpha * this.flash })
  }

  private stopTicking() {
    if (!this.ticking) return
    this.ticking = false
    this.ticker.remove(this.tick)
  }
}
