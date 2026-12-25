import type { Module } from '~/data/types'
import type { ShipBody } from '~/game/flight'

/**
 * Runs passive ship modules. Fitted modules draw energy while the ship has
 * power; auto-repair modules restore hull at their `value` rate (hull/s).
 */
export class ModuleSystem {
  private readonly modules: Module[]

  constructor(modules: Module[]) {
    this.modules = modules
  }

  /** Applies module effects and returns their total energy drain per second. */
  public update(deltaSeconds: number, body: ShipBody): number {
    if (this.modules.length === 0 || !body.hasEnergy) return 0

    let drain = 0
    let repairRate = 0
    for (const module of this.modules) {
      drain += module.energy
      if (module.type === 'auto-repair') repairRate += module.value ?? 0
    }
    if (repairRate > 0 && body.hull < body.stats.hull) {
      body.repair(repairRate * deltaSeconds)
    }
    return drain
  }
}
