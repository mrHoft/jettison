import { Container } from 'pixi.js'

import { anchorToLocal, getShipScheme, getSlotAnchors, type AnchorPoint, type ShipScheme } from '~/data/ship.scheme'
import { DEFAULT_SHIP_ID, SHIP_CATALOG } from '~/data/ships'
import type { Module, ShipStats, Unit } from '~/data/types'
import { MODULES } from '~/data/modules'
import { UNITS } from '~/data/units'
import type { ControlState } from '~/input/input'
import type { CargoHold } from '~/game/cargo'
import { ShipBody, type FlightControls, type FlightTuning } from '~/game/flight'
import { ShipView } from '~/game/shipView'

/** Starter loadout used for a fresh profile. */
export const DEFAULT_UNIT_LOADOUT = ['extractor1', 'tractor1']
export const DEFAULT_MODULE_LOADOUT = ['auto_repair1']

/** Collision radius in ship-frame pixels (before display scale). */
const SHIP_COLLISION_RADIUS = 38
/** Minimum local anchor projection (px) for a slot to count as on the impacted side. */
const SIDE_IMPACT_MARGIN = 6

/** Player ship entity: physics body, fitted units, cargo and Pixi view. */
export class PlayerShip extends Container {
  public readonly body: ShipBody
  public readonly scheme: ShipScheme
  public readonly units: Unit[]
  public readonly modules: Module[]
  /** Slot indices for each entry in `units`, kept parallel as units are destroyed. */
  private readonly unitSlots: number[] = []
  private readonly unitAnchors: AnchorPoint[]
  private readonly view: ShipView

  constructor(
    shipId = DEFAULT_SHIP_ID,
    unitIds: readonly (string | null)[] = DEFAULT_UNIT_LOADOUT,
    moduleIds: readonly (string | null)[] = DEFAULT_MODULE_LOADOUT,
    cargo?: CargoHold,
    stats?: ShipStats,
    tuning?: Partial<FlightTuning>,
  ) {
    super()
    const ship = SHIP_CATALOG[shipId] ?? SHIP_CATALOG[DEFAULT_SHIP_ID]
    this.scheme = getShipScheme(ship.id)
    this.body = new ShipBody({ stats: stats ?? ship.stats, tuning, cargo })
    this.unitAnchors = getSlotAnchors(ship.id, 'units', unitIds.length)
    this.units = []
    unitIds.forEach((id, slot) => {
      if (!id) return
      const unit = UNITS[id]
      if (!unit) return
      this.units.push(unit)
      this.unitSlots.push(slot)
    })
    this.modules = []
    for (const id of moduleIds) {
      if (!id) continue
      const module = MODULES[id]
      if (module) this.modules.push(module)
    }
    this.view = new ShipView(ship.id, this.scheme)
    this.addChild(this.view)
  }

  public get cargo(): CargoHold {
    return this.body.cargo
  }

  public get collisionRadius(): number {
    return SHIP_COLLISION_RADIUS * this.scale.x
  }

  /**
   * Destroys fitted units whose slot anchors lie on the impacted side.
   * `impactX`/`impactY` point from the ship toward the impact source in world space.
   */
  public destroyUnitsOnSide(impactX: number, impactY: number): Unit[] {
    const length = Math.hypot(impactX, impactY)
    if (length <= 0) return []

    const cos = Math.cos(this.body.angle)
    const sin = Math.sin(this.body.angle)
    const localX = (impactX * cos + impactY * sin) / length
    const localY = (-impactX * sin + impactY * cos) / length

    const destroyed: Unit[] = []
    for (let i = this.unitSlots.length - 1; i >= 0; i -= 1) {
      const anchor = this.unitAnchors[this.unitSlots[i]]
      if (!anchor) continue
      const local = anchorToLocal(anchor)
      const alignment = local.x * localX + local.y * localY
      if (alignment <= SIDE_IMPACT_MARGIN) continue
      destroyed.push(this.units[i])
      this.units.splice(i, 1)
      this.unitSlots.splice(i, 1)
    }
    return destroyed.reverse()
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
