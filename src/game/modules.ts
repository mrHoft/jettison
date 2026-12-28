import type { Module } from '~/data/types'
import type { PlayerShip } from '~/game/player'

/**
 * Runs passive ship modules. Fitted modules draw energy while the ship has
 * power; auto-repair modules restore hull at their `value` rate (hull/s) and
 * repair unit integrity once the hull is full.
 */
export class ModuleSystem {
  private readonly modules: Module[]

  constructor(modules: Module[]) {
    this.modules = modules
  }

  /** Applies module effects and returns their total energy drain per second. */
  public update(deltaSeconds: number, ship: PlayerShip): number {
    const body = ship.body
    if (this.modules.length === 0 || !body.hasEnergy) return 0

    let drain = 0
    let repairRate = 0
    for (const module of this.modules) {
      drain += module.energy
      if (module.type === 'auto_repair') repairRate += module.value ?? 0
    }
    if (repairRate > 0) {
      const amount = repairRate * deltaSeconds
      if (body.hull < body.stats.hull) body.repair(amount)
      else ship.repairUnits(amount)
    }
    return drain
  }
}
