import { Container } from 'pixi.js'

import { getShipScheme } from '../data/ship.scheme'
import { DEFAULT_SHIP_ID, SHIP_CATALOG } from '../data/ships'
import type { ControlState } from '../input/input'
import { ShipBody, type FlightControls } from './flight'
import { ShipView } from './shipView'

/** Player ship entity: physics body + Pixi view. */
export class PlayerShip extends Container {
  public readonly body: ShipBody
  private readonly view: ShipView

  constructor(shipId = DEFAULT_SHIP_ID) {
    super()
    const ship = SHIP_CATALOG[shipId] ?? SHIP_CATALOG[DEFAULT_SHIP_ID]
    this.body = new ShipBody({ stats: ship.stats })
    this.view = new ShipView(ship.id, getShipScheme(ship.id))
    this.addChild(this.view)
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
