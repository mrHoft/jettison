import { Container, Graphics } from 'pixi.js'

import type { HazardKind } from '~/data/types'
import { Random } from '~/utils/random'
import type { PlayerShip } from '~/game/player'

const HAZARD_SEED = 0x0badc0de

/** Rectangular radiation wave dimensions relative to the viewport. */
const RADIATION_LENGTH_FACTOR = 1.5
const RADIATION_THICKNESS_FACTOR = 0.2
const RADIATION_ROTATION = Math.PI / 4
const RADIATION_COLOR = 0xff5733
/** Energy drained per second while inside the radiation anomaly. */
const RADIATION_DRAIN = 8
const RADIATION_FIRST_DELAY: [number, number] = [14, 26]
const RADIATION_DURATION: [number, number] = [12, 21]
const RADIATION_COOLDOWN: [number, number] = [18, 32]
const RADIATION_SPEED_RANGE: [number, number] = [25, 45]

const SHOWER_FIRST_DELAY: [number, number] = [22, 34]
const SHOWER_DURATION: [number, number] = [3.5, 5.5]
const SHOWER_COOLDOWN: [number, number] = [20, 35]
const METEOR_HIT_INTERVAL: [number, number] = [0.75, 1.5]
const METEOR_DAMAGE: [number, number] = [10, 20]
const METEOR_SPAWN_RATE = 16
const METEOR_LIFE = 2.6

interface MeteorStreak {
  x: number
  y: number
  vx: number
  vy: number
  tailX: number
  tailY: number
  life: number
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

  private readonly radiation = new Graphics()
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
    const kinds: HazardKind[] = options.kinds ?? ['radiation', 'meteor-shower']
    this.kinds = new Set(kinds)
    this.rng = new Random(options.seed ?? HAZARD_SEED)
    this.nextRadiation = this.rng.range(RADIATION_FIRST_DELAY[0], RADIATION_FIRST_DELAY[1])
    this.nextShower = this.rng.range(SHOWER_FIRST_DELAY[0], SHOWER_FIRST_DELAY[1])
    this.radiation.rotation = RADIATION_ROTATION
    this.addChild(this.radiation, this.graphics)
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
    this.draw()

    return this.radiationDrain
  }

  private updateRadiation(dt: number) {
    if (this.viewWidth <= 0 || this.viewHeight <= 0) return

    if (!this.radiationActive) {
      this.nextRadiation -= dt
      if (this.nextRadiation > 0) return
      this.radiationActive = true
      this.radiationLeft = this.rng.range(RADIATION_DURATION[0], RADIATION_DURATION[1])
      this.radX = this.rng.range(0, this.viewWidth)
      const speed = this.rng.range(RADIATION_SPEED_RANGE[0], RADIATION_SPEED_RANGE[1])
      this.radVx = this.rng.next() < 0.5 ? -speed : speed
    }

    this.radiationLeft -= dt
    this.radX += this.radVx * dt
    this.wrapRadiation()

    // The ship stays centered on screen, so hazards test the viewport center.
    const halfLength = this.viewWidth * RADIATION_LENGTH_FACTOR * 0.5
    const halfThickness = this.viewHeight * RADIATION_THICKNESS_FACTOR * 0.5
    const dx = this.viewWidth * 0.5 - this.radX
    const dy = this.viewHeight * 0.5 - this.radY
    const cos = Math.cos(RADIATION_ROTATION)
    const sin = Math.sin(RADIATION_ROTATION)
    const localX = dx * cos + dy * sin
    const localY = -dx * sin + dy * cos
    if (Math.abs(localX) <= halfLength && Math.abs(localY) <= halfThickness) {
      this.radiationDrain = RADIATION_DRAIN
    }

    if (this.radiationLeft <= 0) {
      this.radiationActive = false
      this.nextRadiation = this.rng.range(RADIATION_COOLDOWN[0], RADIATION_COOLDOWN[1])
    }
  }

  private updateMeteorShower(dt: number, ship: PlayerShip) {
    if (!this.showerActive) {
      this.nextShower -= dt
      if (this.nextShower > 0) return
      this.showerActive = true
      this.showerLeft = this.rng.range(SHOWER_DURATION[0], SHOWER_DURATION[1])
      this.hitTimer = this.rng.range(METEOR_HIT_INTERVAL[0], METEOR_HIT_INTERVAL[1])
      this.meteorAccumulator = 0
    }

    this.showerLeft -= dt
    this.meteorAccumulator += METEOR_SPAWN_RATE * dt
    while (this.meteorAccumulator >= 1) {
      this.meteorAccumulator -= 1
      this.spawnMeteor()
    }

    this.hitTimer -= dt
    while (this.hitTimer <= 0) {
      this.hitTimer += this.rng.range(METEOR_HIT_INTERVAL[0], METEOR_HIT_INTERVAL[1])
      const damage = this.rng.range(METEOR_DAMAGE[0], METEOR_DAMAGE[1])
      this.hullDamage += ship.body.damage(damage)
    }

    if (this.showerLeft <= 0) {
      this.showerActive = false
      this.nextShower = this.rng.range(SHOWER_COOLDOWN[0], SHOWER_COOLDOWN[1])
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
      life: METEOR_LIFE,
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

  private wrapRadiation() {
    if (this.viewWidth <= 0 || this.viewHeight <= 0) return
    const margin = this.viewHeight * RADIATION_THICKNESS_FACTOR * 0.5
    const span = this.viewWidth + margin * 2
    if (this.radX < -margin) this.radX += span
    else if (this.radX > this.viewWidth + margin) this.radX -= span
  }

  private draw() {
    const g = this.graphics
    g.clear()

    const radiation = this.radiation
    radiation.clear()
    radiation.visible = false
    if (this.kinds.has('radiation') && this.radiationActive && this.viewWidth > 0 && this.viewHeight > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 3)
      const length = this.viewWidth * RADIATION_LENGTH_FACTOR
      const thickness = this.viewHeight * RADIATION_THICKNESS_FACTOR
      radiation.visible = true
      radiation.position.set(this.radX, this.radY)
      radiation
        .rect(-length * 0.5, -thickness * 0.5, length, thickness)
        .fill({ color: RADIATION_COLOR, alpha: 0.035 + 0.025 * pulse })
      radiation
        .rect(-length * 0.5, -thickness * 0.5, length, thickness)
        .stroke({ width: 2, color: RADIATION_COLOR, alpha: 0.16 + 0.1 * pulse })
      if (this.inRadiation) {
        radiation
          .rect(-length * 0.4, -thickness * 0.2, length * 0.8, thickness * 0.4)
          .stroke({ width: 1, color: RADIATION_COLOR, alpha: 0.175 * pulse })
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
