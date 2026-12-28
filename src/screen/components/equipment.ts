import { Container, Graphics, Sprite, Texture, type Application } from 'pixi.js'

import { getSlotAnchors, type AnchorPoint } from '~/data/ship.scheme'
import { MODULES, moduleIcon } from '~/data/modules'
import type { Module, Unit } from '~/data/types'
import { UNITS, unitIcon } from '~/data/units'
import { profile, type EquipmentKind } from '~/game/profile'
import { StockItem, type Characteristic } from '~/screen/components/stockItem'
import { COLOR } from '~/ui/const'
import { formatCredits } from '~/ui/format'
import { createLabel } from '~/ui/label'
import { Scroll, SCROLL_DMS } from '~/ui/scroll'

const PAD = 20
const SLOT_SIZE = 36
const SLOT_ICON_SIZE = 22
const STORED_ROW_HEIGHT = 72
const STORED_ROW_GAP = 6
const SKETCH_SIZE = 200

export interface EquipmentCallbacks {
  onSlot: (kind: EquipmentKind, slot: number) => void
  onEquip: (kind: EquipmentKind, id: string) => void
  onSell: (kind: EquipmentKind, id: string) => void
}

export function equipmentCharacteristics(kind: EquipmentKind, item: Unit | Module): Characteristic[] {
  const characteristics: Characteristic[] = [{ icon: 'icon.weight', value: item.weight }]
  const power = kind === 'unit' ? (item as Unit).power : (item as Module).value
  if (power !== undefined) characteristics.push({ icon: 'icon.power', value: power })
  if (item.energy) characteristics.push({ icon: 'icon.energy', value: `${item.energy}/s` })
  const range = kind === 'unit' ? (item as Unit).range : (item as Module).range
  if (range !== undefined) characteristics.push({ icon: 'icon.range', value: range })
  return characteristics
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
  private readonly storedRows: StockItem[] = []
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
    bg.roundRect(-SLOT_SIZE >> 1, -SLOT_SIZE >> 1, SLOT_SIZE, SLOT_SIZE, 8)
    if (item) {
      bg.fill({ color: COLOR.c10, alpha: 0.8 }).stroke({ width: 1, color: COLOR.c60, alpha: 0.85 })
      const iconAlias = this.slotIcon(item) ?? (this.kind === 'unit' ? 'icon.unit' : 'icon.module')
      const icon = Sprite.from(iconAlias)
      icon.anchor.set(0.5)
      icon.tint = COLOR.ice
      const size = Math.max(icon.texture.width, icon.texture.height)
      icon.scale.set(size > 0 ? SLOT_ICON_SIZE / size : 1)
      container.addChild(bg, icon)
    } else {
      bg.fill({ color: COLOR.c10, alpha: 0.68 }).stroke({ width: 1, color: COLOR.c40, alpha: 0.85 })
      const label = createLabel('+', {
        size: 14,
        color: COLOR.c50,
        weight: 'bold',
        anchor: 0.5,
      })
      container.addChild(bg, label)
    }
    container.eventMode = 'static'
    container.cursor = 'pointer'
    container.on('pointerover', () => {
      this.hoverText.style.fill = item ? COLOR.c90 : COLOR.c70
      this.hoverText.text = item ? `${item.name} · click to unequip` : `Empty slot ${slot + 1} · click to equip`
    })
    container.on('pointerout', () => this.showHint())
    container.on('pointertap', () => this.callbacks.onSlot(this.kind, slot))
    return container
  }

  private slotIcon(item: Unit | Module): string | null {
    return this.kind === 'unit' ? unitIcon(item.id) : moduleIcon(item.id)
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
      const count = profile.storedCount(this.kind, id)
      const row = new StockItem({
        id,
        thumb: item.id,
        title: count > 1 ? `${item.name} ×${count}` : item.name,
        subtitle: item.description,
        meta: formatCredits(profile.sellPrice(this.kind, id)),
        metaIcon: 'icon.credits',
        accent: COLOR.orange80,
        characteristics: equipmentCharacteristics(this.kind, item),
        action: 'Sell',
        onAction: () => this.callbacks.onSell(this.kind, id),
        secondaryAction: 'Equip',
        secondaryActionEnabled: hasFreeSlot,
        onSecondaryAction: () => this.callbacks.onEquip(this.kind, id),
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
    if (sketchSize > 180) sketchSize = 180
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

