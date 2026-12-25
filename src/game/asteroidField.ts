import { Container } from 'pixi.js'

import { MINERALS } from '~/data/minerals'
import type { BeltSpec, Mineral, StarSystem } from '~/data/types'
import { Random } from '~/utils/random'
import { Asteroid, LooseMineral } from '~/game/obj/asteroid'

const MINERAL_LIST = Object.values(MINERALS)
const MINERAL_WEIGHT = MINERAL_LIST.reduce((sum, mineral) => sum + mineral.rarity, 0)
const DEFAULT_SEED = 0x5eed1234
const TAU = 6.283185307179586
const ASTEROID_RADIUS = 64

const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0.7, 0.7],
  [0, 1],
  [-0.7, 0.7],
  [-1, 0],
  [-0.7, -0.7],
  [0, -1],
  [0.7, -0.7],
]

/** Owns orbiting belt asteroids and loose mineral chunks for the space screen. */
export class AsteroidField extends Container {
  public readonly asteroids: Asteroid[] = []
  public readonly chunks: LooseMineral[] = []
  private readonly asteroidLayer = new Container()
  private readonly chunkLayer = new Container()
  private rng = new Random(DEFAULT_SEED)
  private populated = false

  constructor() {
    super()
    this.addChild(this.asteroidLayer, this.chunkLayer)
  }

  /** Spawns asteroids along the belts of the generated star system. */
  public populate(system: StarSystem) {
    if (this.populated) return
    this.populated = true
    this.rng = new Random(system.seed ^ 0xc0ffee)

    const rng = new Random(system.seed ^ 0xa57e201d)
    for (const belt of system.belts) {
      for (let i = 0; i < belt.count; i += 1) {
        this.spawnBeltAsteroid(belt, rng)
      }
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
    }

    for (const chunk of this.chunks) {
      chunk.update(deltaSeconds)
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

  private spawnBeltAsteroid(belt: BeltSpec, rng: Random) {
    const mineral = this.pickMineral(rng)
    const amount = rng.int(6, 16) + (mineral.size - 1) * 2
    const sizeFactor = rng.range(0.78, 1.28)
    const radius = (ASTEROID_RADIUS + amount * 1.3) * sizeFactor * 0.2

    const asteroid = new Asteroid(mineral, amount, radius, rng)
    const orbitRadius = belt.radius + rng.range(-belt.width * 0.5, belt.width * 0.5)
    asteroid.orbitRadius = orbitRadius
    asteroid.orbitAngle = rng.range(0, TAU)
    asteroid.orbitSpeed = belt.orbitSpeed * (belt.radius / orbitRadius) * rng.range(0.85, 1.15)
    asteroid.spin = rng.range(-0.25, 0.25)
    asteroid.update(0)

    this.asteroidLayer.addChild(asteroid)
    this.asteroids.push(asteroid)
  }

  private pickMineral(rng: Random): Mineral {
    let roll = rng.next() * MINERAL_WEIGHT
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
}
