import { SECTOR_KINDS } from '~/data/sectors'
import { SPACE_OBJECTS } from '~/data/spaceObjects'
import { PROPS } from '~/game/props'
import type {
  BeltSpec,
  HazardKind,
  PlanetSpec,
  SatelliteSpec,
  SectorKind,
  StarSystem,
  StationSpec,
} from '~/data/types'
import { pickName } from '~/utils/name'
import { Random } from '~/utils/random'

const DEFAULT_SYSTEM_SEED = 0x5ec7021
const TAU = 6.283185307179586

function pickKind(rng: Random): SectorKind {
  let roll = rng.next()
  for (const [kind, weight] of PROPS.system.kindWeights) {
    roll -= weight
    if (roll <= 0) return kind
  }
  return PROPS.system.kindWeights[0][0]
}

function shuffle<T>(items: T[], rng: Random) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i)
    const swap = items[i]
    items[i] = items[j]
    items[j] = swap
  }
}

function makeSatellites(radius: number, direction: number, rng: Random, frames: string[]): SatelliteSpec[] {
  if (frames.length === 0 || rng.next() >= 0.55) return []
  const count = Math.min(rng.int(1, 2), frames.length)
  const [minSize, maxSize] = SPACE_OBJECTS.satellite.baseSize
  const satellites: SatelliteSpec[] = []
  for (let i = 0; i < count; i += 1) {
    const frame = frames.pop()
    if (!frame) break
    satellites.push({
      frame,
      radius: rng.range(minSize, maxSize),
      orbitRadius: radius + rng.range(22, 44),
      orbitAngle: rng.range(0, TAU),
      orbitSpeed: direction * rng.range(PROPS.system.satelliteOrbitSpeed[0], PROPS.system.satelliteOrbitSpeed[1]),
    })
  }
  return satellites
}

function makeStation(rng: Random, orbitRadius: number, direction: number, frame: string): StationSpec {
  const station = SPACE_OBJECTS.station
  const [minSize, maxSize] = station.baseSize
  return {
    name: station.names[rng.int(0, station.names.length - 1)],
    description: station.descriptions[rng.int(0, station.descriptions.length - 1)],
    frame,
    radius: rng.range(minSize, maxSize),
    orbitRadius,
    orbitAngle: rng.range(0, TAU),
    orbitSpeed: direction * PROPS.system.orbitSpeed / orbitRadius,
  }
}

/** Procedurally builds a star system: central star, orbiting planets/satellites/stations and 1-2 belts. */
export function generateStarSystem(seed = DEFAULT_SYSTEM_SEED): StarSystem {
  const rng = new Random(seed)
  const kind = pickKind(rng)
  const config = SECTOR_KINDS[kind]
  const [starMinSize, starMaxSize] = SPACE_OBJECTS.star.baseSize
  const starRadius = rng.range(starMinSize, starMaxSize)
  const starFrame = SPACE_OBJECTS.star.alias[rng.int(0, SPACE_OBJECTS.star.alias.length - 1)]
  const direction = rng.next() < 0.5 ? -1 : 1
  const orbitSpeedAt = (radius: number) => direction * PROPS.system.orbitSpeed / radius

  const planetFrames = [...SPACE_OBJECTS.planet.alias]
  const satelliteFrames = [...SPACE_OBJECTS.satellite.alias]
  const stationFrames = [...SPACE_OBJECTS.station.alias]
  shuffle(planetFrames, rng)
  shuffle(satelliteFrames, rng)
  shuffle(stationFrames, rng)

  const stationOrbit = starRadius + rng.range(210, 280)
  const stations: StationSpec[] = [makeStation(rng, stationOrbit, direction, stationFrames.pop() ?? SPACE_OBJECTS.station.alias[0])]

  const planetCount = kind === 'open' ? rng.int(PROPS.system.planetCount.open, PROPS.system.planetCount.open + 1) : rng.int(PROPS.system.planetCount.dense, PROPS.system.planetCount.dense + 1)
  const beltCount = kind === 'dense' ? 2 : kind === 'loose' ? rng.int(1, 2) : 1
  const slots: Array<'planet' | 'belt'> = []
  for (let i = 0; i < planetCount; i += 1) slots.push('planet')
  for (let i = 0; i < beltCount; i += 1) slots.push('belt')
  shuffle(slots, rng)

  const planets: PlanetSpec[] = []
  const belts: BeltSpec[] = []
  const perBelt = (PROPS.system.baseAsteroidCount * PROPS.system.densityMultiplier[kind]) | 0
  let cursor = stationOrbit + rng.range(360, 440)
  const planetData = SPACE_OBJECTS.planet

  for (const slot of slots) {
    if (slot === 'planet') {
      const orbitRadius = cursor
      const [planetMinSize, planetMaxSize] = planetData.baseSize
      const radius = rng.range(planetMinSize, planetMaxSize)
      const habitable = rng.next() < config.planetChance * 2.2
      planets.push({
        name: planetData.names[rng.int(0, planetData.names.length - 1)],
        description: habitable
          ? planetData.habitableDescriptions[rng.int(0, planetData.habitableDescriptions.length - 1)]
          : planetData.barrenDescriptions[rng.int(0, planetData.barrenDescriptions.length - 1)],
        frame: planetFrames.pop() ?? planetData.alias[0],
        radius,
        orbitRadius,
        orbitAngle: rng.range(0, TAU),
        orbitSpeed: orbitSpeedAt(orbitRadius),
        habitable,
        satellites: makeSatellites(radius, direction, rng, satelliteFrames),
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
    planet.description = planetData.habitableDescriptions[rng.int(0, planetData.habitableDescriptions.length - 1)]
  }

  // Occasionally add a second, outer station hub.
  if (rng.next() < config.stationChance) {
    stations.push(makeStation(rng, cursor + rng.range(140, 260), direction, stationFrames.pop() ?? SPACE_OBJECTS.station.alias[0]))
  }

  // Sector hazardChance is the chance a system has any hazards; kinds are picked separately.
  const hazards: HazardKind[] = []
  if (rng.next() < config.hazardChance) {
    const pool = [...PROPS.hazards.kinds]
    shuffle(pool, rng)
    hazards.push(pool[0])
    if (pool.length > 1 && rng.next() < PROPS.hazards.secondKindChance) hazards.push(pool[1])
  }

  return {
    id: `${kind}-${seed.toString(16)}`,
    name: pickName(rng),
    kind,
    seed,
    starFrame,
    starRadius,
    planets,
    stations,
    belts,
    asteroidCount: belts.reduce((total, belt) => total + belt.count, 0),
    hazards,
  }
}
