import { Application, Container, Sprite, Texture } from 'pixi.js'
import type { DestroyOptions, Ticker } from 'pixi.js'

import { SPACE_OBJECTS } from '~/data/spaceObjects'
import { inject } from '~/utils/inject'

const { alias, animation: { frames, frameTime, spriteRadius } } = SPACE_OBJECTS.star

/** Animated central star built from a `${name}_01`..`${name}_14` texture set. */
export class SystemStar extends Container {
  private readonly sprite: Sprite
  private readonly frames: Texture[]
  private readonly ticker = inject(Application).ticker
  private frameIndex = 0
  private elapsed = 0
  private running = false

  constructor(name: string, radius: number) {
    super()
    if (!alias.includes(name)) {
      throw new Error(`Unknown star "${name}". Expected one of: ${alias.join(', ')}`)
    }

    this.frames = []
    for (let n = 1; n <= frames; n += 1) {
      this.frames.push(Texture.from(`${name}_${n.toString().padStart(2, '0')}`))
    }

    this.sprite = new Sprite(this.frames[0])
    this.sprite.anchor.set(0.5)
    this.sprite.scale.set(radius / spriteRadius)
    this.addChild(this.sprite)
  }

  public start() {
    if (this.running) return
    this.running = true
    this.ticker.add(this.tick)
  }

  public stop() {
    if (!this.running) return
    this.running = false
    this.ticker.remove(this.tick)
  }

  private readonly tick = (ticker: Ticker) => {
    this.elapsed += ticker.deltaMS
    while (this.elapsed >= frameTime) {
      this.elapsed -= frameTime
      this.frameIndex = (this.frameIndex + 1) % this.frames.length
      this.sprite.texture = this.frames[this.frameIndex]
    }
  }

  public override destroy(options?: DestroyOptions) {
    this.stop()
    super.destroy(options)
  }
}
