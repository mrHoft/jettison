import { Container } from 'pixi.js'

import { COLOR } from '~/ui/const'
import { CargoGauge, type CargoSection } from '~/ui/indicator/cargoGauge'
import { StatArc } from '~/ui/indicator/statArc'
import { ratioOf } from '~/utils/math'

const GAP = 12

/** Multiplier applied to thrust to obtain the speedometer's full-scale value. */
export const SPEED_GAUGE_MULTIPLIER = 2

export interface ShipHudValues {
  speed: number
  speedMax: number
  fuel: number
  fuelMax: number
  hull: number
  hullMax: number
  energy: number
  energyMax: number
}

/** Shared bottom HUD: speed, fuel, cargo, hull and energy sectioned gauges. */
export class ShipHud extends Container {
  private speedArc = new StatArc('icon.engine', COLOR.cerulean)
  private fuelArc = new StatArc('icon.fuel_tank', COLOR.orange80)
  private cargo = new CargoGauge()
  private hullArc = new StatArc('icon.hull', COLOR.ice)
  private energyArc = new StatArc('icon.generator', COLOR.orange60)
  private items = [this.speedArc, this.fuelArc, this.cargo, this.hullArc, this.energyArc]
  private widths: number[]
  public readonly dms: { width: number, height: number }

  constructor() {
    super()
    this.addChild(...this.items)
    this.widths = this.items.map(el => el.dms.width)
    this.dms = { width: this.widths.reduce((acc, cur) => acc + cur, 0) + GAP * (this.widths.length - 1), height: 0 }
    this.layout(this.dms.width)
  }

  public setValues(values: ShipHudValues, animate = true) {
    this.speedArc.setRatio(ratioOf(values.speed, values.speedMax), animate)
    this.speedArc.setValue(values.speed)
    this.fuelArc.setRatio(ratioOf(values.fuel, values.fuelMax), animate)
    this.fuelArc.setValue(values.fuel)
    this.hullArc.setRatio(ratioOf(values.hull, values.hullMax), animate)
    this.hullArc.setValue(values.hull)
    this.energyArc.setRatio(ratioOf(values.energy, values.energyMax), animate)
    this.energyArc.setValue(values.energy)
  }

  public setCargo(used: number, capacity: number, stacks?: readonly CargoSection[]) {
    this.cargo.setCargo(used, capacity, stacks)
  }

  public update(deltaMS: number) {
    this.speedArc.update(deltaMS)
    this.fuelArc.update(deltaMS)
    this.hullArc.update(deltaMS)
    this.energyArc.update(deltaMS)
  }

  /** Centers the row at the container origin, scaling it down to fit `maxWidth`. */
  public layout(maxWidth: number) {
    const scale = maxWidth > 0 && maxWidth < this.dms.width ? maxWidth / this.dms.width : 1
    this.scale.set(scale)
    let cursor = -this.dms.width >> 1
    for (let i = 0; i < this.items.length; i += 1) {
      const width = this.widths[i]
      this.items[i].position.set(cursor + (width >> 1), 0)
      cursor += width + GAP
    }
  }
}
