import { Container, Graphics, Sprite, Texture } from 'pixi.js'

import type { HazardKind } from '~/data/types'
import { Random } from '~/utils/random'
import { PROPS } from '~/game/props'
import type { PlayerShip } from '~/game/player'

const HAZARD_SEED = 0x0badc0de

const {
  radiation: {
    lengthFactor: radiationLengthFactor,
    thicknessFactor: radiationThicknessFactor,
    rotation: radiationRotation,
    color: radiationColor,
    drain: radiationDrain,
    firstDelay: radiationFirstDelay,
    duration: radiationDuration,
    cooldown: radiationCooldown,
    speedRange: radiationSpeedRange,
    crackle: radiationCrackle,
  },
  shower: {
    firstDelay: showerFirstDelay,
    duration: showerDuration,
    cooldown: showerCooldown,
  },
  meteor: {
    hitInterval: meteorHitInterval,
    damage: meteorDamage,
    spawnRate: meteorSpawnRate,
    life: meteorLife,
    impact: meteorImpact,
  },
} = PROPS.hazards

interface MeteorStreak {
  x: number
  y: number
  vx: number
  vy: number
  tailX: number
  tailY: number
  life: number
}

interface MeteorImpact {
  sprite: Sprite
  elapsed: number
}

export interface HazardOptions {
  kinds?: HazardKind[]
  seed?: number
}

/**
 * Environmental hazards for open space: a drifting radiation anomaly that
 * drains energy while the ship is inside, and periodic meteorite showers
 * that strike the hull at random intervals.
 */
export class HazardSystem extends Container {
  public radiationDrain = 0
  /** Hull damage applied during the current update (for HUD feedback). */
  public hullDamage = 0

  private readonly radiation = new Container()
  private readonly radiationShape = new Graphics()
  private readonly crackles: Sprite[] = []
  private readonly crackleFrames: Texture[]
  private readonly impactLayer = new Container()
  private readonly impactFrames: Texture[]
  private readonly impacts: MeteorImpact[] = []
  private readonly graphics = new Graphics()
  private readonly kinds: Set<HazardKind>
  private readonly rng: Random
  private readonly meteors: MeteorStreak[] = []
  private viewWidth = 0
  private viewHeight = 0
  private time = 0

  private radX = 0
  private radY = 0
  private radVx = 0
  private radiationActive = false
  private radiationLeft = 0
  private nextRadiation: number

  private showerActive = false
  private showerLeft = 0
  private nextShower: number
  private hitTimer = 0
  private meteorAccumulator = 0

  constructor(options: HazardOptions = {}) {
    super()
    const kinds: HazardKind[] = options.kinds ?? [...PROPS.hazards.kinds]
    this.kinds = new Set(kinds)
    this.rng = new Random(options.seed ?? HAZARD_SEED)
    this.nextRadiation = this.rng.range(radiationFirstDelay[0], radiationFirstDelay[1])
    this.nextShower = this.rng.range(showerFirstDelay[0], showerFirstDelay[1])
    this.radiation.rotation = radiationRotation
    this.crackleFrames = radiationCrackle.frames.map(alias => Texture.from(alias))
    this.radiation.addChild(this.radiationShape)
    for (let i = 0; i < radiationCrackle.count; i += 1) {
      const crackle = new Sprite(this.crackleFrames[0])
      crackle.anchor.set(0.5)
      crackle.tint = radiationColor
      crackle.visible = false
      this.crackles.push(crackle)
      this.radiation.addChild(crackle)
    }
    this.impactFrames = meteorImpact.frames.map(alias => Texture.from(alias))
    this.addChild(this.radiation, this.impactLayer, this.graphics)
  }

  public get isShowerActive(): boolean {
    return this.showerActive
  }

  public get inRadiation(): boolean {
    return this.radiationDrain > 0
  }

  /** Applies the hazards rolled by the current sector generator. */
  public setKinds(kinds: HazardKind[]) {
    this.kinds.clear()
    for (const kind of kinds) this.kinds.add(kind)
    this.radiationActive = false
    this.showerActive = false
    this.meteors.length = 0
    this.clearImpacts()
  }

  /** Stores viewport dimensions used by the hazard wave and meteor streaks. */
  public layout(width: number, height: number) {
    this.viewWidth = width
    this.viewHeight = height
    if (width > 0 && height > 0) this.radY = height * 0.5
  }

  /** Advances hazards and returns the radiation energy drain per second. */
  public update(deltaSeconds: number, ship: PlayerShip): number {
    const dt = deltaSeconds
    this.radiationDrain = 0
    this.hullDamage = 0
    this.time += dt

    if (this.kinds.has('radiation')) {
      this.updateRadiation(dt)
    }

    if (this.kinds.has('meteor-shower')) {
      this.updateMeteorShower(dt, ship)
    }
    this.updateMeteors(dt)
    this.updateImpacts(dt)
    this.draw()

    return this.radiationDrain
  }

  private updateRadiation(dt: number) {
    if (this.viewWidth <= 0 || this.viewHeight <= 0) return

    if (!this.radiationActive) {
      this.nextRadiation -= dt
      if (this.nextRadiation > 0) return
      this.radiationActive = true
      this.radiationLeft = this.rng.range(radiationDuration[0], radiationDuration[1])
      this.radX = this.rng.range(0, this.viewWidth)
      const speed = this.rng.range(radiationSpeedRange[0], radiationSpeedRange[1])
      this.radVx = this.rng.next() < 0.5 ? -speed : speed
    }

    this.radiationLeft -= dt
    this.radX += this.radVx * dt
    this.wrapRadiation()

    // The ship stays centered on screen, so hazards test the viewport center.
    const halfLength = this.viewWidth * radiationLengthFactor * 0.5
    const halfThickness = this.viewHeight * radiationThicknessFactor * 0.5
    const dx = this.viewWidth * 0.5 - this.radX
    const dy = this.viewHeight * 0.5 - this.radY
    const cos = Math.cos(radiationRotation)
    const sin = Math.sin(radiationRotation)
    const localX = dx * cos + dy * sin
    const localY = -dx * sin + dy * cos
    if (Math.abs(localX) <= halfLength && Math.abs(localY) <= halfThickness) {
      this.radiationDrain = radiationDrain
    }

    if (this.radiationLeft <= 0) {
      this.radiationActive = false
      this.nextRadiation = this.rng.range(radiationCooldown[0], radiationCooldown[1])
    }
  }

  private updateMeteorShower(dt: number, ship: PlayerShip) {
    if (!this.showerActive) {
      this.nextShower -= dt
      if (this.nextShower > 0) return
      this.showerActive = true
      this.showerLeft = this.rng.range(showerDuration[0], showerDuration[1])
      this.hitTimer = this.rng.range(meteorHitInterval[0], meteorHitInterval[1])
      this.meteorAccumulator = 0
    }

    this.showerLeft -= dt
    this.meteorAccumulator += meteorSpawnRate * dt
    while (this.meteorAccumulator >= 1) {
      this.meteorAccumulator -= 1
      this.spawnMeteor()
    }

    this.hitTimer -= dt
    while (this.hitTimer <= 0) {
      this.hitTimer += this.rng.range(meteorHitInterval[0], meteorHitInterval[1])
      const damage = this.rng.range(meteorDamage[0], meteorDamage[1])
      const applied = ship.body.damage(damage)
      if (applied > 0) {
        this.hullDamage += applied
        this.spawnImpact()
      }
    }

    if (this.showerLeft <= 0) {
      this.showerActive = false
      this.nextShower = this.rng.range(showerCooldown[0], showerCooldown[1])
    }
  }

  private spawnMeteor() {
    if (this.viewWidth <= 0 || this.viewHeight <= 0) return
    const speed = this.rng.range(500, 860)
    const angle = this.rng.range(0.55, 0.95)
    const vx = -Math.cos(angle) * speed
    const vy = Math.sin(angle) * speed
    const length = this.rng.range(18, 46)
    const fromRight = this.rng.next() < 0.45
    const x = fromRight ? this.viewWidth + 40 : this.rng.range(0, this.viewWidth)
    const y = fromRight ? this.rng.range(-this.viewHeight * 0.1, this.viewHeight) : -40
    this.meteors.push({
      x,
      y,
      vx,
      vy,
      tailX: -(vx / speed) * length,
      tailY: -(vy / speed) * length,
      life: meteorLife,
    })
  }

  private updateMeteors(dt: number) {
    for (let i = this.meteors.length - 1; i >= 0; i -= 1) {
      const meteor = this.meteors[i]
      meteor.x += meteor.vx * dt
      meteor.y += meteor.vy * dt
      meteor.life -= dt
      if (meteor.life <= 0 || meteor.x < -120 || meteor.y > this.viewHeight + 120) {
        this.meteors.splice(i, 1)
      }
    }
  }

  private spawnImpact() {
    if (this.viewWidth <= 0 || this.viewHeight <= 0 || this.impactFrames.length === 0) return
    const sprite = new Sprite(this.impactFrames[0])
    sprite.anchor.set(0.5)
    const angle = this.rng.range(0, Math.PI * 2)
    const radius = this.rng.range(0, meteorImpact.spread)
    sprite.position.set(
      this.viewWidth * 0.5 + Math.cos(angle) * radius,
      this.viewHeight * 0.5 + Math.sin(angle) * radius,
    )
    sprite.rotation = this.rng.range(0, Math.PI * 2)
    const scale = this.rng.range(meteorImpact.scale[0], meteorImpact.scale[1])
    sprite.scale.set(scale)
    this.impactLayer.addChild(sprite)
    this.impacts.push({ sprite, elapsed: 0 })
  }

  private updateImpacts(dt: number) {
    const frames = this.impactFrames
    if (frames.length === 0) return
    for (let i = this.impacts.length - 1; i >= 0; i -= 1) {
      const impact = this.impacts[i]
      impact.elapsed += dt
      const frame = (impact.elapsed / meteorImpact.frameTime) | 0
      if (frame >= frames.length) {
        impact.sprite.destroy()
        this.impacts.splice(i, 1)
        continue
      }
      impact.sprite.texture = frames[frame]
    }
  }

  private clearImpacts() {
    for (const impact of this.impacts) impact.sprite.destroy()
    this.impacts.length = 0
  }

  private drawCrackles(length: number, thickness: number) {
    const frames = this.crackleFrames
    if (frames.length === 0 || this.crackles.length === 0) return
    const frameWidth = frames[0].width || 200
    const frameHeight = frames[0].height || 200
    const spacing = length / this.crackles.length
    const scaleX = spacing / frameWidth * radiationCrackle.scaleX
    const scaleY = thickness / frameHeight * radiationCrackle.scaleY
    for (let i = 0; i < this.crackles.length; i += 1) {
      const sprite = this.crackles[i]
      const frame = ((this.time / radiationCrackle.frameTime + i * 3.4) | 0) % frames.length
      sprite.texture = frames[frame]
      sprite.visible = true
      sprite.position.set(
        -length * 0.5 + spacing * (i + 0.5) + Math.sin(this.time * 2.4 + i * 1.7) * spacing * 0.06,
        Math.sin(this.time * 3.1 + i * 2.3) * thickness * 0.12,
      )
      sprite.scale.set(scaleX, scaleY)
      sprite.alpha = radiationCrackle.alpha * (0.58 + 0.42 * Math.abs(Math.sin(this.time * 4.2 + i * 1.9)))
    }
  }

  private wrapRadiation() {
    if (this.viewWidth <= 0 || this.viewHeight <= 0) return
    const margin = this.viewHeight * radiationThicknessFactor * 0.5
    const span = this.viewWidth + margin * 2
    if (this.radX < -margin) this.radX += span
    else if (this.radX > this.viewWidth + margin) this.radX -= span
  }

  private draw() {
    const g = this.graphics
    g.clear()

    const radiation = this.radiation
    const shape = this.radiationShape
    shape.clear()
    radiation.visible = false
    if (this.kinds.has('radiation') && this.radiationActive && this.viewWidth > 0 && this.viewHeight > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 3)
      const length = this.viewWidth * radiationLengthFactor
      const thickness = this.viewHeight * radiationThicknessFactor
      radiation.visible = true
      radiation.position.set(this.radX, this.radY)
      shape
        .rect(-length * 0.5, -thickness * 0.5, length, thickness)
        .fill({ color: radiationColor, alpha: 0.035 + 0.025 * pulse })
      shape
        .rect(-length * 0.5, -thickness * 0.5, length, thickness)
        .stroke({ width: 2, color: radiationColor, alpha: 0.16 + 0.1 * pulse })
      if (this.inRadiation) {
        shape
          .rect(-length * 0.4, -thickness * 0.2, length * 0.8, thickness * 0.4)
          .stroke({ width: 1, color: radiationColor, alpha: 0.175 * pulse })
      }
      this.drawCrackles(length, thickness)
    }

    for (const meteor of this.meteors) {
      const alpha = meteor.life < 0.35 ? meteor.life / 0.35 : 0.85
      g.moveTo(meteor.x, meteor.y)
        .lineTo(meteor.x + meteor.tailX, meteor.y + meteor.tailY)
        .stroke({ width: 2, color: 0xffd9a0, alpha: 0.85 * alpha })
    }
  }
}
