import type { Unit } from '~/data/types'
import type { Asteroid } from '~/game/obj/asteroid'
import type { AsteroidField } from '~/game/asteroidField'
import type { ShipBody } from '~/game/flight'

/**
 * Active mining tools. All fitted extractors that can reach the nearest
 * asteroid in range fire together when action is held.
 */
export class ExtractorSystem {
  private units: Unit[] = []
  public range = 0
  public target: Asteroid | null = null
  public active = false
  public activeUnitCount = 0

  constructor(units: Unit[]) {
    this.setUnits(units)
  }

  /** Rebuilds the active extractor list after the fitted loadout changes. */
  public setUnits(units: Unit[]) {
    this.units = units.filter(unit => unit.type === 'extractor')
    this.range = this.units.reduce((max, unit) => Math.max(max, unit.range ?? 0), 0)
    this.target = null
    this.active = false
    this.activeUnitCount = 0
  }

  /** Simulates one step and returns the energy drain (per second) of active units. */
  public update(deltaSeconds: number, ship: ShipBody, field: AsteroidField, action: boolean): number {
    this.target = null
    this.active = false
    this.activeUnitCount = 0
    if (this.units.length === 0 || this.range <= 0) return 0

    let nearest: Asteroid | null = null
    let nearestSurface = Infinity
    for (const asteroid of field.asteroids) {
      if (asteroid.depleted) continue
      const distance = Math.hypot(asteroid.x - ship.x, asteroid.y - ship.y) - asteroid.radius
      if (distance <= this.range && distance < nearestSurface) {
        nearest = asteroid
        nearestSurface = distance
      }
    }
    if (!nearest) return 0
    this.target = nearest
    if (!action || !ship.hasEnergy) return 0

    let power = 0
    let drain = 0
    let activeUnits = 0
    for (const unit of this.units) {
      if ((unit.range ?? 0) < nearestSurface) continue
      power += unit.power ?? 0
      drain += unit.energy
      activeUnits += 1
    }
    if (power <= 0 || drain <= 0 || activeUnits === 0) return 0

    this.active = true
    this.activeUnitCount = activeUnits

    const extracted = nearest.mine(power, deltaSeconds)
    if (extracted > 0) {
      const dx = ship.x - nearest.x
      const dy = ship.y - nearest.y
      const distance = Math.max(1, Math.hypot(dx, dy))
      const surfaceX = nearest.x + (dx / distance) * nearest.radius * 0.75
      const surfaceY = nearest.y + (dy / distance) * nearest.radius * 0.75
      for (let i = 0; i < extracted; i += 1) {
        field.dropMineral(nearest.mineral.id, surfaceX, surfaceY, nearest.vx, nearest.vy)
      }
    }

    if (nearest.depleted) {
      this.target = null
      this.active = false
      this.activeUnitCount = 0
    }
    return drain
  }
}
