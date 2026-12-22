import { MINERALS } from '../data/minerals'
import type { Mineral } from '../data/types'
import { clamp } from '../utils/math'

export interface CargoStack {
  mineral: Mineral
  amount: number
  /** Cargo space occupied by this stack. */
  size: number
  /** Total sale value of this stack. */
  value: number
}

/** Cargo bay contents with space measured in mineral `size` units. */
export class CargoHold {
  private _capacity: number
  private readonly items = new Map<string, number>()

  constructor(capacity: number) {
    this._capacity = Math.max(0, capacity)
  }

  public get capacity(): number {
    return this._capacity
  }

  /** Changes bay size, e.g. when the player switches to another hull. */
  public setCapacity(capacity: number) {
    this._capacity = Math.max(0, capacity)
  }

  public get used(): number {
    let total = 0
    for (const [mineralId, amount] of this.items) {
      total += amount * (MINERALS[mineralId]?.size ?? 1)
    }
    return total
  }

  public get remaining(): number {
    return Math.max(0, this.capacity - this.used)
  }

  /** 0 = empty, 1 = full. Used by flight physics and the HUD. */
  public get loadRatio(): number {
    return this.capacity > 0 ? clamp(this.used / this.capacity, 0, 1) : 1
  }

  public get totalValue(): number {
    let total = 0
    for (const [mineralId, amount] of this.items) {
      total += amount * (MINERALS[mineralId]?.value ?? 0)
    }
    return total
  }

  public count(mineralId: string): number {
    return this.items.get(mineralId) ?? 0
  }

  public canAdd(mineralId: string, amount = 1): boolean {
    const mineral = MINERALS[mineralId]
    if (!mineral || amount <= 0 || !Number.isFinite(amount)) return false
    return this.used + mineral.size * amount <= this.capacity
  }

  /** Adds units if the whole amount fits, otherwise adds nothing. Returns accepted amount. */
  public add(mineralId: string, amount = 1): number {
    if (!this.canAdd(mineralId, amount)) return 0
    this.items.set(mineralId, this.count(mineralId) + amount)
    return amount
  }

  public remove(mineralId: string, amount = 1): number {
    const current = this.count(mineralId)
    const removed = Math.min(current, Math.max(0, amount))
    if (removed <= 0) return 0
    const left = current - removed
    if (left === 0) this.items.delete(mineralId)
    else this.items.set(mineralId, left)
    return removed
  }

  public clear() {
    this.items.clear()
  }

  public entries(): CargoStack[] {
    const stacks: CargoStack[] = []
    for (const [mineralId, amount] of this.items) {
      const mineral = MINERALS[mineralId]
      if (!mineral || amount <= 0) continue
      stacks.push({
        mineral,
        amount,
        size: mineral.size * amount,
        value: mineral.value * amount,
      })
    }
    return stacks.sort((a, b) => b.value - a.value)
  }
}
