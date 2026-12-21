import { SECTOR_KINDS } from '../data/sectors'
import type {
  BeltSpec,
  HazardKind,
  PlanetSpec,
  SatelliteSpec,
  SectorKind,
  StarSystem,
  StationSpec,
} from '../data/types'
import { Random } from '../utils/random'

const DEFAULT_SYSTEM_SEED = 0x5ec7021
const TAU = 6.283185307179586
const BASE_ASTEROID_COUNT = 24
const PLANET_COUNT: Record<SectorKind, number> = { open: 3, loose: 4, dense: 5 }
const DENSITY_MULTIPLIER: Record<SectorKind, number> = {
  open: 1,
  loose: 1.8,
  dense: 2.6,
}
const KIND_WEIGHTS: ReadonlyArray<readonly [SectorKind, number]> = [
  ['open', 0.45],
  ['loose', 0.35],
  ['dense', 0.2],
]
const HAZARD_KINDS: readonly HazardKind[] = ['radiation', 'meteor-shower']
const STAR_FRAMES = [
  'star01', 'star02', 'star03', 'star04',
  'star05', 'star06', 'star07', 'star08',
]
const STAR_COLORS = [0xffd27a, 0xffb36b, 0xfff1c9, 0xff8f6b, 0xa8d8ff]
const PLANET_FRAMES = [
  'planet01', 'planet02', 'planet03', 'planet04',
  'planet05', 'planet06', 'planet07', 'planet08',
  'planet09', 'planet10', 'planet11', 'planet12',
]
const SATELLITE_FRAMES = ['satellite01', 'satellite02']
const STATION_FRAMES = [
  'station01', 'station02', 'station03', 'station04',
  'station05', 'station06', 'station07', 'station08',
]
const NAME_PREFIXES = [
  'Vega', 'Helios', 'Orion', 'Cinder', 'Maelrift', 'Nyx',
  'Tycho', 'Erebus', 'Halcyon', 'Vesper', 'Kestrel', 'Solace',
]
const NAME_SUFFIXES = ['Reach', 'Belt', 'Drift', 'Expanse', 'Verge', 'Fields', 'Gate', 'Wake']
const PLANET_NAMES = [
  'Verdant Prime', 'Aurelia', 'Mirefall', 'Cinderholm',
  'Thalassa', 'Erebus II', 'Solace', 'Nyxara',
  'Kestrel Minor', 'Tycho IV', 'Halcyon', 'Vesper',
]
const HABITABLE_DESCRIPTIONS = [
  'Habitable world · Landing pad open',
  'Frontier colony · Rare goods market',
  'Temperate moon · Quiet harbor',
  'Outpost settlement · Fuel available',
]
const BARREN_DESCRIPTIONS = [
  'Barren world · No landing sites',
  'Uninhabitable rock · Orbit only',
  'Toxic atmosphere · No landing sites',
  'Frozen crust · Orbit only',
]
const STATION_NAMES = [
  'Helios Orbital', 'Kestrel Anchorage', 'Tycho Docks', 'Orion Waypoint',
  'Solace Harbor', 'Vesper Gate', 'Cinder Exchange', 'Nyx Bastion',
]
const STATION_DESCRIPTIONS = [
  'Docking Bay 04 · Systems nominal',
  'Trade concourse · Fuel depot online',
  'Repair cradle ready · Clearance granted',
  'Customs beacon active · Welcome aboard',
]

function pickKind(rng: Random): SectorKind {
  let roll = rng.next()
  for (const [kind, weight] of KIND_WEIGHTS) {
    roll -= weight
    if (roll <= 0) return kind
  }
  return KIND_WEIGHTS[0][0]
}

function pickName(rng: Random): string {
  const prefix = NAME_PREFIXES[rng.int(0, NAME_PREFIXES.length - 1)]
  const suffix = NAME_SUFFIXES[rng.int(0, NAME_SUFFIXES.length - 1)]
  return `${prefix} ${suffix}`
}

function shuffle<T>(items: T[], rng: Random) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i)
    const swap = items[i]
    items[i] = items[j]
    items[j] = swap
  }
}

function makeSatellites(radius: number, direction: number, rng: Random): SatelliteSpec[] {
  if (rng.next() >= 0.55) return []
  const count = rng.int(1, 2)
  const satellites: SatelliteSpec[] = []
  for (let i = 0; i < count; i += 1) {
    satellites.push({
      frame: SATELLITE_FRAMES[rng.int(0, SATELLITE_FRAMES.length - 1)],
      radius: rng.range(7, 12),
      orbitRadius: radius + rng.range(22, 44),
      orbitAngle: rng.range(0, TAU),
      orbitSpeed: direction * rng.range(0.22, 0.45),
    })
  }
  return satellites
}

function makeStation(rng: Random, orbitRadius: number, direction: number): StationSpec {
  return {
    name: STATION_NAMES[rng.int(0, STATION_NAMES.length - 1)],
    description: STATION_DESCRIPTIONS[rng.int(0, STATION_DESCRIPTIONS.length - 1)],
    frame: STATION_FRAMES[rng.int(0, STATION_FRAMES.length - 1)],
    radius: rng.range(46, 62),
    orbitRadius,
    orbitAngle: rng.range(0, TAU),
    orbitSpeed: direction * 60 / orbitRadius,
  }
}

/** Procedurally builds a star system: central star, orbiting planets/satellites/stations and 1-2 belts. */
export function generateStarSystem(seed = DEFAULT_SYSTEM_SEED): StarSystem {
  const rng = new Random(seed)
  const kind = pickKind(rng)
  const config = SECTOR_KINDS[kind]
  const starRadius = rng.range(62, 86)
  const starFrame = STAR_FRAMES[rng.int(0, STAR_FRAMES.length - 1)]
  const starColor = STAR_COLORS[rng.int(0, STAR_COLORS.length - 1)]
  const direction = rng.next() < 0.5 ? -1 : 1
  const orbitSpeedAt = (radius: number) => direction * 60 / radius

  const stationOrbit = starRadius + rng.range(210, 280)
  const stations: StationSpec[] = [makeStation(rng, stationOrbit, direction)]

  const planetCount = kind === 'open' ? rng.int(PLANET_COUNT.open, PLANET_COUNT.open + 1) : rng.int(PLANET_COUNT.dense, PLANET_COUNT.dense + 1)
  const beltCount = kind === 'dense' ? 2 : kind === 'loose' ? rng.int(1, 2) : 1
  const slots: Array<'planet' | 'belt'> = []
  for (let i = 0; i < planetCount; i += 1) slots.push('planet')
  for (let i = 0; i < beltCount; i += 1) slots.push('belt')
  shuffle(slots, rng)

  const planets: PlanetSpec[] = []
  const belts: BeltSpec[] = []
  const perBelt = (BASE_ASTEROID_COUNT * DENSITY_MULTIPLIER[kind]) | 0
  let cursor = stationOrbit + rng.range(360, 440)

  for (const slot of slots) {
    if (slot === 'planet') {
      const orbitRadius = cursor
      const radius = rng.range(42, 72)
      const habitable = rng.next() < config.planetChance * 2.2
      planets.push({
        name: PLANET_NAMES[rng.int(0, PLANET_NAMES.length - 1)],
        description: habitable
          ? HABITABLE_DESCRIPTIONS[rng.int(0, HABITABLE_DESCRIPTIONS.length - 1)]
          : BARREN_DESCRIPTIONS[rng.int(0, BARREN_DESCRIPTIONS.length - 1)],
        frame: PLANET_FRAMES[rng.int(0, PLANET_FRAMES.length - 1)],
        radius,
        orbitRadius,
        orbitAngle: rng.range(0, TAU),
        orbitSpeed: orbitSpeedAt(orbitRadius),
        habitable,
        satellites: makeSatellites(radius, direction, rng),
      })
      cursor += rng.range(280, 400)
    } else {
      const radius = cursor
      const width = rng.range(90, 140)
      belts.push({
        radius,
        width,
        count: perBelt,
        orbitSpeed: orbitSpeedAt(radius),
      })
      cursor += width * 0.5 + rng.range(240, 340)
    }
  }

  // Guarantee at least one landable planet in every system.
  if (planets.length > 0 && !planets.some(planet => planet.habitable)) {
    const planet = planets[rng.int(0, planets.length - 1)]
    planet.habitable = true
    planet.description = HABITABLE_DESCRIPTIONS[rng.int(0, HABITABLE_DESCRIPTIONS.length - 1)]
  }

  // Occasionally add a second, outer station hub.
  if (rng.next() < config.stationChance) {
    stations.push(makeStation(rng, cursor + rng.range(140, 260), direction))
  }

  const hazards: HazardKind[] = []
  for (const hazard of HAZARD_KINDS) {
    if (rng.next() < config.hazardChance) hazards.push(hazard)
  }

  return {
    id: `${kind}-${seed.toString(16)}`,
    name: pickName(rng),
    kind,
    seed,
    starFrame,
    starColor,
    starRadius,
    planets,
    stations,
    belts,
    asteroidCount: belts.reduce((total, belt) => total + belt.count, 0),
    hazards,
  }
}
