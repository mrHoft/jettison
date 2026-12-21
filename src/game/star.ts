import { Container, Graphics, Sprite } from 'pixi.js'

/** Central star of the star system with a soft pulsing glow. */
export class SystemStar extends Container {
  private readonly glow = new Graphics()
  private readonly sprite: Sprite
  private time = 0

  constructor(frame: string, radius: number, color: number) {
    super()
    this.sprite = Sprite.from(frame)
    this.sprite.anchor.set(0.5)
    const scale = (radius * 2) / this.sprite.texture.width
    this.sprite.scale.set(scale)

    this.glow
      .circle(0, 0, radius * 1.75)
      .fill({ color, alpha: 0.07 })
      .circle(0, 0, radius * 1.28)
      .fill({ color, alpha: 0.12 })

    this.addChild(this.glow, this.sprite)
  }

  public update(deltaSeconds: number) {
    this.time += deltaSeconds
    this.sprite.rotation += deltaSeconds * 0.04
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 1.3)
    this.glow.alpha = 0.72 + 0.28 * pulse
  }
}
