import type { ShipStats } from '~/data/types'
import { clamp } from '~/utils/math'
import { CargoHold } from '~/game/cargo'

/** Flight controls consumed by the physics step. */
export interface FlightControls {
  thrust: number
  brake: number
  turn: number
}

export interface FlightTuning {
  /** Fuel burned per second while idling. */
  idleFuelBurn: number
  /** Extra fuel burned per second at full thrust. */
  thrustFuelBurn: number
  /** Extra fuel burned per second at full brake. */
  brakeFuelBurn: number
  /** Energy restored per second by the generator while fuel remains. */
  generatorRate: number
  /** Fraction of thrust lost when the cargo bay is full. */
  cargoThrustPenalty: number
  /** Fraction of turn rate lost when the cargo bay is full. */
  cargoTurnPenalty: number
}

export const DEFAULT_FLIGHT_TUNING: FlightTuning = {
  idleFuelBurn: 0.25,
  thrustFuelBurn: 0.9,
  brakeFuelBurn: 0.4,
  generatorRate: 4,
  cargoThrustPenalty: 0.35,
  cargoTurnPenalty: 0.3,
}

/** Speed/turn multiplier applied when the fuel tank is empty. */
export const NO_FUEL_EFFICIENCY = 0.5

export interface ShipBodyOptions {
  stats: ShipStats
  tuning?: Partial<FlightTuning>
  cargo?: CargoHold
}

/**
 * Top-down ship physics and resources. Units: position px, velocity px/s,
 * angle rad (0 = nose up), delta s.
 */
export class ShipBody {
  public readonly stats: ShipStats
  public readonly cargo: CargoHold
  private readonly tuning: FlightTuning

  public x = 0
  public y = 0
  public vx = 0
  public vy = 0
  public angle = 0
  public fuel: number
  public energy: number
  public hull: number

  constructor({ stats, tuning, cargo }: ShipBodyOptions) {
    this.stats = stats
    this.cargo = cargo ?? new CargoHold(stats.cargo)
    this.tuning = { ...DEFAULT_FLIGHT_TUNING, ...tuning }
    this.fuel = stats.fuel
    this.energy = stats.energy
    this.hull = stats.hull
  }

  public get speed(): number {
    return Math.hypot(this.vx, this.vy)
  }

  public get hasFuel(): boolean {
    return this.fuel > 0
  }

  public get hasEnergy(): boolean {
    return this.energy > 0
  }

  public get hullRatio(): number {
    return this.stats.hull > 0 ? clamp(this.hull / this.stats.hull, 0, 1) : 1
  }

  /** Applies hull damage, clamped at zero. Returns the damage actually applied. */
  public damage(amount: number): number {
    if (amount <= 0 || this.hull <= 0) return 0
    const applied = Math.min(this.hull, amount)
    this.hull -= applied
    return applied
  }

  /** Restores hull up to capacity. Returns the amount actually repaired. */
  public repair(amount: number): number {
    if (amount <= 0 || this.hull >= this.stats.hull) return 0
    const repaired = Math.min(this.stats.hull - this.hull, amount)
    this.hull += repaired
    return repaired
  }

  /** Simulates one step. `energyDrain` is the total draw of active units/modules (per second). */
  public update(deltaSeconds: number, controls: FlightControls, energyDrain = 0) {
    const dt = Math.min(Math.max(deltaSeconds, 0), 0.1)
    if (dt === 0) return

    const efficiency = this.hasFuel ? 1 : NO_FUEL_EFFICIENCY
    const load = this.cargo.loadRatio
    const thrustEfficiency = efficiency * (1 - load * this.tuning.cargoThrustPenalty)
    const turnEfficiency = efficiency * (1 - load * this.tuning.cargoTurnPenalty)
    const thrust = clamp(controls.thrust, 0, 1)
    const brake = clamp(controls.brake, 0, 1)
    const turn = clamp(controls.turn, -1, 1)

    // Turning
    this.angle += turn * this.stats.turn * turnEfficiency * dt

    // Main engine thrust along the nose direction (angle 0 points up, -y)
    const acceleration = thrust * this.stats.thrust * thrustEfficiency
    if (acceleration > 0) {
      this.vx += Math.sin(this.angle) * acceleration * dt
      this.vy -= Math.cos(this.angle) * acceleration * dt
    }

    // Braking removes speed along the current travel direction
    const deceleration = brake * this.stats.brake * efficiency
    const speed = this.speed
    if (deceleration > 0 && speed > 0) {
      const change = Math.min(speed, deceleration * dt)
      this.vx -= (this.vx / speed) * change
      this.vy -= (this.vy / speed) * change
    }

    // Inertia: position integrates velocity with no drag
    this.x += this.vx * dt
    this.y += this.vy * dt

    // Fuel burns while idling and with thrust/braking
    if (this.fuel > 0) {
      const burn = this.tuning.idleFuelBurn + thrust * this.tuning.thrustFuelBurn + brake * this.tuning.brakeFuelBurn
      this.fuel = Math.max(0, this.fuel - burn * dt)
    }

    // Generator only runs while fuel remains; active systems drain the battery
    if (energyDrain > 0) {
      this.energy = Math.max(0, this.energy - energyDrain * dt)
    }
    if (this.fuel > 0) {
      this.energy = Math.min(this.stats.energy, this.energy + this.tuning.generatorRate * dt)
    }
  }
}
