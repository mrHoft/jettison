import { Container, Graphics, Sprite, Texture } from 'pixi.js'

import { SECTOR_KINDS } from '~/data/sectors'
import type { HazardKind, SectorKind } from '~/data/types'
import { Random } from '~/utils/random'
import { PROPS } from '~/game/props'
import type { PlayerShip } from '~/game/player'

/** Selects the hazard kinds present in a generated sector using runtime randomness. */
export function rollHazardKinds(kind: SectorKind): HazardKind[] {
  const count = SECTOR_KINDS[kind].hazardCount
  if (count <= 0 || PROPS.hazards.kinds.length === 0) return []
  const rng = new Random(Random.seed())
  const pool = [...PROPS.hazards.kinds]
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i)
    const swap = pool[i]
    pool[i] = pool[j]
    pool[j] = swap
  }
  if (count < pool.length) pool.length = count
  return pool
}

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
  private readonly impactLayer = new Container()
  private readonly impactFrames: Texture[]
  private readonly impacts: MeteorImpact[] = []
  private readonly graphics = new Graphics()
  private readonly kinds: Set<HazardKind>
  private readonly rng: Random
  private readonly meteors: MeteorStreak[] = []
  private viewWidth = 0
  private viewHeight = 0
  private shipX = 0
  private shipY = 0
  private time = 0

  private radX = 0
  private radY = 0
  private radVx = 0
  private radiationActive = false
  private radiationLeft = 0
  private nextRadiation = 0

  private showerActive = false
  private showerLeft = 0
  private nextShower = 0
  private hitTimer = 0
  private meteorAccumulator = 0

  constructor(options: HazardOptions = {}) {
    super()
    const kinds: HazardKind[] = options.kinds ?? [...PROPS.hazards.kinds]
    this.kinds = new Set(kinds)
    this.rng = new Random(Random.seed())
    this.scheduleHazards()
    this.radiation.rotation = radiationRotation
    this.radiation.addChild(this.radiationShape)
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
    this.radiationLeft = 0
    this.radiationDrain = 0
    this.showerActive = false
    this.showerLeft = 0
    this.hitTimer = 0
    this.meteorAccumulator = 0
    this.hullDamage = 0
    this.meteors.length = 0
    this.clearImpacts()
    this.scheduleHazards()
  }

  private scheduleHazards() {
    this.nextRadiation = this.rng.range(radiationFirstDelay[0], radiationFirstDelay[1])
    this.nextShower = this.rng.range(showerFirstDelay[0], showerFirstDelay[1])
  }

  /** Stores viewport dimensions used by the hazard wave and meteor streaks. */
  public layout(width: number, height: number) {
    this.viewWidth = width
    this.viewHeight = height
    if (width > 0 && height > 0) this.radY = height * 0.5
  }

  /**
   * Advances hazards and returns the radiation energy drain per second.
   * `shipX`/`shipY` are the ship's screen-space position; they default to the
   * viewport center for camera-following systems.
   */
  public update(
    deltaSeconds: number,
    ship: PlayerShip,
    shipX = this.viewWidth * 0.5,
    shipY = this.viewHeight * 0.5,
  ): number {
    const dt = deltaSeconds
    this.radiationDrain = 0
    this.hullDamage = 0
    this.time += dt
    this.shipX = shipX
    this.shipY = shipY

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

    const halfLength = this.viewWidth * radiationLengthFactor * 0.5
    const halfThickness = this.viewHeight * radiationThicknessFactor * 0.5
    const dx = this.shipX - this.radX
    const dy = this.shipY - this.radY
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
      this.shipX + Math.cos(angle) * radius,
      this.shipY + Math.sin(angle) * radius,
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
    }

    for (const meteor of this.meteors) {
      const alpha = meteor.life < 0.35 ? meteor.life / 0.35 : 0.85
      g.moveTo(meteor.x, meteor.y)
        .lineTo(meteor.x + meteor.tailX, meteor.y + meteor.tailY)
        .stroke({ width: 2, color: 0xffd9a0, alpha: 0.85 * alpha })
    }
  }
}
