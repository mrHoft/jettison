import { Container } from 'pixi.js'

import { MINERALS } from '~/data/minerals'
import { SECTOR_KINDS } from '~/data/sectors'
import { SPACE_OBJECTS } from '~/data/spaceObjects'
import type { BeltSpec, Mineral, SectorKind, StarSystem } from '~/data/types'
import { PROPS } from '~/game/props'
import { Random } from '~/utils/random'
import { wrap } from '~/utils/math'
import { Asteroid, LooseMineral } from '~/game/obj/asteroid'

const MINERAL_LIST = Object.values(MINERALS)
const MINERAL_WEIGHT = MINERAL_LIST.reduce((sum, mineral) => sum + mineral.rarity, 0)
const DEFAULT_SEED = 0x5eed1234
const TAU = 6.283185307179586
const { directions } = PROPS.asteroidField
const { baseSize: asteroidBaseSize } = SPACE_OBJECTS.asteroid
const {
  baseAsteroidCount,
  speedRange,
  spinRange,
  spawnClearance,
} = PROPS.asteroidSector

/** Owns orbiting belt asteroids and loose mineral chunks for the space screen. */
export class AsteroidField extends Container {
  public readonly asteroids: Asteroid[] = []
  public readonly chunks: LooseMineral[] = []
  private readonly asteroidLayer = new Container()
  private readonly chunkLayer = new Container()
  private rng = new Random(DEFAULT_SEED)
  private populated = false
  private boundsWidth = 0
  private boundsHeight = 0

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

  /** Spawns free-floating asteroids for an asteroid sector with screen wrapping. */
  public populateSector(
    kind: SectorKind,
    seed: number,
    width: number,
    height: number,
    avoidX = 0,
    avoidY = 0,
    avoidRadius = 0,
  ) {
    if (this.populated) return
    this.populated = true
    this.rng = new Random(seed ^ 0xc0ffee)
    this.setBounds(width, height)

    const rng = new Random(seed ^ 0xa57e201d)
    const count = (baseAsteroidCount * SECTOR_KINDS[kind].asteroidDensity) | 0
    for (let i = 0; i < count; i += 1) {
      this.spawnFreeAsteroid(rng, width, height, avoidX, avoidY, avoidRadius)
    }
  }

  /** Updates the toroidal wrap bounds for wandering sector objects. */
  public setBounds(width: number, height: number) {
    this.boundsWidth = width
    this.boundsHeight = height
    if (width <= 0 || height <= 0) return
    for (const asteroid of this.asteroids) this.wrapAsteroid(asteroid)
    for (const chunk of this.chunks) this.wrapChunk(chunk)
  }

  public update(deltaSeconds: number) {
    for (let i = this.asteroids.length - 1; i >= 0; i -= 1) {
      const asteroid = this.asteroids[i]
      if (asteroid.depleted) {
        this.removeAsteroidAt(i)
        continue
      }
      asteroid.update(deltaSeconds)
      if (this.boundsWidth > 0 && this.boundsHeight > 0) this.wrapAsteroid(asteroid)
    }

    for (const chunk of this.chunks) {
      chunk.update(deltaSeconds)
      if (this.boundsWidth > 0 && this.boundsHeight > 0) this.wrapChunk(chunk)
    }
  }

  /** Emits one mineral chunk at a point with a small outward scatter. */
  public dropMineral(mineralId: string, x: number, y: number, baseVx = 0, baseVy = 0): LooseMineral {
    const mineral = MINERALS[mineralId] ?? MINERAL_LIST[0]
    const chunk = new LooseMineral(mineral, this.rng)
    const direction = directions[this.rng.int(0, directions.length - 1)]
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
    const asteroid = this.makeAsteroid(rng)
    const orbitRadius = belt.radius + rng.range(-belt.width * 0.5, belt.width * 0.5)
    asteroid.orbitRadius = orbitRadius
    asteroid.orbitAngle = rng.range(0, TAU)
    asteroid.orbitSpeed = belt.orbitSpeed * (belt.radius / orbitRadius) * rng.range(0.85, 1.15)
    asteroid.spin = rng.range(-0.25, 0.25)
    asteroid.update(0)

    this.asteroidLayer.addChild(asteroid)
    this.asteroids.push(asteroid)
  }

  private spawnFreeAsteroid(
    rng: Random,
    width: number,
    height: number,
    avoidX: number,
    avoidY: number,
    avoidRadius: number,
  ) {
    const asteroid = this.makeAsteroid(rng)
    const clearance = avoidRadius + asteroid.radius + spawnClearance
    let x = rng.range(0, width)
    let y = rng.range(0, height)
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const dx = x - avoidX
      const dy = y - avoidY
      if (dx * dx + dy * dy >= clearance * clearance) break
      x = rng.range(0, width)
      y = rng.range(0, height)
    }

    const heading = rng.range(0, TAU)
    const speed = rng.range(speedRange[0], speedRange[1])
    asteroid.x = x
    asteroid.y = y
    asteroid.vx = Math.cos(heading) * speed
    asteroid.vy = Math.sin(heading) * speed
    asteroid.spin = rng.range(spinRange[0], spinRange[1])

    this.asteroidLayer.addChild(asteroid)
    this.asteroids.push(asteroid)
  }

  private makeAsteroid(rng: Random): Asteroid {
    const mineral = this.pickMineral(rng)
    const amount = rng.int(6, 16) + (mineral.size - 1) * 2
    const sizeFactor = rng.range(0.78, 1.28)
    const radius = (asteroidBaseSize + amount * 1.3) * sizeFactor * 0.2
    return new Asteroid(mineral, amount, radius, rng)
  }

  private wrapAsteroid(asteroid: Asteroid) {
    asteroid.x = wrap(asteroid.x, this.boundsWidth)
    asteroid.y = wrap(asteroid.y, this.boundsHeight)
  }

  private wrapChunk(chunk: LooseMineral) {
    chunk.x = wrap(chunk.x, this.boundsWidth)
    chunk.y = wrap(chunk.y, this.boundsHeight)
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
