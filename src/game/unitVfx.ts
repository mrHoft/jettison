import { Container, Graphics, Sprite, Texture } from 'pixi.js'

import type { ExtractorSystem } from '~/game/extractor'
import type { PlayerShip } from '~/game/player'
import { PROPS } from '~/game/props'
import type { TractorSystem } from '~/game/tractor'

const { extractor: extractorProps, tractor: tractorProps } = PROPS.unitVfx

/** Draws active extractor rays and the tractor beam with its gripper head. */
export class UnitVfx extends Container {
  private readonly rayTexture: Texture
  private readonly rayLayer = new Container()
  private readonly rays: Sprite[] = []
  private readonly ring = new Graphics()
  private readonly dots = new Graphics()
  private readonly gripper: Sprite
  private time = 0

  constructor() {
    super()
    this.rayTexture = Texture.from('texture_ray')
    this.gripper = new Sprite(Texture.from('gripper'))
    this.gripper.anchor.set(0.5)
    this.gripper.tint = tractorProps.color
    this.gripper.visible = false
    this.addChild(this.rayLayer, this.ring, this.dots, this.gripper)
  }

  public update(deltaSeconds: number, ship: PlayerShip, extractor: ExtractorSystem, tractor: TractorSystem) {
    this.time += deltaSeconds
    this.updateExtractor(ship, extractor)
    this.updateTractor(ship, tractor)
  }

  public clear() {
    for (const ray of this.rays) ray.visible = false
    this.ring.clear()
    this.dots.clear()
    this.gripper.visible = false
  }

  private updateExtractor(ship: PlayerShip, extractor: ExtractorSystem) {
    this.ring.clear()
    const target = extractor.target
    const active = extractor.active && target !== null && !target.depleted && extractor.activeUnitCount > 0
    if (!active) {
      for (const ray of this.rays) ray.visible = false
      return
    }

    const anchors = ship.scheme.extractor
    const count = Math.min(extractor.activeUnitCount, anchors.length)
    for (let i = 0; i < count; i += 1) {
      const ray = this.getRay(i)
      const start = ship.getAnchorWorld(anchors[i])
      const dx = target.x - start.x
      const dy = target.y - start.y
      const distance = Math.hypot(dx, dy)
      if (distance <= 0.001) {
        ray.visible = false
        continue
      }

      const width = extractorProps.rayWidth * (0.85 + 0.15 * Math.sin(this.time * extractorProps.pulseRate + i * 1.7))
      ray.visible = true
      ray.position.set(start.x, start.y)
      // The ray texture is a 5x1 cross-section, so its local +y follows the beam.
      ray.rotation = Math.atan2(dy, dx) - Math.PI * 0.5
      ray.scale.set(width / this.rayTexture.width, distance / this.rayTexture.height)
      ray.alpha = extractorProps.alpha * (0.8 + 0.2 * Math.sin(this.time * extractorProps.pulseRate * 1.3 + i * 2.1))
    }
    for (let i = count; i < this.rays.length; i += 1) this.rays[i].visible = false

    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4)
    this.ring
      .circle(target.x, target.y, target.radius + 4)
      .stroke({ width: 1, color: extractorProps.color, alpha: 0.2 + 0.12 * pulse })
  }

  private updateTractor(ship: PlayerShip, tractor: TractorSystem) {
    this.dots.clear()
    const chunk = tractor.target
    if (!tractor.active || !chunk) {
      this.gripper.visible = false
      return
    }

    const dx = chunk.x - ship.body.x
    const dy = chunk.y - ship.body.y
    const distance = Math.hypot(dx, dy)
    if (distance <= 0.001) {
      this.gripper.visible = false
      return
    }

    const angle = Math.atan2(dy, dx)
    const travel = tractor.stage === 'travel'
    const reach = travel ? distance * tractor.travelProgress : distance
    const spacing = tractorProps.dotSpacing
    const flow = (this.time * tractorProps.flowSpeed) % spacing
    if (travel) {
      // Stage 1: the beam front travels outward from the ship toward the mineral.
      for (let d = flow; d < reach; d += spacing) {
        const t = d / distance
        this.dots
          .circle(ship.body.x + dx * t, ship.body.y + dy * t, tractorProps.dotRadius)
          .fill({ color: tractorProps.color, alpha: 0.3 + 0.55 * t })
      }
    } else {
      // Stage 2: dots flow back toward the ship while the mineral is pulled in.
      for (let d = distance - flow; d > 0; d -= spacing) {
        const t = d / distance
        this.dots
          .circle(ship.body.x + dx * t, ship.body.y + dy * t, tractorProps.dotRadius)
          .fill({ color: tractorProps.color, alpha: 0.3 + 0.55 * t })
      }
    }

    const headT = travel ? tractor.travelProgress : 1
    const headX = ship.body.x + dx * headT
    const headY = ship.body.y + dy * headT
    const pulse = 1 + Math.sin(this.time * 10) * tractorProps.headPulse
    this.gripper.visible = true
    this.gripper.position.set(headX, headY)
    this.gripper.rotation = angle - Math.PI * 0.5
    this.gripper.scale.set(tractorProps.headScale * pulse)
    this.gripper.alpha = 0.85
  }

  private getRay(index: number): Sprite {
    while (this.rays.length <= index) {
      const ray = new Sprite(this.rayTexture)
      ray.anchor.set(0.5, 0)
      ray.tint = extractorProps.color
      ray.visible = false
      this.rays.push(ray)
      this.rayLayer.addChild(ray)
    }
    return this.rays[index]
  }
}
