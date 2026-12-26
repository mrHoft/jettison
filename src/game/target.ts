import type { SpaceLocation } from '~/game/locations'

export type TargetEntity = SpaceLocation

export interface PointerTarget {
  current: TargetEntity | null
}

/** Interactive planet or station currently hovered by the pointer. */
export const target: PointerTarget = { current: null }
