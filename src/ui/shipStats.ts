import { Container, Graphics, Sprite, type Text } from 'pixi.js'

import { COLOR } from './const'
import { ARC_SIZE, CARGO_WIDTH, CargoGauge, ratioOf, StatArc, type CargoSection } from './shipHud'
import { createLabel } from './label'

const VALUE_SIZE = 58
const VALUE_RADIUS = 10
const VALUE_ICON_SIZE = 24
const STATS_GAP = 12

const GENERATOR_WIDTH = 52
const BATTERY_WIDTH = 38
const BATTERY_HEIGHT = 52
const BATTERY_RADIUS = 8
const BATTERY_PADDING = 4
const BATTERY_GAP = 1
const BATTERY_SECTIONS = 8
const BATTERY_TERMINAL_WIDTH = 14
const BATTERY_TERMINAL_HEIGHT = 4
const BATTERY_CENTER_X = 0
const BATTERY_TOP = -24
const BATTERY_NORMAL_COLOR = COLOR.orange60

const STATS_BASE_WIDTH = CARGO_WIDTH + ARC_SIZE * 2 + VALUE_SIZE * 3 + GENERATOR_WIDTH + STATS_GAP * 6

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

/** Compact numeric stat badge: icon with its value underneath. */
class ValueIndicator extends Container {
  private readonly valueText: Text

  constructor(alias: string, color: number) {
    super()
    const bg = new Graphics()
      .roundRect(-VALUE_SIZE * 0.5, -VALUE_SIZE * 0.5, VALUE_SIZE, VALUE_SIZE, VALUE_RADIUS)
      .fill({ color: COLOR.c10, alpha: 0.8 })
      .stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })
    const icon = Sprite.from(alias)
    icon.anchor.set(0.5)
    icon.tint = color
    icon.alpha = 0.9
    const { width, height } = icon.texture
    const scale = VALUE_ICON_SIZE / Math.max(width, height)
    icon.scale.set(scale)
    icon.position.set(0, -9)
    this.valueText = createLabel('0', { size: 11, color: COLOR.orange80, weight: 'bold', anchor: 0.5 })
    this.valueText.position.set(0, 15)
    this.addChild(bg, icon, this.valueText)
  }

  public setValue(value: string) {
    if (this.valueText.text === value) return
    this.valueText.text = value
  }
}

/** Battery-view generator gauge: horizontal charge sections relative to max consumption. */
class GeneratorIndicator extends Container {
  private readonly graphics = new Graphics()
  private signature = '0:0'

  constructor() {
    super()
    this.addChild(this.graphics)
    this.draw(0, false)
  }

  public setEnergy(generation: number, consumption: number) {
    const ratio = consumption > 0 ? generation / consumption : 1
    const filled = Math.min(BATTERY_SECTIONS, Math.max(0, Math.round(ratio * BATTERY_SECTIONS)))
    const deficit = consumption >= generation
    const signature = `${filled}:${deficit ? 1 : 0}`
    if (signature === this.signature) return
    this.signature = signature
    this.draw(filled, deficit)
  }

  private draw(filled: number, deficit: boolean) {
    const graphics = this.graphics
    graphics.clear()

    const bodyLeft = BATTERY_CENTER_X - BATTERY_WIDTH * 0.5
    graphics
      .roundRect(
        BATTERY_CENTER_X - BATTERY_TERMINAL_WIDTH * 0.5,
        BATTERY_TOP - BATTERY_TERMINAL_HEIGHT,
        BATTERY_TERMINAL_WIDTH,
        BATTERY_TERMINAL_HEIGHT,
        2,
      )
      .fill({ color: COLOR.c60, alpha: 0.9 })
    graphics
      .roundRect(bodyLeft, BATTERY_TOP, BATTERY_WIDTH, BATTERY_HEIGHT, BATTERY_RADIUS)
      .fill({ color: COLOR.c10, alpha: 0.8 })
      .stroke({ width: 1, color: COLOR.c60, alpha: 0.75 })

    const innerWidth = BATTERY_WIDTH - BATTERY_PADDING * 2
    const innerHeight = BATTERY_HEIGHT - BATTERY_PADDING * 2
    const rowHeight = (innerHeight - BATTERY_GAP * (BATTERY_SECTIONS - 1)) / BATTERY_SECTIONS
    const bottom = BATTERY_TOP + BATTERY_HEIGHT - BATTERY_PADDING
    const rowX = bodyLeft + BATTERY_PADDING
    for (let i = 0; i < BATTERY_SECTIONS; i += 1) {
      const y = bottom - (i + 1) * rowHeight - i * BATTERY_GAP
      const active = i < filled
      const color = active ? (deficit ? COLOR.red : BATTERY_NORMAL_COLOR) : COLOR.c20
      graphics
        .roundRect(rowX, y, innerWidth, rowHeight, 1)
        .fill({ color, alpha: active ? 0.95 : 0.8 })
    }
  }
}

/** Hangar bottom strip: cargo, current fuel/hull arcs, max stat badges and generator load. */
export class ShipStats extends Container {
  private readonly cargo = new CargoGauge()
  private readonly fuelArc = new StatArc('icon.fuel_tank', COLOR.orange80)
  private readonly hullArc = new StatArc('icon.hull', COLOR.ice)
  private readonly engine = new ValueIndicator('icon.engine', COLOR.cerulean)
  private readonly turnEngine = new ValueIndicator('icon.turn_engine', COLOR.ice)
  private readonly autoRepair = new ValueIndicator('icon.repair', COLOR.green)
  private readonly generator = new GeneratorIndicator()
  private readonly items = [
    this.engine,
    this.turnEngine,
    this.fuelArc,
    this.cargo,
    this.hullArc,
    this.autoRepair,
    this.generator,
  ]
  private readonly widths = [
    VALUE_SIZE,
    VALUE_SIZE,
    ARC_SIZE,
    CARGO_WIDTH,
    ARC_SIZE,
    VALUE_SIZE,
    GENERATOR_WIDTH,
  ]

  constructor() {
    super()
    this.addChild(...this.items)
    this.layout(STATS_BASE_WIDTH)
  }

  public setValues(values: ShipStatsValues, animate = true) {
    this.fuelArc.setRatio(ratioOf(values.fuel, values.fuelMax), animate)
    this.fuelArc.setValue(values.fuel)
    this.hullArc.setRatio(ratioOf(values.hull, values.hullMax), animate)
    this.hullArc.setValue(values.hull)
    this.engine.setValue(`${values.thrust}`)
    this.turnEngine.setValue(`${values.turn}`)
    const repair = Math.round(values.autoRepair * 100) / 100
    this.autoRepair.setValue(`${repair}/s`)
    this.generator.setEnergy(values.energyGeneration, values.energyConsumption)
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
    const scale = maxWidth > 0 && maxWidth < STATS_BASE_WIDTH ? maxWidth / STATS_BASE_WIDTH : 1
    this.scale.set(scale)
    let cursor = -STATS_BASE_WIDTH * 0.5
    for (let i = 0; i < this.items.length; i += 1) {
      const width = this.widths[i]
      this.items[i].position.set(cursor + width * 0.5, 0)
      cursor += width + STATS_GAP
    }
  }
}
