import { MINERALS } from '../data/minerals'
import { DEFAULT_SHIP_ID, SHIP_CATALOG } from '../data/ships'
import type { Ship } from '../data/types'
import { CargoHold } from './cargo'
import { DEFAULT_MODULE_LOADOUT, DEFAULT_UNIT_LOADOUT } from './player'

/** Starting credits for a fresh pilot. */
export const STARTING_CREDITS = 2500

export type ShipPurchaseResult = 'bought' | 'selected' | 'poor' | 'cargo' | 'unknown'

/**
 * Player-wide progression shared by the hangar and space screens: credits,
 * owned hulls, the active ship, its loadout and the cargo bay.
 */
class PlayerProfile {
  public credits = STARTING_CREDITS
  public readonly unitIds: string[] = [...DEFAULT_UNIT_LOADOUT]
  public readonly moduleIds: string[] = [...DEFAULT_MODULE_LOADOUT]
  public readonly cargo: CargoHold

  private activeShipId = DEFAULT_SHIP_ID
  private readonly owned = new Set<string>([DEFAULT_SHIP_ID])

  constructor() {
    this.cargo = new CargoHold(this.ship.stats.cargo)
  }

  public get shipId(): string {
    return this.activeShipId
  }

  public get ship(): Ship {
    return SHIP_CATALOG[this.activeShipId] ?? SHIP_CATALOG[DEFAULT_SHIP_ID]
  }

  public isOwned(shipId: string): boolean {
    return this.owned.has(shipId)
  }

  public canAfford(price: number): boolean {
    return this.credits >= price
  }

  public earn(credits: number): number {
    if (credits <= 0) return 0
    this.credits += credits
    return credits
  }

  /** Sells up to `amount` units of one mineral. Returns credits earned. */
  public sell(mineralId: string, amount: number): number {
    const mineral = MINERALS[mineralId]
    if (!mineral) return 0
    const sold = this.cargo.remove(mineralId, amount)
    const earned = sold * mineral.value
    this.credits += earned
    return earned
  }

  /** Empties the cargo bay into credits. Returns credits earned. */
  public sellAll(): number {
    let earned = 0
    for (const stack of this.cargo.entries()) {
      earned += this.cargo.remove(stack.mineral.id, stack.amount) * stack.mineral.value
    }
    this.credits += earned
    return earned
  }

  /** Buys a hull (if needed) and makes it active. Cargo must fit the new bay. */
  public buyShip(shipId: string): ShipPurchaseResult {
    const ship = SHIP_CATALOG[shipId]
    if (!ship) return 'unknown'

    if (this.owned.has(shipId)) {
      return this.selectShip(shipId) ? 'selected' : 'cargo'
    }
    if (this.cargo.used > ship.stats.cargo) return 'cargo'
    if (this.credits < ship.price) return 'poor'

    this.credits -= ship.price
    this.owned.add(shipId)
    this.activeShipId = shipId
    this.cargo.setCapacity(ship.stats.cargo)
    return 'bought'
  }

  /** Switches to an owned hull. Fails when the current cargo would not fit. */
  public selectShip(shipId: string): boolean {
    const ship = SHIP_CATALOG[shipId]
    if (!ship || !this.owned.has(shipId)) return false
    if (this.cargo.used > ship.stats.cargo) return false
    this.activeShipId = shipId
    this.cargo.setCapacity(ship.stats.cargo)
    return true
  }
}

export const profile = new PlayerProfile()
