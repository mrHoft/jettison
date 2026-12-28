import { FUEL_COST, HULL_REPAIR_COST, STARTING_CREDITS } from '~/data/credits'
import { MINERALS } from '~/data/minerals'
import { MODULES } from '~/data/modules'
import { DEFAULT_SHIP_ID, SHIP_CATALOG } from '~/data/ships'
import type { Module, Ship, ShipStats, Unit } from '~/data/types'
import { UNITS } from '~/data/units'
import { UPGRADES, UPGRADE_ORDER, UPGRADE_STEPS, upgradeCost, type UpgradeStat } from '~/data/upgrades'
import { clamp } from '~/utils/math'
import { CargoHold } from '~/game/cargo'
import { PROPS } from '~/game/props'

export type ShipPurchaseResult = 'bought' | 'selected' | 'poor' | 'cargo' | 'unknown'
export type EquipmentKind = 'unit' | 'module'
export type EquipmentResult = 'bought' | 'poor' | 'unknown'
export type UpgradeResult = 'bought' | 'max' | 'poor'

type Slots = (string | null)[]
type UpgradeLevels = Record<UpgradeStat, number>

const { weightEfficiencyLoss, minWeightEfficiency } = PROPS.profile
const { defaultUnitLoadout, defaultModuleLoadout } = PROPS.player

function createUpgradeLevels(): UpgradeLevels {
  const levels = {} as UpgradeLevels
  for (const stat of UPGRADE_ORDER) levels[stat] = 0
  return levels
}

/**
 * Player-wide progression shared by the hangar and space screens: credits,
 * owned hulls, the active ship, its loadout and upgrades, and the cargo bay.
 */
class PlayerProfile {
  public credits = STARTING_CREDITS
  public readonly cargo: CargoHold
  public hull = 0
  public fuel = 0

  private activeShipId = DEFAULT_SHIP_ID
  private readonly owned = new Set<string>([DEFAULT_SHIP_ID])
  private readonly upgrades = new Map<string, UpgradeLevels>()
  private readonly storedUnits = new Map<string, number>()
  private readonly storedModules = new Map<string, number>()
  private readonly units: Slots = []
  private readonly modules: Slots = []
  /** Unit integrity (0..unit weight) per fitted slot, aligned with `units`. */
  private readonly integrities: number[] = []
  private _revision = 0

  constructor() {
    this.syncLoadoutSize()
    this.installDefaults()
    this.cargo = new CargoHold(this.stats.cargo)
    this.hull = this.stats.hull
    this.fuel = this.stats.fuel
  }

  /** Incremented whenever the active hull, loadout or upgrades change. */
  public get revision(): number {
    return this._revision
  }

  public get shipId(): string {
    return this.activeShipId
  }

  public get ship(): Ship {
    return SHIP_CATALOG[this.activeShipId] ?? SHIP_CATALOG[DEFAULT_SHIP_ID]
  }

  /** Fitted unit ids indexed by ship-scheme slot. */
  public get unitIds(): Readonly<Slots> {
    return this.units
  }

  /** Fitted module ids indexed by ship-scheme slot. */
  public get moduleIds(): Readonly<Slots> {
    return this.modules
  }

  /** Fitted unit integrity (0..unit weight) indexed by ship-scheme slot. */
  public get unitIntegrity(): ReadonlyArray<number> {
    return this.integrities
  }

  /** Active ship statistics after upgrades and loadout weight penalty. */
  public get stats(): ShipStats {
    return this.getStatsFor(this.activeShipId)
  }

  /** Effective statistics for another hull (used for cargo fit checks). */
  public getStatsFor(shipId: string): ShipStats {
    const ship = SHIP_CATALOG[shipId] ?? SHIP_CATALOG[DEFAULT_SHIP_ID]
    const levels = this.levelsFor(ship.id)
    const stats: ShipStats = { ...ship.stats }
    for (const stat of UPGRADE_ORDER) {
      stats[stat] += UPGRADES[stat].step * levels[stat]
    }
    if (ship.id === this.activeShipId) {
      const efficiency = clamp(1 - this.weight * weightEfficiencyLoss, minWeightEfficiency, 1)
      stats.thrust = (stats.thrust * efficiency) | 0
      stats.turn = ((stats.turn * efficiency * 100) | 0) / 100
    }
    stats.turn = ((stats.turn * 100) | 0) / 100
    return stats
  }

  /** Total energy restored per second by the active ship's generator(s). */
  public get energyGeneration(): number {
    let generation = PROPS.flight.tuning.generatorRate
    for (const id of this.modules) {
      const module = id ? MODULES[id] : null
      if (module?.type === 'generator') generation += module.value ?? 0
    }
    return generation
  }

  /** Total energy drain per second if every fitted system is running. */
  public get energyConsumption(): number {
    let consumption = 0
    for (const id of this.units) {
      const unit = id ? UNITS[id] : null
      if (unit) consumption += unit.energy
    }
    for (const id of this.modules) {
      const module = id ? MODULES[id] : null
      if (module) consumption += module.energy
    }
    return consumption
  }

  /** Total hull restored per second by fitted repair bot modules. */
  public get autoRepair(): number {
    let repair = 0
    for (const id of this.modules) {
      const module = id ? MODULES[id] : null
      if (module?.type === 'repair_bot') repair += module.value ?? 0
    }
    return repair
  }

  /** Total weight of all fitted units and modules. */
  public get weight(): number {
    let weight = 0
    for (const id of this.units) {
      const unit = id ? UNITS[id] : null
      if (unit) weight += unit.weight
    }
    for (const id of this.modules) {
      const module = id ? MODULES[id] : null
      if (module) weight += module.weight
    }
    return weight
  }

  public isOwned(shipId: string): boolean {
    return this.owned.has(shipId)
  }

  public canAfford(price: number): boolean {
    return this.credits >= price
  }

  public get maxHull(): number {
    return this.stats.hull
  }

  public get maxFuel(): number {
    return this.stats.fuel
  }

  /** Credits needed to restore the active hull and all fitted units to full. */
  public get repairCost(): number {
    const hullMissing = this.maxHull - this.hull
    let missing = hullMissing > 0 ? hullMissing : 0
    for (let slot = 0; slot < this.units.length; slot += 1) {
      if (!this.units[slot]) continue
      const max = this.maxIntegrityAt(slot)
      const integrity = this.integrities[slot] ?? max
      if (integrity < max) missing += max - integrity
    }
    return missing > 0 ? ((missing * HULL_REPAIR_COST) + 0.999) | 0 : 0
  }

  /** Credits needed to fill the active fuel tank. */
  public get refuelCost(): number {
    const missing = this.maxFuel - this.fuel
    return missing > 0 ? ((missing * FUEL_COST) + 0.999) | 0 : 0
  }

  /** Keeps current hull/fuel in sync with the ship flying in space. */
  public syncVitals(hull: number, fuel: number) {
    this.hull = hull < 0 ? 0 : hull > this.maxHull ? this.maxHull : hull
    this.fuel = fuel < 0 ? 0 : fuel > this.maxFuel ? this.maxFuel : fuel
  }

  /** Keeps one fitted unit's runtime integrity in sync with the space ship. */
  public setUnitIntegrity(slot: number, value: number) {
    if (slot < 0 || slot >= this.units.length || !this.units[slot]) return
    if (slot >= this.integrities.length) return
    const next = clamp(value, 0, this.maxIntegrityAt(slot))
    if (this.integrities[slot] === next) return
    this.integrities[slot] = next
  }

  /** Repairs the active hull and all fitted units to full. Returns credits spent, or 0 if unavailable. */
  public repair(): number {
    const cost = this.repairCost
    if (cost <= 0 || this.credits < cost) return 0
    this.credits -= cost
    this.hull = this.maxHull
    for (let slot = 0; slot < this.units.length; slot += 1) {
      this.integrities[slot] = this.maxIntegrityAt(slot)
    }
    return cost
  }

  /** Refills the active fuel tank. Returns credits spent, or 0 if unavailable. */
  public refuel(): number {
    const cost = this.refuelCost
    if (cost <= 0 || this.credits < cost) return 0
    this.credits -= cost
    this.fuel = this.maxFuel
    return cost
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
    if (this.cargo.used > this.getStatsFor(shipId).cargo) return 'cargo'
    if (this.credits < ship.price) return 'poor'

    this.credits -= ship.price
    this.owned.add(shipId)
    this.activateShip(shipId)
    return 'bought'
  }

  /** Switches to an owned hull. Fails when the current cargo would not fit. */
  public selectShip(shipId: string): boolean {
    const ship = SHIP_CATALOG[shipId]
    if (!ship || !this.owned.has(shipId)) return false
    if (this.cargo.used > this.getStatsFor(shipId).cargo) return false
    this.activateShip(shipId)
    return true
  }

  private activateShip(shipId: string) {
    if (this.activeShipId === shipId) return
    const ship = SHIP_CATALOG[shipId]
    if (!ship) return
    this.activeShipId = shipId
    this.syncLoadoutSize()
    const stats = this.stats
    this.cargo.setCapacity(stats.cargo)
    this.hull = stats.hull
    this.fuel = stats.fuel
    this.touch()
  }

  // --- Equipment ---------------------------------------------------------

  public storedCount(kind: EquipmentKind, id: string): number {
    return this.storedMap(kind).get(id) ?? 0
  }

  public storedTotal(kind: EquipmentKind): number {
    let total = 0
    for (const count of this.storedMap(kind).values()) total += count
    return total
  }

  public storedIds(kind: EquipmentKind): string[] {
    const catalog = kind === 'unit' ? UNITS : MODULES
    const map = this.storedMap(kind)
    return Object.keys(catalog).filter(id => (map.get(id) ?? 0) > 0)
  }

  /** Resale value of one stored item (half its shop price, rounded up). */
  public sellPrice(kind: EquipmentKind, id: string): number {
    const price = kind === 'unit' ? UNITS[id]?.price : MODULES[id]?.price
    return price ? (price + 1) >> 1 : 0
  }

  public equipmentAt(kind: EquipmentKind, slot: number): Unit | Module | null {
    const id = (kind === 'unit' ? this.units : this.modules)[slot]
    if (!id) return null
    return kind === 'unit' ? UNITS[id] ?? null : MODULES[id] ?? null
  }

  public buyEquipment(kind: EquipmentKind, id: string): EquipmentResult {
    const item = kind === 'unit' ? UNITS[id] : MODULES[id]
    if (!item) return 'unknown'
    if (this.credits < item.price) return 'poor'
    this.credits -= item.price
    this.storedMap(kind).set(id, this.storedCount(kind, id) + 1)
    return 'bought'
  }

  /** Sells one stored item back to the shop. Returns credits earned. */
  public sellStored(kind: EquipmentKind, id: string): number {
    const count = this.storedCount(kind, id)
    if (count <= 0) return 0
    const refund = this.sellPrice(kind, id)
    this.removeStored(kind, id, 1)
    this.credits += refund
    return refund
  }

  /** Moves a stored item into `slot`, or the first free slot when omitted. */
  public equip(kind: EquipmentKind, id: string, slot = -1): boolean {
    if (this.storedCount(kind, id) <= 0) return false
    this.syncLoadoutSize()
    const slots = this.slotsFor(kind)
    let target = slot
    if (target < 0) {
      target = slots.indexOf(null)
      if (target < 0) return false
    }
    if (target >= slots.length || slots[target] !== null) return false
    slots[target] = id
    if (kind === 'unit') this.integrities[target] = UNITS[id]?.weight ?? 0
    this.removeStored(kind, id, 1)
    this.touch()
    return true
  }

  /** Removes an installed item from its slot and returns it to storage. */
  public unequip(kind: EquipmentKind, slot: number): string | null {
    const slots = this.slotsFor(kind)
    const id = slots[slot]
    if (!id) return null
    slots[slot] = null
    if (kind === 'unit') this.integrities[slot] = 0
    this.addStored(kind, id, 1)
    this.touch()
    return id
  }

  /** Clears a fitted unit after it is destroyed in space. */
  public loseUnitAt(slot: number): string | null {
    if (slot < 0 || slot >= this.units.length) return null
    const id = this.units[slot]
    if (!id) return null
    this.units[slot] = null
    this.integrities[slot] = 0
    this.touch()
    return id
  }

  /** Clears a fitted unit by id after it is destroyed in space. */
  public loseUnit(unitId: string): boolean {
    const slot = this.units.indexOf(unitId)
    return slot >= 0 && this.loseUnitAt(slot) !== null
  }

  // --- Upgrades ----------------------------------------------------------

  public getUpgradeLevel(stat: UpgradeStat): number {
    return this.levelsFor(this.activeShipId)[stat]
  }

  public getUpgradeCost(stat: UpgradeStat): number {
    return upgradeCost(stat, this.getUpgradeLevel(stat))
  }

  public canUpgrade(stat: UpgradeStat): boolean {
    const level = this.getUpgradeLevel(stat)
    return level < UPGRADE_STEPS && this.credits >= upgradeCost(stat, level)
  }

  public upgrade(stat: UpgradeStat): UpgradeResult {
    const level = this.getUpgradeLevel(stat)
    if (level >= UPGRADE_STEPS) return 'max'
    const cost = upgradeCost(stat, level)
    if (this.credits < cost) return 'poor'
    this.credits -= cost
    this.levelsFor(this.activeShipId)[stat] = level + 1
    if (stat === 'cargo') this.cargo.setCapacity(this.stats.cargo)
    if (stat === 'unitSlots' || stat === 'moduleSlots') this.syncLoadoutSize()
    this.touch()
    return 'bought'
  }

  // --- Internals ---------------------------------------------------------

  private levelsFor(shipId: string): UpgradeLevels {
    let levels = this.upgrades.get(shipId)
    if (!levels) {
      levels = createUpgradeLevels()
      this.upgrades.set(shipId, levels)
    }
    return levels
  }

  private slotCountsFor(shipId: string): { units: number, modules: number } {
    const ship = SHIP_CATALOG[shipId] ?? SHIP_CATALOG[DEFAULT_SHIP_ID]
    const levels = this.levelsFor(ship.id)
    return {
      units: ship.stats.unitSlots + levels.unitSlots,
      modules: ship.stats.moduleSlots + levels.moduleSlots,
    }
  }

  private syncLoadoutSize() {
    const counts = this.slotCountsFor(this.activeShipId)
    this.resizeSlots(this.units, counts.units, 'unit')
    this.resizeSlots(this.modules, counts.modules, 'module')
    this.resizeIntegrity(counts.units)
  }

  private resizeIntegrity(size: number) {
    while (this.integrities.length < size) this.integrities.push(0)
    while (this.integrities.length > size) this.integrities.pop()
  }

  private maxIntegrityAt(slot: number): number {
    const id = this.units[slot]
    if (!id) return 0
    return UNITS[id]?.weight ?? 0
  }

  private resizeSlots(slots: Slots, size: number, kind: EquipmentKind) {
    while (slots.length < size) slots.push(null)
    while (slots.length > size) {
      const id = slots.pop()
      if (id) this.addStored(kind, id, 1)
    }
  }

  private installDefaults() {
    defaultUnitLoadout.forEach((id, slot) => {
      if (slot < this.units.length && UNITS[id]) {
        this.units[slot] = id
        this.integrities[slot] = UNITS[id].weight
      } else {
        this.addStored('unit', id, 1)
      }
    })
    defaultModuleLoadout.forEach((id, slot) => {
      if (slot < this.modules.length && MODULES[id]) this.modules[slot] = id
      else this.addStored('module', id, 1)
    })
  }

  private slotsFor(kind: EquipmentKind): Slots {
    return kind === 'unit' ? this.units : this.modules
  }

  private storedMap(kind: EquipmentKind): Map<string, number> {
    return kind === 'unit' ? this.storedUnits : this.storedModules
  }

  private addStored(kind: EquipmentKind, id: string, amount: number) {
    this.storedMap(kind).set(id, this.storedCount(kind, id) + amount)
  }

  private removeStored(kind: EquipmentKind, id: string, amount: number) {
    const left = this.storedCount(kind, id) - amount
    if (left <= 0) this.storedMap(kind).delete(id)
    else this.storedMap(kind).set(id, left)
  }

  private touch() {
    this._revision += 1
  }
}

export const profile = new PlayerProfile()
