import type { Unit } from '~/data/types'
import type { LooseMineral } from '~/game/obj/asteroid'
import type { AsteroidField } from '~/game/asteroidField'
import type { ShipBody } from '~/game/flight'
import { PROPS } from '~/game/props'

const { collectRadius, maxChunkSpeed, beamSpeed, minTravelTime } = PROPS.tractor

export type TractorStage = 'travel' | 'pull'

export interface GatheredMineral {
  mineralId: string
  amount: number
}

/**
 * Tractor beam. Automatically targets the nearest collectible loose mineral in
 * range: first the beam travels to the chunk, then it pulls it into the cargo bay.
 * Active beams drain energy until the chunk is in.
 */
export class TractorSystem {
  private units: Unit[] = []
  public range = 0
  public target: LooseMineral | null = null
  public active = false
  public stage: TractorStage = 'travel'
  public travelProgress = 0
  /** Minerals pulled into the cargo bay during the current update. */
  public readonly gathered: GatheredMineral[] = []
  private travelTarget: LooseMineral | null = null
  private travelElapsed = 0
  private travelDuration = minTravelTime

  constructor(units: Unit[]) {
    this.setUnits(units)
  }

  /** Rebuilds the active tractor list after the fitted loadout changes. */
  public setUnits(units: Unit[]) {
    this.units = units.filter(unit => unit.type === 'tractor')
    this.range = this.units.reduce((max, unit) => Math.max(max, unit.range ?? 0), 0)
    this.resetTravel()
  }

  /** Simulates one step and returns the energy drain (per second) of active units. */
  public update(deltaSeconds: number, ship: ShipBody, field: AsteroidField): number {
    this.target = null
    this.active = false
    this.gathered.length = 0
    if (this.units.length === 0 || this.range <= 0 || !ship.hasEnergy) {
      this.resetTravel()
      return 0
    }

    let nearest: LooseMineral | null = null
    let nearestDistance = Infinity
    for (const chunk of field.chunks) {
      if (!ship.cargo.canAdd(chunk.mineralId, chunk.amount)) continue
      const distance = Math.hypot(chunk.x - ship.x, chunk.y - ship.y)
      if (distance <= this.range && distance < nearestDistance) {
        nearest = chunk
        nearestDistance = distance
      }
    }
    if (!nearest) {
      this.resetTravel()
      return 0
    }

    let power = 0
    let drain = 0
    for (const unit of this.units) {
      if ((unit.range ?? 0) < nearestDistance) continue
      power += unit.power ?? 0
      drain += unit.energy
    }
    if (power <= 0 || drain <= 0) {
      this.resetTravel()
      return 0
    }

    this.target = nearest
    this.active = true
    if (this.travelTarget !== nearest) {
      this.travelTarget = nearest
      this.travelElapsed = 0
      this.travelDuration = Math.max(minTravelTime, nearestDistance / beamSpeed)
      this.stage = 'travel'
      this.travelProgress = 0
    }

    if (this.stage === 'travel') {
      this.travelElapsed += deltaSeconds
      this.travelProgress = Math.min(1, this.travelElapsed / this.travelDuration)
      if (this.travelProgress < 1) return drain
      this.stage = 'pull'
    }

    const dx = ship.x - nearest.x
    const dy = ship.y - nearest.y
    const distance = Math.max(0.001, Math.hypot(dx, dy))
    nearest.vx += (dx / distance) * power * deltaSeconds
    nearest.vy += (dy / distance) * power * deltaSeconds

    const speed = Math.hypot(nearest.vx, nearest.vy)
    if (speed > maxChunkSpeed) {
      nearest.vx = (nearest.vx / speed) * maxChunkSpeed
      nearest.vy = (nearest.vy / speed) * maxChunkSpeed
    }

    if (distance <= collectRadius) {
      const mineralId = nearest.mineralId
      const added = ship.cargo.add(mineralId, nearest.amount)
      if (added > 0) {
        field.removeChunk(nearest)
        this.gathered.push({ mineralId, amount: added })
        this.target = null
        this.resetTravel()
      }
    }
    return drain
  }

  private resetTravel() {
    this.target = null
    this.active = false
    this.stage = 'travel'
    this.travelProgress = 0
    this.travelTarget = null
    this.travelElapsed = 0
    this.travelDuration = minTravelTime
  }
}
