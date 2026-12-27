import { Container, Graphics, Rectangle, Sprite } from 'pixi.js'

import type { PlanetSpec, StarSystem, StationSpec } from '~/data/types'
import { target } from '~/game/target'

export type LocationKind = 'station' | 'planet' | 'wormhole'

export interface LocationOptions {
  kind: LocationKind
  name: string
  description: string
  bodyRadius: number
  triggerRadius: number
  interactive: boolean
  orbitRadius: number
  orbitAngle: number
  orbitSpeed: number
}

/** Base class for orbiting stations and planets. */
export abstract class SpaceLocation extends Container {
  public readonly kind: LocationKind
  public readonly locationName: string
  public readonly description: string
  public readonly bodyRadius: number
  public readonly triggerRadius: number
  public readonly interactive: boolean
  public readonly orbitRadius: number
  public orbitAngle: number
  public readonly orbitSpeed: number
  public time = 0
  public nearby = false

  constructor(options: LocationOptions) {
    super()
    this.kind = options.kind
    this.locationName = options.name
    this.description = options.description
    this.bodyRadius = options.bodyRadius
    this.triggerRadius = options.triggerRadius
    this.interactive = options.interactive
    this.orbitRadius = options.orbitRadius
    this.orbitAngle = options.orbitAngle
    this.orbitSpeed = options.orbitSpeed
    this.applyOrbit()

    if (this.interactive) {
      const radius = this.bodyRadius
      this.eventMode = 'static'
      this.hitArea = new Rectangle(-radius, -radius, radius * 2, radius * 2)
      this.on('pointerover', () => {
        target.current = this
      })
      this.on('pointerout', () => {
        if (target.current === this) target.current = null
      })
    }
  }

  public abstract update(deltaSeconds: number): void

  protected applyOrbit() {
    this.x = Math.cos(this.orbitAngle) * this.orbitRadius
    this.y = Math.sin(this.orbitAngle) * this.orbitRadius
  }
}

/** Orbital station: the primary dockable hub of a star system. */
export class OrbitalStation extends SpaceLocation {
  private readonly sprite: Sprite
  private readonly ring = new Graphics()

  constructor(spec: StationSpec) {
    super({
      kind: 'station',
      name: spec.name,
      description: spec.description,
      bodyRadius: spec.radius,
      triggerRadius: spec.radius + 64,
      interactive: true,
      orbitRadius: spec.orbitRadius,
      orbitAngle: spec.orbitAngle,
      orbitSpeed: spec.orbitSpeed,
    })
    this.sprite = Sprite.from(spec.frame)
    this.sprite.anchor.set(0.5)
    const scale = (spec.radius * 2) / this.sprite.texture.width
    this.sprite.scale.set(scale)
    this.addChild(this.ring, this.sprite)
  }

  public update(deltaSeconds: number) {
    this.time += deltaSeconds
    this.orbitAngle += this.orbitSpeed * deltaSeconds
    this.applyOrbit()

    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.2)

    const ring = this.ring
    ring.clear()
    ring
      .circle(0, 0, this.triggerRadius)
      .stroke({
        width: 1.5,
        color: this.nearby ? 0xffc26b : 0x9fe8ff,
        alpha: this.nearby ? 0.5 + 0.25 * pulse : 0.12 + 0.06 * pulse,
      })
    if (this.nearby) {
      ring.circle(0, 0, this.bodyRadius + 6).stroke({ width: 2, color: 0xffc26b, alpha: 0.35 })
    }
  }
}

/** Planet on a star orbit; habitable planets are landable and may have satellites. */
export class Planet extends SpaceLocation {
  private readonly sprite: Sprite
  private readonly ring = new Graphics()
  private readonly satellites: Array<{
    sprite: Sprite
    orbitRadius: number
    orbitAngle: number
    orbitSpeed: number
  }> = []

  constructor(spec: PlanetSpec) {
    super({
      kind: 'planet',
      name: spec.name,
      description: spec.description,
      bodyRadius: spec.radius,
      triggerRadius: spec.radius + 48,
      interactive: spec.habitable,
      orbitRadius: spec.orbitRadius,
      orbitAngle: spec.orbitAngle,
      orbitSpeed: spec.orbitSpeed,
    })
    this.sprite = Sprite.from(spec.frame)
    this.sprite.anchor.set(0.5)
    const scale = (spec.radius * 2) / this.sprite.texture.width
    this.sprite.scale.set(scale)

    this.addChild(this.ring, this.sprite)

    for (const satelliteSpec of spec.satellites) {
      const satellite = Sprite.from(satelliteSpec.frame)
      satellite.anchor.set(0.5)
      const satelliteScale = (satelliteSpec.radius * 2) / satellite.texture.width
      satellite.scale.set(satelliteScale)
      this.addChild(satellite)
      this.satellites.push({
        sprite: satellite,
        orbitRadius: satelliteSpec.orbitRadius,
        orbitAngle: satelliteSpec.orbitAngle,
        orbitSpeed: satelliteSpec.orbitSpeed,
      })
    }
    this.positionSatellites()
  }

  public update(deltaSeconds: number) {
    this.time += deltaSeconds
    this.orbitAngle += this.orbitSpeed * deltaSeconds
    this.applyOrbit()

    for (const satellite of this.satellites) {
      satellite.orbitAngle += satellite.orbitSpeed * deltaSeconds
    }
    this.positionSatellites()

    const ring = this.ring
    ring.clear()
    if (!this.interactive) return
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 1.8)
    ring
      .circle(0, 0, this.triggerRadius)
      .stroke({
        width: 1.5,
        color: this.nearby ? 0xffc26b : 0x8fd4a8,
        alpha: this.nearby ? 0.45 + 0.25 * pulse : 0.1 + 0.05 * pulse,
      })
  }

  private positionSatellites() {
    for (const satellite of this.satellites) {
      satellite.sprite.position.set(
        Math.cos(satellite.orbitAngle) * satellite.orbitRadius,
        Math.sin(satellite.orbitAngle) * satellite.orbitRadius,
      )
    }
  }
}

/** Owns the star system's orbit rings, stations and planets. */
export class LocationSystem extends Container {
  public readonly locations: SpaceLocation[] = []
  private readonly orbits = new Graphics()
  private populated = false

  constructor() {
    super()
    this.addChild(this.orbits)
  }

  /** Builds planets and stations from the generated star system once. */
  public populate(system: StarSystem) {
    if (this.populated) return
    this.populated = true

    this.orbits.clear()
    for (const spec of system.planets) {
      this.orbits.circle(0, 0, spec.orbitRadius).stroke({ width: 1, color: 0x90a0bb, alpha: 0.08 })
    }
    for (const spec of system.stations) {
      this.orbits.circle(0, 0, spec.orbitRadius).stroke({ width: 1, color: 0xec9c5d, alpha: 0.06 })
    }
    for (const spec of system.belts) {
      this.orbits.circle(0, 0, spec.radius).stroke({ width: 1, color: 0x9fe8ff, alpha: 0.05 })
    }

    for (const spec of system.stations) {
      const station = new OrbitalStation(spec)
      this.locations.push(station)
      this.addChild(station)
    }
    for (const spec of system.planets) {
      const planet = new Planet(spec)
      this.locations.push(planet)
      this.addChild(planet)
    }
  }

  public update(deltaSeconds: number, shipX: number, shipY: number) {
    for (const location of this.locations) {
      const dx = location.x - shipX
      const dy = location.y - shipY
      location.nearby = location.interactive && Math.hypot(dx, dy) <= location.triggerRadius
      location.update(deltaSeconds)
    }
  }

  /** Returns the closest station to a world position. */
  public nearestStation(x: number, y: number): SpaceLocation | null {
    let nearest: SpaceLocation | null = null
    let best = Infinity
    for (const location of this.locations) {
      if (location.kind !== 'station') continue
      const dx = location.x - x
      const dy = location.y - y
      const distance = Math.hypot(dx, dy)
      if (distance < best) {
        best = distance
        nearest = location
      }
    }
    return nearest
  }

  /** Returns the closest interactive (dockable/landable) station or planet to a world position. */
  public nearestInteractive(x: number, y: number): SpaceLocation | null {
    let nearest: SpaceLocation | null = null
    let best = Infinity
    for (const location of this.locations) {
      if (!location.interactive) continue
      const dx = location.x - x
      const dy = location.y - y
      const distance = Math.hypot(dx, dy)
      if (distance < best) {
        best = distance
        nearest = location
      }
    }
    return nearest
  }

  /** Returns the interactive station or planet whose trigger radius contains the ship. */
  public locationInRange(x: number, y: number): SpaceLocation | null {
    let nearest: SpaceLocation | null = null
    let best = Infinity
    for (const location of this.locations) {
      if (!location.interactive) continue
      const dx = location.x - x
      const dy = location.y - y
      const distance = Math.hypot(dx, dy)
      if (distance > location.triggerRadius) continue
      if (distance < best) {
        best = distance
        nearest = location
      }
    }
    return nearest
  }
}
