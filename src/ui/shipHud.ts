import { Container } from 'pixi.js'

import { COLOR } from '~/ui/const'
import { StatArc, StatAtan, CargoGauge, type CargoSection } from '~/ui/indicator'
import { ratioOf } from '~/utils/math'

const GAP = 12
// Multiplier applied to thrust to obtain the speedometer's full-scale value.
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
  private speed = new StatAtan('icon.engine', COLOR.cerulean)
  private fuel = new StatArc('icon.fuel_tank', COLOR.orange80)
  private cargo = new CargoGauge()
  private hull = new StatArc('icon.hull', COLOR.ice)
  private energy = new StatAtan('icon.generator', COLOR.orange60, true)
  private items = [this.fuel, this.speed, this.cargo, this.energy, this.hull]
  private widths: number[]
  public readonly dms: { width: number, height: number }

  constructor() {
    super()
    this.addChild(...this.items)
    this.widths = this.items.map(el => el instanceof StatAtan ? el.dms.width >> 1 : el.width)
    const width = this.widths.reduce((acc, cur) => acc + cur, 0) + GAP * (this.widths.length - 1)
    const height = this.items.reduce((acc, cur) => cur.dms.height > acc ? cur.dms.height : acc, 0)
    this.dms = { width, height }
    this.layout(this.dms.width)
  }

  public setValues(values: ShipHudValues, animate = true) {
    this.speed.setRatio(ratioOf(values.speed, values.speedMax), animate)
    this.speed.setValue(values.speed)
    this.fuel.setRatio(ratioOf(values.fuel, values.fuelMax), animate)
    this.fuel.setValue(values.fuel)
    this.hull.setRatio(ratioOf(values.hull, values.hullMax), animate)
    this.hull.setValue(values.hull)
    this.energy.setRatio(ratioOf(values.energy, values.energyMax), animate)
    this.energy.setValue(values.energy)
  }

  public setCargo(used: number, capacity: number, stacks?: readonly CargoSection[]) {
    this.cargo.setValue(used, capacity, stacks)
  }

  public update(deltaMS: number) {
    this.speed.update(deltaMS)
    this.fuel.update(deltaMS)
    this.hull.update(deltaMS)
    this.energy.update(deltaMS)
  }

  public layout(maxWidth: number) {
    const scale = maxWidth > 0 && maxWidth < this.dms.width ? maxWidth / this.dms.width : 1
    this.scale.set(scale)
    let pos = -this.dms.width >> 1
    for (let i = 0; i < this.items.length; i += 1) {
      const item = this.items[i]
      const shiftX = item === this.speed ? this.widths[i] * 1.25 : item === this.energy ? -this.widths[i] * 0.25 : this.widths[i] >> 1
      item.position.set(pos + shiftX, item === this.cargo ? this.dms.height - (item.dms.height * 1.75) : 0)
      pos += this.widths[i] + GAP
    }
  }
}
