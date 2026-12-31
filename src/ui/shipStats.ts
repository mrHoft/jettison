import { Container } from 'pixi.js'

import { COLOR } from '~/ui/const'
import { BatteryIndicator } from '~/ui/indicator/battery'
import { CargoGauge, type CargoSection } from '~/ui/indicator/cargo'
import { SimpleIndicator } from '~/ui/indicator/simple'
import { FuelIndicator } from '~/ui/indicator/fuel'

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
  private hull = new SimpleIndicator('icon.hull', COLOR.ice)
  private engine = new SimpleIndicator('icon.engine', COLOR.ice)
  private turnEngine = new SimpleIndicator('icon.turn_engine', COLOR.ice)
  private autoRepair = new SimpleIndicator('icon.repair', COLOR.green)
  private battery = new BatteryIndicator()
  private fuel = new FuelIndicator()
  private widths: number[]
  private items = [this.fuel, this.engine, this.turnEngine, this.cargo, this.hull, this.autoRepair, this.battery]
  public readonly dms: { width: number, height: number }

  constructor() {
    super()
    this.addChild(...this.items)
    this.widths = this.items.map(el => el.dms.width)
    this.dms = {
      width: this.widths.reduce((acc, cur) => acc + cur, 0) + GAP * (this.widths.length - 1),
      height: this.items.reduce((acc, cur) => cur.dms.height > acc ? cur.dms.height : acc, 0)
    }
    this.layout(this.dms.width)
  }

  public setValues(values: ShipStatsValues) {
    this.hull.setValue(values.hull)
    this.engine.setValue(values.thrust)
    this.turnEngine.setValue(values.turn)
    const repair = Math.round(values.autoRepair * 100) / 100
    this.autoRepair.setValue(`${repair}/s`)
    this.battery.setValue(values.energyGeneration, values.energyConsumption)

    this.fuel.setValue(values.fuel, values.fuelMax)
  }

  public setCargo(used: number, capacity: number, stacks?: readonly CargoSection[]) {
    this.cargo.setValue(used, capacity, stacks)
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
