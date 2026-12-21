import type { StarSystem } from '../data/types'

export type DockKind = 'station' | 'planet'

export interface DockTarget {
  kind: DockKind
  name: string
  description: string
}

const DEFAULT_DOCK_TARGET: DockTarget = {
  kind: 'station',
  name: 'Orbital Station',
  description: 'Docking Bay 04 · Systems nominal',
}

let currentSystem: StarSystem | null = null
let dockTarget: DockTarget = DEFAULT_DOCK_TARGET

/** Session-level world state shared between the space and hangar screens. */
export const world = {
  get system(): StarSystem | null {
    return currentSystem
  },
  set system(system: StarSystem | null) {
    currentSystem = system
  },
  get dockTarget(): DockTarget {
    return dockTarget
  },
  set dockTarget(target: DockTarget | null) {
    dockTarget = target ?? DEFAULT_DOCK_TARGET
  },
}
