import { Container } from 'pixi.js'

import { COLOR } from '~/ui/const'
import { BatteryIndicator } from '~/ui/indicator/battery'
import { CargoGauge, type CargoSection } from '~/ui/indicator/cargoGauge'
import { StatArc } from '~/ui/indicator/statArc'
import { ValueIndicator } from '~/ui/indicator/valueIndicator'
import { FuelIndicator } from './indicator/fuel'
import { ratioOf } from '~/utils/math'
import { StatAtan } from './indicator/statAtan'

const GAP = 12

export interface ShipStatsValues {
  fuel: number
  fuelMax: number
  hull: number
  hullMax: number
  thrust: number
  turn: number
  autoRepair: number
  energyGeneration: number
  energyConsumption: number
}

/** Hangar bottom strip: cargo, current fuel/hull arcs, max stat badges and generator load. */
export class ShipStats extends Container {
  private cargo = new CargoGauge()
  private fuelArc = new StatArc('icon.fuel_tank', COLOR.orange80)
  private hullArc = new StatArc('icon.hull', COLOR.ice)
  private engine = new ValueIndicator('icon.engine', COLOR.cerulean)
  private turnEngine = new ValueIndicator('icon.turn_engine', COLOR.ice)
  private autoRepair = new ValueIndicator('icon.repair', COLOR.green)
  private battery = new BatteryIndicator()
  private fuel = new FuelIndicator()
  private atan = new StatAtan('icon.hull', COLOR.ice)
  private widths: number[]
  private items = [this.atan, this.engine, this.turnEngine, this.fuelArc, this.cargo, this.hullArc, this.autoRepair, this.battery, this.fuel]
  public readonly dms: { width: number, height: number }

  constructor() {
    super()
    this.addChild(...this.items)
    this.widths = this.items.map(el => el.dms.width)
    this.dms = { width: this.widths.reduce((acc, cur) => acc + cur, 0) + GAP * (this.widths.length - 1), height: 0 }
    this.layout(this.dms.width)
  }

  public setValues(values: ShipStatsValues, animate = true) {
    this.fuelArc.setRatio(ratioOf(values.fuel, values.fuelMax), animate)
    this.fuelArc.setValue(values.fuel)
    this.hullArc.setRatio(ratioOf(values.hull, values.hullMax), animate)
    this.hullArc.setValue(values.hull)

    this.atan.setRatio(ratioOf(values.hull, values.hullMax), animate)
    this.atan.setValue(values.hull)

    this.engine.setValue(`${values.thrust}`)
    this.turnEngine.setValue(`${values.turn}`)
    const repair = Math.round(values.autoRepair * 100) / 100
    this.autoRepair.setValue(`${repair}/s`)
    this.battery.setEnergy(values.energyGeneration, values.energyConsumption)

    this.fuel.setFuel(values.fuel, values.fuelMax)
  }

  public setCargo(used: number, capacity: number, stacks?: readonly CargoSection[]) {
    this.cargo.setCargo(used, capacity, stacks)
  }

  public update(deltaMS: number) {
    this.fuelArc.update(deltaMS)
    this.hullArc.update(deltaMS)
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
