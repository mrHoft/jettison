import type { Ship } from '~/data/types'

export const DEFAULT_SHIP_ID = 'ship01'

export const SHIP_CATALOG: Record<string, Ship> = {
  ship01: {
    id: 'ship01',
    name: 'Kestrel',
    description: 'Balanced starter hull. Reliable engines and room to grow.',
    stats: { hull: 90, cargo: 24, fuel: 70, energy: 50, thrust: 240, turn: 2.6, brake: 260, unitSlots: 2, moduleSlots: 1 },
    price: 0,
  },
  ship02: {
    id: 'ship02',
    name: 'Vesper',
    description: 'Light interceptor. Fast to turn, thin hull, minimal cargo.',
    stats: { hull: 75, cargo: 16, fuel: 80, energy: 60, thrust: 300, turn: 3.2, brake: 300, unitSlots: 2, moduleSlots: 1 },
    price: 12000,
  },
  ship03: {
    id: 'ship03',
    name: 'Halcyon',
    description: 'Long-range scout with efficient fuel tanks.',
    stats: { hull: 110, cargo: 28, fuel: 90, energy: 55, thrust: 250, turn: 2.5, brake: 270, unitSlots: 2, moduleSlots: 2 },
    price: 24000,
  },
  ship04: {
    id: 'ship04',
    name: 'Ember',
    description: 'Aggressive mining hull with strong thrust and a firm nose.',
    stats: { hull: 130, cargo: 30, fuel: 85, energy: 65, thrust: 265, turn: 2.5, brake: 280, unitSlots: 3, moduleSlots: 1 },
    price: 36000,
  },
  ship05: {
    id: 'ship05',
    name: 'Mule',
    description: 'Compact hauler. Big cargo bay, sluggish thrusters.',
    stats: { hull: 150, cargo: 55, fuel: 95, energy: 60, thrust: 220, turn: 2.1, brake: 240, unitSlots: 3, moduleSlots: 2 },
    price: 52000,
  },
  ship06: {
    id: 'ship06',
    name: 'Verdant',
    description: 'Wide-frame prospector with balanced cargo and fuel.',
    stats: { hull: 180, cargo: 60, fuel: 100, energy: 70, thrust: 215, turn: 2.0, brake: 250, unitSlots: 3, moduleSlots: 2 },
    price: 70000,
  },
  ship07: {
    id: 'ship07',
    name: 'Corsair',
    description: 'Fast raider hull with strong thrust and a decent hold.',
    stats: { hull: 160, cargo: 40, fuel: 110, energy: 75, thrust: 270, turn: 2.6, brake: 290, unitSlots: 3, moduleSlots: 2 },
    price: 92000,
  },
  ship08: {
    id: 'ship08',
    name: 'Bulwark',
    description: 'Armored gunship. Heavy hull and extra module slots.',
    stats: { hull: 280, cargo: 52, fuel: 115, energy: 80, thrust: 230, turn: 2.1, brake: 300, unitSlots: 4, moduleSlots: 2 },
    price: 118000,
  },
  ship09: {
    id: 'ship09',
    name: 'Rook',
    description: 'Industrial freighter built for long mining runs.',
    stats: { hull: 300, cargo: 90, fuel: 120, energy: 85, thrust: 205, turn: 1.9, brake: 260, unitSlots: 4, moduleSlots: 2 },
    price: 146000,
  },
  ship10: {
    id: 'ship10',
    name: 'Prospector',
    description: 'Specialized mining hull with deep cargo and fuel reserves.',
    stats: { hull: 260, cargo: 76, fuel: 130, energy: 95, thrust: 240, turn: 2.2, brake: 280, unitSlots: 4, moduleSlots: 3 },
    price: 178000,
  },
  ship11: {
    id: 'ship11',
    name: 'Vanguard',
    description: 'Front-line veteran ship. Strong across the board.',
    stats: { hull: 340, cargo: 84, fuel: 140, energy: 105, thrust: 290, turn: 2.5, brake: 330, unitSlots: 5, moduleSlots: 3 },
    price: 218000,
  },
  ship12: {
    id: 'ship12',
    name: 'Phantom',
    description: 'Prototype stealth hull. The best stats credits can buy.',
    stats: { hull: 400, cargo: 100, fuel: 160, energy: 130, thrust: 340, turn: 2.8, brake: 380, unitSlots: 6, moduleSlots: 4 },
    price: 265000,
  },
}

/** Hulls offered for sale in hangar shipyards, in catalog order. */
export const SHIP_STOCK: Ship[] = Object.values(SHIP_CATALOG)
