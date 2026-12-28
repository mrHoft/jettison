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

export type UnitType = 'extractor' | 'tractor'

/** Active ship system, consumes energy while powered. */
export interface Unit {
  id: string
  name: string
  type: UnitType
  description: string
  /** Energy drain per second while active. */
  energy: number
  /** Component weight used in ship loadout calculations and as max integrity. */
  weight: number
  /** Effect radius in px (extractor, tractor). */
  range?: number
  /**
   * Effect strength: yield in mass/s (extractor) or pull force in px/s² (tractor).
   */
  power?: number
  price: number
}

export type ModuleType = 'engine' | 'turn_engine' | 'generator' | 'repair_bot' | 'shield_generator' | 'scanner'

/** Passive ship system, consumes energy while powered. */
export interface Module {
  id: string
  name: string
  type: ModuleType
  description: string
  /** Energy drain per second while powered. */
  energy: number
  /** Component weight used in the ship loadout calculations. */
  weight: number
  /**
   * Effect strength: added thrust (engine), added turn rate (turn_engine),
   * energy/s (generator), hull/s (repair_bot), absorbed damage/s (shield_generator),
   * tier (scanner).
   */
  value?: number
  /** Effect radius in px (scanner). */
  range?: number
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
  /** Relative asteroid density across belts. */
  asteroidDensity: number
  stationChance: number
  planetChance: number
  /** Number of distinct hazards present in sectors of this kind. */
  hazardCount: number
}

export interface SatelliteSpec {
  frame: string
  /** Visual radius in world pixels. */
  radius: number
  orbitRadius: number
  orbitAngle: number
  /** Angular speed in rad/s around its planet. */
  orbitSpeed: number
}

export interface PlanetSpec {
  name: string
  description: string
  frame: string
  radius: number
  orbitRadius: number
  orbitAngle: number
  /** Angular speed in rad/s around the central star. */
  orbitSpeed: number
  habitable: boolean
  satellites: SatelliteSpec[]
}

export interface StationSpec {
  name: string
  description: string
  frame: string
  radius: number
  orbitRadius: number
  orbitAngle: number
  orbitSpeed: number
}

export interface BeltSpec {
  /** Orbit radius of the belt center. */
  radius: number
  /** Radial thickness of the belt. */
  width: number
  /** Number of asteroids in this belt. */
  count: number
  orbitSpeed: number
}

/** Procedurally generated star system centered on the origin (0, 0). */
export interface StarSystem {
  id: string
  name: string
  kind: SectorKind
  seed: number
  starFrame: string
  starRadius: number
  planets: PlanetSpec[]
  stations: StationSpec[]
  belts: BeltSpec[]
  asteroidCount: number
  hazards: HazardKind[]
}
