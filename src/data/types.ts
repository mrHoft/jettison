/** Base ship characteristics. Per-save upgrades are applied on top of these (Phase 6). */
export interface ShipStats {
  /** Maximum hull hit points. */
  hull: number
  /** Cargo bay capacity in cargo size units. */
  cargo: number
  /** Fuel tank capacity. */
  fuel: number
  /** Energy battery capacity. */
  energy: number
  /** Main engine acceleration, px/s². */
  thrust: number
  /** Turn rate, rad/s. */
  turn: number
  /** Brake deceleration, px/s². */
  brake: number
  /** Number of Unit slots. */
  unitSlots: number
  /** Number of Module slots. */
  moduleSlots: number
}

export interface Ship {
  /** Matches the scheme and sprite frame keys in `ship.scheme.ts` / `ships_set`. */
  id: string
  name: string
  description: string
  stats: ShipStats
  /** Price in credits in the Ships menu. 0 = owned starter ship. */
  price: number
}

export type UnitType = 'extractor' | 'tractor' | 'thruster' | 'shield'

/** Active ship system, consumes energy while powered. */
export interface Unit {
  id: string
  name: string
  type: UnitType
  description: string
  /** Energy drain per second while active. */
  energy: number
  /** Effect radius in px (extractor, tractor). */
  range?: number
  /**
   * Effect strength: yield in mass/s (extractor), pull force in px/s² (tractor),
   * added thrust in px/s² (thruster), absorbed damage per second (shield).
   */
  power?: number
  price: number
}

export type ModuleType = 'auto-repair' | 'signal-amplifier' | 'mineral-scanner' | 'lidar'

/** Passive ship system, consumes energy while powered. */
export interface Module {
  id: string
  name: string
  type: ModuleType
  description: string
  /** Energy drain per second while powered. */
  energy: number
  /** Effect strength: hull/s (auto-repair), range bonus fraction (amplifier), tier (scanner, lidar). */
  value?: number
  price: number
}

export interface Mineral {
  id: string
  name: string
  description: string
  /** Credits per unit of cargo sold. */
  value: number
  /** Cargo space occupied per unit. */
  size: number
  /** Relative spawn weight: higher = more common. */
  rarity: number
  /** Asteroid / scanner highlight color. */
  color: number
}

export type SectorKind = 'open' | 'loose' | 'dense'

export type HazardKind = 'radiation' | 'meteor-shower'

export interface SectorConfig {
  label: string
  /** Asteroids per 1000 x 1000 px area. */
  asteroidDensity: number
  stationChance: number
  planetChance: number
  hazardChance: number
}

export interface Sector {
  id: string
  name: string
  kind: SectorKind
  seed: number
  width: number
  height: number
  asteroidCount: number
  hazards: HazardKind[]
  hasStation: boolean
  hasPlanet: boolean
}
