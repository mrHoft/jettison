import { Graphics, Sprite, Texture } from 'pixi.js'

import { SPACE_OBJECTS } from '~/data/spaceObjects'
import { SpaceLocation } from '~/game/locations'
import { PROPS } from '~/game/props'
import { COLOR } from '~/ui/const'

const { alias, animation: { frameTime } } = SPACE_OBJECTS.wormhole
const { triggerPadding } = PROPS.asteroidSector.wormhole

/** Animated wormhole rift that can be entered with the shared landing mechanics. */
export class Wormhole extends SpaceLocation {
  private readonly sprite: Sprite
  private readonly frames: Texture[]
  private readonly ring = new Graphics()
  private elapsed = 0
  private frameIndex = 0

  constructor(radius: number, name = 'Wormhole', description = 'Collapsing rift · Emergency transit') {
    super({
      kind: 'wormhole',
      name,
      description,
      bodyRadius: radius,
      triggerRadius: radius + triggerPadding,
      interactive: true,
      orbitRadius: 0,
      orbitAngle: 0,
      orbitSpeed: 0,
    })

    this.frames = alias.map(frame => Texture.from(frame))
    this.sprite = new Sprite(this.frames[0])
    this.sprite.anchor.set(0.5)
    const scale = (radius * 2) / this.frames[0].width
    this.sprite.scale.set(scale)
    this.addChild(this.ring, this.sprite)
  }

  public update(deltaSeconds: number) {
    this.time += deltaSeconds
    this.elapsed += deltaSeconds * 1000
    while (this.elapsed >= frameTime) {
      this.elapsed -= frameTime
      this.frameIndex = (this.frameIndex + 1) % this.frames.length
      this.sprite.texture = this.frames[this.frameIndex]
    }

    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.4)
    const ring = this.ring
    ring.clear()
    ring
      .circle(0, 0, this.triggerRadius)
      .stroke({
        width: 1.5,
        color: this.nearby ? COLOR.orange80 : COLOR.cerulean,
        alpha: this.nearby ? 0.5 + 0.25 * pulse : 0.12 + 0.08 * pulse,
      })
    if (this.nearby) {
      ring.circle(0, 0, this.bodyRadius + 6).stroke({ width: 2, color: COLOR.orange80, alpha: 0.35 })
    }
  }
}
