import type { ShipStats } from '~/data/types'

/** Number of upgrade levels available for each base stat. */
export const UPGRADE_STEPS = 8

export type UpgradeStat = Exclude<keyof ShipStats, 'brake'>

export interface UpgradeDef {
  stat: UpgradeStat
  label: string
  // Texture alias used by the hangar upgrade list.
  icon: string
  description: string
  // Amount added to the base stat per level.
  step: number
  // Maximum upgrade level
  max: number
  // Cost of level 1; every following level adds this amount again.
  baseCost: number
}

/** Ordered base stats shown in the hangar upgrade panel. */
export const UPGRADE_ORDER: UpgradeStat[] = [
  'hull',
  'cargo',
  'fuel',
  'energy',
  'thrust',
  'turn',
  'unitSlots',
  'moduleSlots',
]

export const UPGRADES: Record<UpgradeStat, UpgradeDef> = {
  hull: { stat: 'hull', label: 'Hull', icon: 'icon.hull', description: 'Maximum structural hit points.', step: 12, max: 8, baseCost: 320 },
  cargo: { stat: 'cargo', label: 'Cargo', icon: 'icon.cargo', description: 'Cargo bay capacity.', step: 4, max: 8, baseCost: 280 },
  fuel: { stat: 'fuel', label: 'Fuel', icon: 'icon.fuel_tank', description: 'Fuel tank capacity.', step: 8, max: 8, baseCost: 240 },
  energy: { stat: 'energy', label: 'Energy', icon: 'icon.generator', description: 'Battery capacity.', step: 6, max: 8, baseCost: 360 },
  thrust: { stat: 'thrust', label: 'Thrust', icon: 'icon.engine', description: 'Main engine acceleration.', step: 14, max: 8, baseCost: 480 },
  turn: { stat: 'turn', label: 'Turn', icon: 'icon.turn_engine', description: 'Rotation speed.', step: 0.08, max: 8, baseCost: 420 },
  unitSlots: { stat: 'unitSlots', label: 'Unit slots', icon: 'icon.unit', description: 'Active system slots.', step: 1, max: 4, baseCost: 1500 },
  moduleSlots: { stat: 'moduleSlots', label: 'Module slots', icon: 'icon.module', description: 'Passive system slots.', step: 1, max: 4, baseCost: 1250 },
}

/** Cost of the next level (0 if the stat is already maxed). */
export function upgradeCost(stat: UpgradeStat, level: number): number {
  if (level >= UPGRADE_STEPS) return 0
  return UPGRADES[stat].baseCost * (level + 1)
}
