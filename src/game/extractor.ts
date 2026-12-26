import type { Unit } from '~/data/types'
import type { Asteroid } from '~/game/obj/asteroid'
import type { AsteroidField } from '~/game/asteroidField'
import type { ShipBody } from '~/game/flight'
import { PROPS } from '~/game/props'
import { clamp } from '~/utils/math'

const { heatRate, coolRate, maxHeat, resumeHeat, restartDelay } = PROPS.extractor

interface UnitHeat {
  heat: number
  overheated: boolean
  restartTimer: number
  wasWorking: boolean
}

/**
 * Active mining tools. Fitted extractors that can reach the nearest asteroid
 * in range fire together while action is held, heating up as they work.
 * An extractor at max heat stops and cools before it can fire again.
 */
export class ExtractorSystem {
  private units: Unit[] = []
  private slots: number[] = []
  private heats: number[] = []
  private overheated: boolean[] = []
  /** Remaining restart pause in seconds per extractor. */
  private restartTimers: number[] = []
  private wasWorking: boolean[] = []
  public range = 0
  public target: Asteroid | null = null
  public active = false
  public activeUnitCount = 0

  constructor(units: Unit[] = [], slots: readonly number[] = []) {
    this.setUnits(units, slots)
  }

  /** Rebuilds the active extractor list after the fitted loadout changes. */
  public setUnits(units: Unit[], slots: readonly number[] = []) {
    const previous = new Map<number, UnitHeat>()
    for (let i = 0; i < this.units.length; i += 1) {
      previous.set(this.slots[i], {
        heat: this.heats[i],
        overheated: this.overheated[i],
        restartTimer: this.restartTimers[i],
        wasWorking: this.wasWorking[i],
      })
    }

    this.units = []
    this.slots = []
    this.heats = []
    this.overheated = []
    this.restartTimers = []
    this.wasWorking = []
    for (let i = 0; i < units.length; i += 1) {
      const unit = units[i]
      if (unit.type !== 'extractor') continue
      const slot = slots[i] ?? i
      const saved = previous.get(slot)
      this.units.push(unit)
      this.slots.push(slot)
      this.heats.push(saved?.heat ?? 0)
      this.overheated.push(saved?.overheated ?? false)
      this.restartTimers.push(saved?.restartTimer ?? 0)
      this.wasWorking.push(saved?.wasWorking ?? false)
    }
    this.range = this.units.reduce((max, unit) => Math.max(max, unit.range ?? 0), 0)
    this.target = null
    this.active = false
    this.activeUnitCount = 0
  }

  /** Reports each extractor's current heat keyed by its fitted unit slot. */
  public forEachHeat(apply: (slot: number, heat: number) => void) {
    for (let i = 0; i < this.units.length; i += 1) {
      apply(this.slots[i], this.heats[i])
    }
  }

  /** Simulates one step and returns the energy drain (per second) of active units. */
  public update(deltaSeconds: number, ship: ShipBody, field: AsteroidField, action: boolean): number {
    this.target = null
    this.active = false
    this.activeUnitCount = 0
    if (deltaSeconds <= 0) return 0
    if (this.units.length === 0 || this.range <= 0) {
      this.coolAll(deltaSeconds)
      return 0
    }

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
    if (!nearest) {
      this.coolAll(deltaSeconds)
      return 0
    }
    this.target = nearest

    const working = new Set<number>()
    let power = 0
    let workingDrain = 0
    if (action) {
      for (let i = 0; i < this.units.length; i += 1) {
        const unit = this.units[i]
        if (this.restartTimers[i] > 0) continue
        if (this.overheated[i] || this.heats[i] >= maxHeat) continue
        if ((unit.range ?? 0) < nearestSurface) continue
        const unitPower = unit.power ?? 0
        if (unitPower <= 0 || unit.energy <= 0) continue
        working.add(i)
        power += unitPower
        workingDrain += unit.energy
      }
    }

    // Without enough battery charge for this step, extractors stop and cool.
    if (working.size === 0 || power <= 0 || ship.energy < workingDrain * deltaSeconds) {
      this.coolAll(deltaSeconds)
      return 0
    }

    for (let i = 0; i < this.units.length; i += 1) {
      if (working.has(i)) {
        this.heatUp(i, deltaSeconds)
        this.wasWorking[i] = true
        this.restartTimers[i] = 0
      } else {
        this.cool(i, deltaSeconds)
      }
    }
    this.active = true
    this.activeUnitCount = working.size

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
    return workingDrain
  }

  private heatUp(index: number, deltaSeconds: number) {
    const next = clamp(this.heats[index] + heatRate * deltaSeconds, 0, maxHeat)
    this.heats[index] = next
    if (next >= maxHeat) this.overheated[index] = true
  }

  private cool(index: number, deltaSeconds: number) {
    const next = Math.max(0, this.heats[index] - coolRate * deltaSeconds)
    this.heats[index] = next
    if (this.overheated[index] && next <= resumeHeat) this.overheated[index] = false
    if (this.wasWorking[index]) {
      // Just stopped: begin the pause before a new activation.
      this.wasWorking[index] = false
      this.restartTimers[index] = restartDelay
    } else if (this.restartTimers[index] > 0) {
      this.restartTimers[index] = Math.max(0, this.restartTimers[index] - deltaSeconds)
    }
  }

  private coolAll(deltaSeconds: number) {
    for (let i = 0; i < this.units.length; i += 1) {
      this.cool(i, deltaSeconds)
    }
  }
}
