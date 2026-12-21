import { Container, Graphics, Sprite } from 'pixi.js'

import type { Mineral } from '../data/types'
import type { Random } from '../utils/random'

const ASTEROID_FRAMES = [
  'asteroid01', 'asteroid02', 'asteroid03', 'asteroid04',
  'asteroid05', 'asteroid06', 'asteroid07', 'asteroid08',
  'asteroid09', 'asteroid10', 'asteroid11', 'asteroid12',
]

/** Asteroid frames are 200 px wide; this turns collision radius into sprite scale. */
const SPRITE_SCALE_PER_RADIUS = 0.0125
const TAU = 6.283185307179586

/** Mineable asteroid holding one mineral type. */
export class Asteroid extends Container {
  public readonly mineral: Mineral
  public readonly radius: number
  public amount: number
  public readonly maxAmount: number
  public vx = 0
  public vy = 0
  public spin = 0
  /** Orbital motion around the system star; zero radius means free drift. */
  public orbitRadius = 0
  public orbitAngle = 0
  public orbitSpeed = 0
  private progress = 0

  constructor(mineral: Mineral, amount: number, radius: number, rng: Random) {
    super()
    this.mineral = mineral
    this.amount = amount
    this.maxAmount = amount
    this.radius = radius
    this.rotation = rng.range(0, TAU)

    const frame = ASTEROID_FRAMES[rng.int(0, ASTEROID_FRAMES.length - 1)]
    const sprite = Sprite.from(frame)
    sprite.anchor.set(0.5)
    sprite.scale.set(radius * SPRITE_SCALE_PER_RADIUS)
    this.addChild(sprite)
  }

  public get depleted(): boolean {
    return this.amount <= 0
  }

  public update(deltaSeconds: number) {
    if (this.orbitRadius > 0) {
      this.orbitAngle += this.orbitSpeed * deltaSeconds
      const cos = Math.cos(this.orbitAngle)
      const sin = Math.sin(this.orbitAngle)
      this.x = cos * this.orbitRadius
      this.y = sin * this.orbitRadius
      this.vx = -sin * this.orbitRadius * this.orbitSpeed
      this.vy = cos * this.orbitRadius * this.orbitSpeed
    } else {
      this.x += this.vx * deltaSeconds
      this.y += this.vy * deltaSeconds
    }
    this.rotation += this.spin * deltaSeconds
  }

  /** Applies mining power (units/s) and returns whole mineral units extracted. */
  public mine(power: number, deltaSeconds: number): number {
    if (this.amount <= 0 || power <= 0 || deltaSeconds <= 0) return 0
    this.progress += power * deltaSeconds
    let units = 0
    while (this.progress >= 1 && this.amount > 0) {
      this.progress -= 1
      this.amount -= 1
      units += 1
    }
    if (this.amount <= 0) {
      this.amount = 0
      this.progress = 0
    }
    return units
  }
}

const CHUNK_DRAG = 0.7

/** Loose mineral chunk waiting to be pulled in by a tractor beam. */
export class LooseMineral extends Container {
  public readonly mineralId: string
  public readonly amount = 1
  public readonly radius = 8
  public vx = 0
  public vy = 0

  constructor(mineral: Mineral, rng: Random) {
    super()
    this.mineralId = mineral.id
    this.rotation = rng.range(0, TAU)

    const size = rng.range(5.5, 8)
    const shape = new Graphics()
    shape
      .moveTo(0, -size)
      .lineTo(size * 0.8, 0)
      .lineTo(0, size)
      .lineTo(-size * 0.8, 0)
      .closePath()
      .fill({ color: mineral.color, alpha: 0.92 })
      .stroke({ width: 1, color: 0xffffff, alpha: 0.55 })
    this.addChild(shape)
  }

  public update(deltaSeconds: number) {
    this.x += this.vx * deltaSeconds
    this.y += this.vy * deltaSeconds
    const drag = 1 - CHUNK_DRAG * deltaSeconds
    this.vx *= drag
    this.vy *= drag
    this.rotation += deltaSeconds * 0.9
  }
}
