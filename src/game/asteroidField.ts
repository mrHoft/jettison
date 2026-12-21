import { Container } from 'pixi.js'

import { MINERALS } from '../data/minerals'
import type { Mineral } from '../data/types'
import { clamp } from '../utils/math'
import { Random } from '../utils/random'
import { Asteroid, LooseMineral } from './asteroid'

const MINERAL_LIST = Object.values(MINERALS)
const MINERAL_WEIGHT = MINERAL_LIST.reduce((sum, mineral) => sum + mineral.rarity, 0)
const DEFAULT_SEED = 0x5eed1234
/** Asteroids per square pixel (76000 px² each). */
const AREA_FACTOR = 0.000013157894736842105

const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0.70710678, 0.70710678],
  [0, 1],
  [-0.70710678, 0.70710678],
  [-1, 0],
  [-0.70710678, -0.70710678],
  [0, -1],
  [0.70710678, -0.70710678],
]

export interface AvoidZone {
  x: number
  y: number
  radius: number
}

/** Owns spawnable asteroids and loose mineral chunks for the space screen. */
export class AsteroidField extends Container {
  public readonly asteroids: Asteroid[] = []
  public readonly chunks: LooseMineral[] = []
  private readonly asteroidLayer = new Container()
  private readonly chunkLayer = new Container()
  private readonly rng = new Random(DEFAULT_SEED)
  private worldWidth = 0
  private worldHeight = 0
  private populated = false

  constructor() {
    super()
    this.addChild(this.asteroidLayer, this.chunkLayer)
  }

  /** Sets world bounds and performs the initial spawn on the first valid layout. */
  public layout(width: number, height: number, avoid?: AvoidZone) {
    this.worldWidth = width
    this.worldHeight = height
    if (this.populated || width <= 0 || height <= 0) return
    this.populated = true

    const target = (width * height * AREA_FACTOR + 0.5) | 0
    const count = clamp(target, 8, 16)
    for (let i = 0; i < count; i += 1) {
      this.spawnAsteroid(width, height, avoid)
    }
  }

  public update(deltaSeconds: number) {
    for (let i = this.asteroids.length - 1; i >= 0; i -= 1) {
      const asteroid = this.asteroids[i]
      if (asteroid.depleted) {
        this.removeAsteroidAt(i)
        continue
      }
      asteroid.update(deltaSeconds)
      this.wrap(asteroid, asteroid.radius)
    }

    for (const chunk of this.chunks) {
      chunk.update(deltaSeconds)
      this.wrap(chunk, chunk.radius)
    }
  }

  /** Emits one mineral chunk at a point with a small outward scatter. */
  public dropMineral(mineralId: string, x: number, y: number, baseVx = 0, baseVy = 0): LooseMineral {
    const mineral = MINERALS[mineralId] ?? MINERAL_LIST[0]
    const chunk = new LooseMineral(mineral, this.rng)
    const direction = DIRECTIONS[this.rng.int(0, DIRECTIONS.length - 1)]
    const speed = this.rng.range(12, 36)
    chunk.position.set(x, y)
    chunk.vx = baseVx + direction[0] * speed
    chunk.vy = baseVy + direction[1] * speed
    this.chunkLayer.addChild(chunk)
    this.chunks.push(chunk)
    return chunk
  }

  public removeChunk(chunk: LooseMineral) {
    const index = this.chunks.indexOf(chunk)
    if (index >= 0) this.chunks.splice(index, 1)
    chunk.removeFromParent()
    chunk.destroy({ children: true })
  }

  private spawnAsteroid(width: number, height: number, avoid?: AvoidZone) {
    const mineral = this.pickMineral()
    const amount = this.rng.int(6, 16) + (mineral.size - 1) * 2
    const sizeFactor = this.rng.range(0.78, 1.28)
    const radius = (24 + amount * 1.3) * sizeFactor

    const minSide = width < height ? width : height
    const tenth = minSide * 0.1
    const innerMargin = radius + 4
    const rawMargin = innerMargin > tenth ? innerMargin : tenth
    const margin = rawMargin > 90 ? 90 : rawMargin
    const maxX = width - margin
    const xMax = maxX > margin ? maxX : margin
    const maxY = height - margin
    const yMax = maxY > margin ? maxY : margin

    let x = width * 0.5
    let y = height * 0.5
    for (let attempt = 0; attempt < 80; attempt += 1) {
      x = this.rng.range(margin, xMax)
      y = this.rng.range(margin, yMax)
      if (avoid) {
        const dx = x - avoid.x
        const dy = y - avoid.y
        const limit = avoid.radius + radius
        if (dx * dx + dy * dy < limit * limit) continue
      }
      const overlaps = this.asteroids.some(other => {
        const dx = x - other.x
        const dy = y - other.y
        const limit = radius + other.radius + 24
        return dx * dx + dy * dy < limit * limit
      })
      if (!overlaps) break
    }

    const asteroid = new Asteroid(mineral, amount, radius, this.rng)
    asteroid.position.set(x, y)
    asteroid.vx = this.rng.range(-6, 6)
    asteroid.vy = this.rng.range(-6, 6)
    asteroid.spin = this.rng.range(-0.25, 0.25)
    this.asteroidLayer.addChild(asteroid)
    this.asteroids.push(asteroid)
  }

  private pickMineral(): Mineral {
    let roll = this.rng.next() * MINERAL_WEIGHT
    for (const mineral of MINERAL_LIST) {
      roll -= mineral.rarity
      if (roll <= 0) return mineral
    }
    return MINERAL_LIST[0]
  }

  private removeAsteroidAt(index: number) {
    const [asteroid] = this.asteroids.splice(index, 1)
    asteroid.removeFromParent()
    asteroid.destroy({ children: true })
  }

  private wrap(entity: { x: number; y: number }, margin: number) {
    if (this.worldWidth <= 0 || this.worldHeight <= 0) return
    const width = this.worldWidth + margin * 2
    const height = this.worldHeight + margin * 2
    if (entity.x < -margin) entity.x += width
    else if (entity.x > this.worldWidth + margin) entity.x -= width
    if (entity.y < -margin) entity.y += height
    else if (entity.y > this.worldHeight + margin) entity.y -= height
  }
}
