import { Container, Graphics, Sprite, Texture } from 'pixi.js'

import { anchorToLocal, type EngineAnchor, type ShipScheme } from '~/data/ship.scheme'
import type { FlightControls } from '~/game/flight'
import { PROPS } from '~/game/props'
import { COLOR } from '~/ui/const'
import { clamp } from '~/utils/math'
import { Random } from '~/utils/random'

const { jetFrames: jetFrameAliases, damage: damageProps } = PROPS.shipView

let jetFrames: Texture[] | null = null

function getJetFrames(): Texture[] {
  if (!jetFrames) jetFrames = jetFrameAliases.map(alias => Texture.from(alias))
  return jetFrames
}

interface Jet {
  sprite: Sprite
  widthScale: number
  phase: number
  anchorX: number
}

interface DamagePatch {
  x: number
  y: number
  radius: number
  threshold: number
  lobes: Array<{ x: number; y: number; radius: number }>
}

function hashShipId(shipId: string): number {
  let hash = 2166136261
  for (let i = 0; i < shipId.length; i += 1) {
    hash ^= shipId.charCodeAt(i)
    hash = (hash * 16777619) | 0
  }
  return hash >>> 0
}

/**
 * Renders a ship hull with its engine jets. The view lives in ship-frame
 * coordinates (200x200), centered on the origin.
 */
export class ShipView extends Container {
  private readonly hull: Sprite
  private readonly damageOverlay: Sprite
  private readonly damageMask = new Graphics()
  private readonly damagePatches: DamagePatch[] = []
  private readonly mains: Jet[] = []
  private readonly sides: Jet[] = []
  private time = 0
  private tilt = 1
  private hullRatio = 1
  private maskedDamage = -1
  private damageFlash = 0

  constructor(shipId: string, scheme: ShipScheme) {
    super()
    const frames = getJetFrames()
    const frameWidth = frames[0].width || 40

    // Hull first so every jet stream renders on top of the ship
    this.hull = Sprite.from(shipId)
    this.hull.anchor.set(0.5)
    this.addChild(this.hull)

    this.damageOverlay = Sprite.from(shipId)
    this.damageOverlay.anchor.set(0.5)
    this.damageOverlay.tint = COLOR.red
    this.damageOverlay.alpha = damageProps.alpha
    this.damageOverlay.visible = false
    this.damageOverlay.mask = this.damageMask
    this.addChild(this.damageOverlay, this.damageMask)
    this.createDamagePatches(shipId)

    const addJet = (anchor: EngineAnchor, side: boolean, index: number): Jet => {
      const sprite = Sprite.from(frames[0])
      sprite.anchor.set(0.5, 0)
      const local = anchorToLocal(anchor)
      sprite.position.set(local.x, local.y)
      sprite.rotation = side ? (anchor.x < 0.5 ? Math.PI / 4 : -Math.PI / 4) : 0
      const widthScale = anchor.w / frameWidth
      sprite.scale.set(widthScale)
      sprite.visible = false
      this.addChild(sprite)
      return { sprite, widthScale, phase: index * 1.7, anchorX: anchor.x }
    }

    scheme.engine.main.forEach((anchor, index) => this.mains.push(addJet(anchor, false, index)))
    scheme.engine.side.forEach((anchor, index) => this.sides.push(addJet(anchor, true, index)))
  }

  public update(deltaMS: number, controls: FlightControls, hullRatio = 1) {
    this.time += deltaMS
    const frames = getJetFrames()
    const thrust = clamp(controls.thrust, 0, 1)
    const brake = clamp(controls.brake, 0, 1)
    const turn = clamp(controls.turn, -1, 1)

    // Bank/tilt the hull slightly while turning
    const targetTilt = 1 - Math.abs(turn) * 0.05
    this.tilt += (targetTilt - this.tilt) * Math.min(1, deltaMS / 90)
    this.hull.scale.set(this.tilt, 1)

    this.mains.forEach(jet => this.animateJet(jet, thrust, frames))
    this.sides.forEach(jet => {
      const isLeft = jet.anchorX < 0.5
      const turnStrength = isLeft ? Math.max(0, turn) : Math.max(0, -turn)
      this.animateJet(jet, Math.max(brake, turnStrength), frames)
    })
    this.updateDamage(deltaMS, hullRatio)
  }

  private animateJet(jet: Jet, strength: number, frames: Texture[]) {
    const active = strength > 0.05
    jet.sprite.visible = active
    if (!active) return

    const frameDuration = 70 - 35 * strength
    const frameIndex = Math.floor(this.time / frameDuration + jet.phase) % frames.length
    jet.sprite.texture = frames[frameIndex]
    jet.sprite.alpha = 0.55 + strength * 0.45
    jet.sprite.scale.set(jet.widthScale, jet.widthScale * (0.45 + strength * 0.85))
  }

  private createDamagePatches(shipId: string) {
    const rng = new Random(hashShipId(shipId))
    const count = damageProps.patches
    for (let i = 0; i < count; i += 1) {
      const angle = rng.range(0, Math.PI * 2)
      const distance = rng.range(0, damageProps.spread)
      const radius = rng.range(damageProps.minRadius, damageProps.maxRadius)
      const lobes: DamagePatch['lobes'] = []
      const lobeCount = 2 + rng.int(0, 1)
      for (let j = 0; j < lobeCount; j += 1) {
        const lobeAngle = rng.range(0, Math.PI * 2)
        const lobeDistance = radius * rng.range(0.45, 0.9)
        lobes.push({
          x: Math.cos(lobeAngle) * lobeDistance,
          y: Math.sin(lobeAngle) * lobeDistance,
          radius: radius * rng.range(0.45, 0.75),
        })
      }
      this.damagePatches.push({
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        radius,
        threshold: (i + 0.5) / count,
        lobes,
      })
    }
  }

  private updateDamage(deltaMS: number, hullRatio: number) {
    const ratio = clamp(hullRatio, 0, 1)
    if (ratio < this.hullRatio - 0.0001) this.damageFlash = 1
    this.hullRatio = ratio
    const damage = 1 - ratio
    if (damage !== this.maskedDamage) {
      this.maskedDamage = damage
      this.drawDamageMask()
    }
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - deltaMS / 1000 / damageProps.flashTime)
    }
    this.damageOverlay.scale.set(this.tilt, 1)
    this.damageOverlay.visible = damage > 0 || this.damageFlash > 0
    this.damageOverlay.alpha = Math.min(0.95, damageProps.alpha + this.damageFlash * damageProps.flashBoost)
  }

  private drawDamageMask() {
    const graphics = this.damageMask
    graphics.clear()
    const damage = this.maskedDamage
    if (damage <= 0) return
    for (const patch of this.damagePatches) {
      if (patch.threshold > damage) continue
      graphics.circle(patch.x, patch.y, patch.radius).fill(0xffffff)
      for (const lobe of patch.lobes) {
        graphics.circle(patch.x + lobe.x, patch.y + lobe.y, lobe.radius).fill(0xffffff)
      }
    }
  }
}
