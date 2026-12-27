import type { SectorConfig, SectorKind } from '~/data/types'

export const SECTOR_KINDS: Record<SectorKind, SectorConfig> = {
  open: {
    label: 'Open Space',
    asteroidDensity: 0.15,
    stationChance: 0.35,
    planetChance: 0.2,
    hazardCount: 0,
  },
  loose: {
    label: 'Loose Belt',
    asteroidDensity: 0.6,
    stationChance: 0.2,
    planetChance: 0.15,
    hazardCount: 1,
  },
  dense: {
    label: 'Dense Belt',
    asteroidDensity: 1.4,
    stationChance: 0.1,
    planetChance: 0.1,
    hazardCount: 2,
  },
}
