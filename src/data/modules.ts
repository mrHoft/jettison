import type { Module } from './types'

export const MODULES: Record<string, Module> = {
  auto_repair1: {
    id: 'auto_repair1',
    name: 'Nano Repair',
    type: 'auto-repair',
    description: 'Slowly restores hull while powered.',
    energy: 3,
    value: 0.15,
    price: 3000,
  },
  auto_repair2: {
    id: 'auto_repair2',
    name: 'Auto-Repair II',
    type: 'auto-repair',
    description: 'Twice the repair rate of the basic module.',
    energy: 5,
    value: 3,
    price: 11000,
  },
  signal_amplifier: {
    id: 'signal_amplifier',
    name: 'Signal Amplifier',
    type: 'signal-amplifier',
    description: 'Boosts extractor and tractor range.',
    energy: 2,
    value: 0.25,
    price: 4500,
  },
  mineral_scanner: {
    id: 'mineral_scanner',
    name: 'Mineral Scanner',
    type: 'mineral-scanner',
    description: 'Highlights high-value asteroids.',
    energy: 3,
    value: 1,
    price: 5500,
  },
  lidar: {
    id: 'lidar',
    name: 'Lidar Array',
    type: 'lidar',
    description: 'Shows extractor, tractor and scanner ranges on the HUD.',
    energy: 2,
    value: 1,
    price: 3500,
  },
}
