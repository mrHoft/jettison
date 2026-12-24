import type { Container } from 'pixi.js'

export interface CargoSection {
  size: number
  color: number
}

export type Indicator = Container & {
  dms: { width: number, height: number }
  setValue: (_value: number | string, _max?: number, _stacks?: CargoSection[]) => void
}

export type IndicatorConstructor = new (alias: string, color: number) => Indicator
