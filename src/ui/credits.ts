import { Application, Container, Rectangle, Sprite, type Text, type Ticker, type DestroyOptions } from 'pixi.js'

import { profile } from '~/game/profile'
import { inject } from '~/utils/inject'
import { COLOR } from '~/ui/const'
import { formatCredits } from '~/ui/format'
import { createLabel } from '~/ui/label'

const PROPS = {
  icon: {
    size: 24,
    gap: 20
  },
  devCredits: 1000,
  bounce: {
    scale: 0.2,
    duration: 260
  }
}

/** Top-right credit balance: currency icon followed by the formatted amount. */
export class Credits extends Container {
  private readonly icon = Sprite.from('icon.credits')
  private readonly valueText: Text
  private readonly ticker = inject(Application).ticker
  private bounceElapsed = 0
  private bouncing = false

  constructor() {
    super()
    this.valueText = createLabel('', { size: 20, color: COLOR.orange80, letterSpacing: 1, weight: 'bold' })
    this.valueText.anchor.set(0.5)
    this.icon.anchor.set(0.5)
    this.icon.tint = COLOR.c80
    const { width, height } = this.icon.texture
    this.icon.scale.set(PROPS.icon.size / Math.max(width, height))
    this.addChild(this.icon, this.valueText)
    this.layout()
    if (import.meta.env.DEV) {
      this.eventMode = 'static'
      this.cursor = 'pointer'
      this.on('pointertap', () => {
        profile.earn(PROPS.devCredits)
        this.setCredits(profile.credits)
      })
    }
  }

  public setCredits(value: number) {
    this.valueText.text = formatCredits(value)
    this.layout()
    this.bounce()
  }

  public layout() {
    const { width, height } = this.valueText.getLocalBounds()
    this.valueText.position.set(-width * 0.5, height * 0.5)
    this.icon.position.set(-width - PROPS.icon.gap, height * 0.5)
    const left = -width - PROPS.icon.gap - PROPS.icon.size
    this.hitArea = new Rectangle(left, -PROPS.icon.size * 0.5, -left, height + PROPS.icon.size)
  }

  private bounce() {
    this.bounceElapsed = 0
    this.valueText.scale.set(1 + PROPS.bounce.scale)
    if (this.bouncing) return
    this.bouncing = true
    this.ticker.add(this.tickBounce)
  }

  private readonly tickBounce = (ticker: Ticker) => {
    this.bounceElapsed += ticker.deltaMS
    const progress = this.bounceElapsed / PROPS.bounce.duration
    if (progress >= 1) {
      this.valueText.scale.set(1)
      this.stopBounce()
      return
    }
    const remaining = 1 - progress
    this.valueText.scale.set(1 + PROPS.bounce.scale * remaining * remaining)
  }

  private stopBounce() {
    if (!this.bouncing) return
    this.bouncing = false
    this.ticker.remove(this.tickBounce)
  }

  public override destroy(options?: DestroyOptions) {
    this.stopBounce()
    super.destroy(options)
  }
}
