import { Container, Graphics, Sprite, Texture, type Application } from 'pixi.js'

import { getSlotAnchors, type AnchorPoint } from '~/data/ship.scheme'
import { MODULES } from '~/data/modules'
import type { Module, ModuleType, Unit, UnitType } from '~/data/types'
import { UNITS } from '~/data/units'
import { profile, type EquipmentKind } from '~/game/profile'
import { Button } from '~/ui/button'
import { COLOR } from '~/ui/const'
import { formatCredits } from '~/ui/format'
import { createLabel } from '~/ui/label'
import { Scroll, SCROLL_DMS } from '~/ui/scroll'

const PAD = 20
const SLOT_SIZE = 36
const STORED_ROW_HEIGHT = 48
const STORED_ROW_GAP = 6
const STORED_BUTTON_WIDTH = 54
const STORED_BUTTON_HEIGHT = 24
const SKETCH_SIZE = 200

export interface EquipmentCallbacks {
  onSlot: (kind: EquipmentKind, slot: number) => void
  onEquip: (kind: EquipmentKind, id: string) => void
  onSell: (kind: EquipmentKind, id: string) => void
}

const UNIT_CODES: Record<UnitType, string> = {
  extractor: 'EXT',
  tractor: 'TRC',
  thruster: 'THR',
  shield: 'SHD',
  generator: 'GEN',
}

const MODULE_CODES: Record<ModuleType, string> = {
  'auto-repair': 'RPR',
  'signal-amplifier': 'AMP',
  'mineral-scanner': 'SCN',
  'lidar': 'LID',
}

function itemCode(kind: EquipmentKind, item: Unit | Module): string {
  return kind === 'unit'
    ? UNIT_CODES[(item as Unit).type]
    : MODULE_CODES[(item as Module).type]
}

function itemAccent(kind: EquipmentKind, item: Unit | Module): number {
  if (kind === 'module') return COLOR.orange80
  const type = (item as Unit).type
  return type === 'extractor' || type === 'thruster' ? COLOR.orange60 : COLOR.cerulean
}

function itemSummary(kind: EquipmentKind, item: Unit | Module): string {
  if (kind === 'module') {
    const module = item as Module
    const value = module.value !== undefined ? ` · V ${module.value}` : ''
    return `${module.energy}/s · WT ${module.weight} · ${module.type}${value}`
  }
  const unit = item as Unit
  const parts = [`${unit.energy}/s`, `WT ${unit.weight}`]
  if (unit.range !== undefined) parts.push(`${unit.range}px`)
  if (unit.power !== undefined) parts.push(`P ${unit.power}`)
  return parts.join(' · ')
}

interface SlotMarker {
  node: Container
  anchor: AnchorPoint
}

/** Hangar left panel: ship sketch with slots plus the stored equipment list. */
export class EquipmentPanel extends Container {
  private readonly bg = new Graphics()
  private readonly titleText = createLabel('', { size: 22, weight: 'bold', letterSpacing: 3 })
  private readonly subtitleText = createLabel('', { size: 12, color: COLOR.c90, alpha: 0.9 })
  private readonly statsText = createLabel('', { size: 10, color: COLOR.orange80, weight: 'bold', letterSpacing: 1 })
  private readonly sketch = new Sprite()
  private readonly slotsLayer = new Container()
  private readonly hoverText = createLabel('', { size: 10, color: COLOR.c70, alpha: 0.85, letterSpacing: 1 })
  private readonly storedTitle = createLabel('', { size: 11, color: COLOR.c90, weight: 'bold', letterSpacing: 2 })
  private readonly storedEmpty = createLabel('', { size: 11, color: COLOR.c70, alpha: 0.75 })
  private readonly storedLayer = new Container()
  private readonly scroll: Scroll
  private readonly callbacks: EquipmentCallbacks
  private readonly slotMarkers: SlotMarker[] = []
  private readonly storedRows: StoredRow[] = []
  private kind: EquipmentKind = 'unit'
  private panelWidth = 0
  private panelHeight = 0

  constructor(app: Application, callbacks: EquipmentCallbacks) {
    super()
    this.callbacks = callbacks
    this.scroll = new Scroll({ app, inner: this.storedLayer })
    this.sketch.anchor.set(0.5)
    this.sketch.tint = COLOR.c50
    this.sketch.alpha = 0.5
    this.storedTitle.text = 'STORED'
    this.storedEmpty.text = 'No stored items. Buy equipment from the shop.'
    this.addChild(
      this.bg,
      this.titleText,
      this.subtitleText,
      this.statsText,
      this.sketch,
      this.slotsLayer,
      this.hoverText,
      this.storedTitle,
      this.scroll,
      this.storedEmpty,
    )
    this.showHint()
  }

  public setKind(kind: EquipmentKind) {
    if (this.kind === kind) {
      this.refresh()
      return
    }
    this.kind = kind
    this.scroll.scrollToTop()
    this.refresh()
  }

  public refresh() {
    const ship = profile.ship
    const stats = profile.stats
    const slotCount = this.kind === 'unit' ? stats.unitSlots : stats.moduleSlots
    const used = this.slotCount()
    this.titleText.text = this.kind === 'unit' ? 'Units' : 'Modules'
    this.subtitleText.text = `${ship.name} · ${used}/${slotCount} slots`
    this.statsText.text = `GEN +${profile.energyGeneration}/s · USE ${profile.energyConsumption}/s · WEIGHT ${profile.weight}`
    this.sketch.texture = Texture.from(`${ship.id}_sketch`)

    this.rebuildSlots(slotCount)
    this.rebuildStored()
    this.showHint()
    if (this.panelWidth > 0) this.layout(this.panelWidth, this.panelHeight)
  }

  private slotCount(): number {
    const ids = this.kind === 'unit' ? profile.unitIds : profile.moduleIds
    let used = 0
    for (const id of ids) if (id) used += 1
    return used
  }

  private rebuildSlots(slotCount: number) {
    this.slotMarkers.length = 0
    this.slotsLayer.removeChildren().forEach(child => child.destroy({ children: true }))
    const anchors = getSlotAnchors(profile.shipId, this.kind === 'unit' ? 'units' : 'modules', slotCount)
    for (let slot = 0; slot < slotCount; slot += 1) {
      const item = profile.equipmentAt(this.kind, slot)
      const node = this.createSlotMarker(slot, item)
      const marker: SlotMarker = { node, anchor: anchors[slot] ?? { x: 0.5, y: 0.5 } }
      this.slotMarkers.push(marker)
      this.slotsLayer.addChild(node)
    }
  }

  private createSlotMarker(slot: number, item: Unit | Module | null): Container {
    const container = new Container()
    const bg = new Graphics()
    const color = item ? itemAccent(this.kind, item) : COLOR.c40
    bg.roundRect(-SLOT_SIZE >> 1, -SLOT_SIZE >> 1, SLOT_SIZE, SLOT_SIZE, 8)
    if (item) {
      bg.fill({ color, alpha: 0.26 }).stroke({ width: 2, color, alpha: 0.95 })
    } else {
      bg.fill({ color: COLOR.c10, alpha: 0.68 }).stroke({ width: 1, color, alpha: 0.85 })
    }
    const label = createLabel(item ? itemCode(this.kind, item) : '+', {
      size: item ? 10 : 14,
      color: item ? COLOR.ice : COLOR.c50,
      weight: 'bold',
      anchor: 0.5,
    })
    container.addChild(bg, label)
    container.eventMode = 'static'
    container.cursor = 'pointer'
    container.on('pointerover', () => {
      this.hoverText.style.fill = item ? color : COLOR.c70
      this.hoverText.text = item ? `${item.name} · click to unequip` : `Empty slot ${slot + 1} · click to equip`
    })
    container.on('pointerout', () => this.showHint())
    container.on('pointertap', () => this.callbacks.onSlot(this.kind, slot))
    return container
  }

  private showHint() {
    this.hoverText.style.fill = COLOR.c70
    this.hoverText.text = 'Click a slot to unequip · click an empty slot to equip'
  }

  private rebuildStored() {
    this.storedRows.length = 0
    this.storedLayer.removeChildren().forEach(child => child.destroy({ children: true }))
    const ids = profile.storedIds(this.kind)
    const slots = this.kind === 'unit' ? profile.unitIds : profile.moduleIds
    const hasFreeSlot = slots.includes(null)
    this.storedTitle.text = `STORED ${this.kind === 'unit' ? 'UNITS' : 'MODULES'} · ${profile.storedTotal(this.kind)}`
    this.storedEmpty.visible = ids.length === 0
    for (const id of ids) {
      const item = this.kind === 'unit' ? UNITS[id] : MODULES[id]
      if (!item) continue
      const row = new StoredRow({
        kind: this.kind,
        id,
        item,
        count: profile.storedCount(this.kind, id),
        sellPrice: profile.sellPrice(this.kind, id),
        canEquip: hasFreeSlot,
        callbacks: this.callbacks,
      })
      this.storedRows.push(row)
      this.storedLayer.addChild(row)
    }
    this.scroll.scrollToTop()
  }

  public layout(width: number, height: number) {
    this.panelWidth = width
    this.panelHeight = height
    this.bg
      .clear()
      .roundRect(0, 0, width, height, 14)
      .fill({ color: COLOR.c10, alpha: 0.82 })
      .stroke({ width: 1, color: COLOR.c30, alpha: 0.9 })

    this.titleText.position.set(PAD, 18)
    this.subtitleText.position.set(PAD, 48)
    this.statsText.position.set(PAD, 66)

    const sketchTop = 88
    let sketchSize = width - PAD * 2
    if (sketchSize > 205) sketchSize = 205
    const byHeight = height - 300
    if (sketchSize > byHeight) sketchSize = byHeight
    if (sketchSize < 90) sketchSize = 90

    const sketchLeft = (width - sketchSize) * 0.5
    const centerX = sketchLeft + sketchSize * 0.5
    const centerY = sketchTop + sketchSize * 0.5
    const textureWidth = this.sketch.texture.width || SKETCH_SIZE
    const textureHeight = this.sketch.texture.height || SKETCH_SIZE
    const sketchScale = sketchSize / Math.max(textureWidth, textureHeight)
    this.sketch.scale.set(sketchScale)
    this.sketch.position.set(centerX, centerY)

    const slotScale = sketchSize / SKETCH_SIZE
    for (const marker of this.slotMarkers) {
      marker.node.scale.set(slotScale)
      marker.node.position.set(
        sketchLeft + marker.anchor.x * sketchSize,
        sketchTop + marker.anchor.y * sketchSize,
      )
    }

    this.hoverText.position.set(PAD, sketchTop + sketchSize + 12)
    this.storedTitle.position.set(PAD, sketchTop + sketchSize + 34)
    const scrollTop = sketchTop + sketchSize + 54
    const listWidth = width - PAD * 2
    const rowWidth = Math.max(1, listWidth - SCROLL_DMS.width - 8)
    const scrollHeight = Math.max(1, height - scrollTop - PAD)
    this.scroll.position.set(PAD, scrollTop)

    this.storedRows.forEach((row, index) => {
      row.position.set(0, index * (STORED_ROW_HEIGHT + STORED_ROW_GAP))
      row.layout(rowWidth, STORED_ROW_HEIGHT)
    })
    const storedHeight = this.storedRows.length > 0
      ? this.storedRows.length * STORED_ROW_HEIGHT + (this.storedRows.length - 1) * STORED_ROW_GAP
      : 0
    this.scroll.resize({
      outer: { width: listWidth, height: scrollHeight },
      inner: { width: rowWidth, height: storedHeight },
    })
    this.storedEmpty.position.set(PAD, scrollTop + 6)
  }
}

interface StoredRowOptions {
  kind: EquipmentKind
  id: string
  item: Unit | Module
  count: number
  sellPrice: number
  canEquip: boolean
  callbacks: EquipmentCallbacks
}

class StoredRow extends Container {
  private readonly bg = new Graphics()
  private readonly title: ReturnType<typeof createLabel>
  private readonly meta: ReturnType<typeof createLabel>
  private readonly equipButton: Button
  private readonly sellButton: Button

  constructor(options: StoredRowOptions) {
    super()
    const { kind, id, item, count, sellPrice, callbacks } = options
    this.title = createLabel(count > 1 ? `${item.name} ×${count}` : item.name, { size: 12, weight: 'bold' })
    this.meta = createLabel(`${itemSummary(kind, item)} · sell ${formatCredits(sellPrice)} cr`, {
      size: 9,
      color: COLOR.c70,
      alpha: 0.9,
    })
    this.equipButton = new Button({
      label: 'Equip',
      width: STORED_BUTTON_WIDTH,
      height: STORED_BUTTON_HEIGHT,
      fontSize: 8,
      onClick: () => callbacks.onEquip(kind, id),
    })
    this.equipButton.setEnabled(options.canEquip)
    this.sellButton = new Button({
      label: 'Sell',
      width: STORED_BUTTON_WIDTH,
      height: STORED_BUTTON_HEIGHT,
      fontSize: 8,
      onClick: () => callbacks.onSell(kind, id),
    })
    this.addChild(this.bg, this.title, this.meta, this.equipButton, this.sellButton)
  }

  public layout(width: number, height: number) {
    this.bg
      .clear()
      .roundRect(0, 0, width, height, 8)
      .fill({ color: COLOR.c10, alpha: 0.9 })
      .stroke({ width: 1, color: COLOR.c20, alpha: 0.9 })
    this.title.position.set(10, 7)
    this.meta.position.set(10, 25)
    const sellX = width - 10 - STORED_BUTTON_WIDTH * 0.5
    const equipX = sellX - STORED_BUTTON_WIDTH - 6
    this.sellButton.position.set(sellX, height * 0.5)
    this.equipButton.position.set(equipX, height * 0.5)
  }
}
