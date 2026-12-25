import type { Random } from '~/utils/random'

const PROPS = {
  prefixes: [
    'Vega', 'Helios', 'Orion', 'Cinder', 'Maelrift', 'Nyx',
    'Tycho', 'Erebus', 'Halcyon', 'Vesper', 'Kestrel', 'Solace',
  ],
  suffixes: ['Reach', 'Belt', 'Drift', 'Expanse', 'Verge', 'Fields', 'Gate', 'Wake'],
}

export function pickName(rng: Random): string {
  const prefix = PROPS.prefixes[rng.int(0, PROPS.prefixes.length - 1)]
  const suffix = PROPS.suffixes[rng.int(0, PROPS.suffixes.length - 1)]
  return `${prefix} ${suffix}`
}
