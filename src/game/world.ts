import type { StarSystem } from '~/data/types'
import { PROPS } from '~/game/props'

export type DockKind = 'station' | 'planet' | 'wormhole'

export interface DockTarget {
  kind: DockKind
  name: string
  description: string
}

const defaultDockTarget: DockTarget = PROPS.world.defaultDockTarget

let currentSystem: StarSystem | null = null
let dockTarget: DockTarget = defaultDockTarget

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
    dockTarget = target ?? defaultDockTarget
  },
}
