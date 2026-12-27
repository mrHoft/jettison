import { Container } from 'pixi.js'

import { anchorToLocal, getShipScheme, getSlotAnchors, type AnchorPoint, type ShipScheme } from '~/data/ship.scheme'
import { DEFAULT_SHIP_ID, SHIP_CATALOG } from '~/data/ships'
import type { Module, ShipStats, Unit } from '~/data/types'
import { MODULES } from '~/data/modules'
import { UNITS } from '~/data/units'
import type { CargoHold } from '~/game/cargo'
import { ShipBody, type FlightControls, type FlightTuning } from '~/game/flight'
import { PROPS } from '~/game/props'
import { ShipView } from '~/game/shipView'
import { clamp } from '~/utils/math'

const { defaultUnitLoadout, defaultModuleLoadout, shipCollisionRadius, sideImpactMargin } = PROPS.player

export interface UnitImpact {
  unit: Unit
  slot: number
  integrity: number
}

export interface UnitImpactResult {
  damaged: UnitImpact[]
  destroyed: UnitImpact[]
}

/** Player ship entity: physics body, fitted units, cargo and Pixi view. */
export class PlayerShip extends Container {
  public readonly body: ShipBody
  public readonly scheme: ShipScheme
  public readonly units: Unit[]
  public readonly modules: Module[]
  /** Slot indices for each entry in `units`, kept parallel as units are destroyed. */
  public readonly unitSlots: number[] = []
  /** Runtime integrity (0..unit weight) for each entry in `units`. */
  public readonly unitIntegrity: number[] = []
  private readonly unitAnchors: AnchorPoint[]
  private readonly view: ShipView

  constructor(
    shipId = DEFAULT_SHIP_ID,
    unitIds: readonly (string | null)[] = defaultUnitLoadout,
    moduleIds: readonly (string | null)[] = defaultModuleLoadout,
    cargo?: CargoHold,
    stats?: ShipStats,
    tuning?: Partial<FlightTuning>,
    unitIntegrity?: readonly number[],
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
      this.unitIntegrity.push(clamp(unitIntegrity?.[slot] ?? unit.weight, 0, unit.weight))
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
    return shipCollisionRadius * this.scale.x
  }

  /**
   * Damages fitted units whose slot anchors lie on the impacted side. Units
   * are destroyed only when their integrity reaches zero.
   * `impactX`/`impactY` point from the ship toward the impact source in world space.
   */
  public damageUnitsOnSide(impactX: number, impactY: number, damage: number): UnitImpactResult {
    const result: UnitImpactResult = { damaged: [], destroyed: [] }
    const length = Math.hypot(impactX, impactY)
    if (length <= 0 || damage <= 0) return result

    const cos = Math.cos(this.body.angle)
    const sin = Math.sin(this.body.angle)
    const localX = (impactX * cos + impactY * sin) / length
    const localY = (-impactX * sin + impactY * cos) / length

    for (let i = this.unitSlots.length - 1; i >= 0; i -= 1) {
      const slot = this.unitSlots[i]
      const anchor = this.unitAnchors[slot]
      if (!anchor) continue
      const local = anchorToLocal(anchor)
      const alignment = local.x * localX + local.y * localY
      if (alignment <= sideImpactMargin) continue
      const integrity = Math.max(0, this.unitIntegrity[i] - damage)
      this.unitIntegrity[i] = integrity
      const impact: UnitImpact = { unit: this.units[i], slot, integrity }
      if (integrity <= 0) {
        result.destroyed.push(impact)
        this.units.splice(i, 1)
        this.unitSlots.splice(i, 1)
        this.unitIntegrity.splice(i, 1)
      } else {
        result.damaged.push(impact)
      }
    }
    result.damaged.reverse()
    result.destroyed.reverse()
    return result
  }

  /** Applies profile unit integrity (indexed by ship slot) to the fitted units. */
  public setUnitIntegrity(slotIntegrity: readonly number[]) {
    for (let i = 0; i < this.unitSlots.length; i += 1) {
      const slot = this.unitSlots[i]
      const max = this.units[i].weight
      this.unitIntegrity[i] = clamp(slotIntegrity[slot] ?? max, 0, max)
    }
  }

  /** Restores unit integrity up to `amount` total. Returns the amount repaired. */
  public repairUnits(amount: number): number {
    if (amount <= 0) return 0
    let remaining = amount
    let repaired = 0
    for (let i = 0; i < this.unitIntegrity.length && remaining > 0; i += 1) {
      const max = this.units[i].weight
      const missing = max - this.unitIntegrity[i]
      if (missing <= 0) continue
      const apply = missing < remaining ? missing : remaining
      this.unitIntegrity[i] += apply
      remaining -= apply
      repaired += apply
    }
    return repaired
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

  public update(deltaSeconds: number, controls: FlightControls, energyDrain = 0, inRadiation = false) {
    const flight: FlightControls = {
      thrust: controls.thrust,
      brake: controls.brake,
      turn: controls.turn,
    }
    this.body.update(deltaSeconds, flight, energyDrain)
    this.position.set(this.body.x, this.body.y)
    this.rotation = this.body.angle
    this.view.update(deltaSeconds * 1000, flight, this.body.hullRatio, inRadiation)
  }
}
