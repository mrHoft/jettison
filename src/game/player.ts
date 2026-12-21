import { Container } from 'pixi.js'

import { anchorToLocal, getShipScheme, type AnchorPoint, type ShipScheme } from '../data/ship.scheme'
import { DEFAULT_SHIP_ID, SHIP_CATALOG } from '../data/ships'
import type { Unit } from '../data/types'
import { UNITS } from '../data/units'
import type { ControlState } from '../input/input'
import type { CargoHold } from './cargo'
import { ShipBody, type FlightControls } from './flight'
import { ShipView } from './shipView'

/** Starter loadout used until equipment management is implemented. */
export const DEFAULT_UNIT_LOADOUT = ['extractor1', 'tractor1']

/** Player ship entity: physics body, fitted units, cargo and Pixi view. */
export class PlayerShip extends Container {
  public readonly body: ShipBody
  public readonly scheme: ShipScheme
  public readonly units: Unit[]
  private readonly view: ShipView

  constructor(shipId = DEFAULT_SHIP_ID, unitIds: string[] = DEFAULT_UNIT_LOADOUT) {
    super()
    const ship = SHIP_CATALOG[shipId] ?? SHIP_CATALOG[DEFAULT_SHIP_ID]
    this.scheme = getShipScheme(ship.id)
    this.body = new ShipBody({ stats: ship.stats })
    this.units = []
    for (const id of unitIds) {
      const unit = UNITS[id]
      if (unit) this.units.push(unit)
    }
    this.view = new ShipView(ship.id, this.scheme)
    this.addChild(this.view)
  }

  public get cargo(): CargoHold {
    return this.body.cargo
  }

  /** Converts a normalized ship scheme anchor into world coordinates. */
  public getAnchorWorld(anchor: AnchorPoint): AnchorPoint {
    const local = anchorToLocal(anchor)
    const scale = this.scale.x
    const lx = local.x * scale
    const ly = local.y * scale
    const cos = Math.cos(this.body.angle)
    const sin = Math.sin(this.body.angle)
    return {
      x: this.body.x + lx * cos - ly * sin,
      y: this.body.y + lx * sin + ly * cos,
    }
  }

  public update(deltaSeconds: number, controls: ControlState, energyDrain = 0) {
    const flight: FlightControls = {
      thrust: controls.thrust,
      brake: controls.brake,
      turn: controls.turn,
    }
    this.body.update(deltaSeconds, flight, energyDrain)
    this.position.set(this.body.x, this.body.y)
    this.rotation = this.body.angle
    this.view.update(deltaSeconds * 1000, flight)
  }
}
