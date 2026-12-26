import { Container, type Application } from 'pixi.js'

import { MODULES } from '~/data/modules'
import { SHIP_CATALOG, SHIP_STOCK } from '~/data/ships'
import type { Module, Unit } from '~/data/types'
import { UNITS } from '~/data/units'
import { UPGRADES, UPGRADE_STEPS, type UpgradeStat } from '~/data/upgrades'
import { profile, type EquipmentKind } from '~/game/profile'
import { world } from '~/game/world'
import { gameState } from '~/state/state'
import { ScreenBase } from '~/screen/base'
import { EquipmentPanel } from '~/screen/equipment'
import { TradePanel, type TradeRow } from '~/screen/trade'
import { UpgradesPanel } from '~/screen/upgrades'
import { Backdrop } from '~/ui/backdrop'
import { COLOR } from '~/ui/const'
import { Credits } from '~/ui/credits'
import { formatCredits } from '~/ui/format'
import { ScreenHeader } from '~/ui/header'
import { IconButton } from '~/ui/iconButton'
import { createLabel } from '~/ui/label'
import { ShipStats } from '~/ui/shipStats'
import { UnitStats } from '~/ui/unitStats'

const MARGIN = 44
const MENU_SIZE = 86
const MENU_GAP = 10

type PanelId = 'cargo' | 'ships' | 'units' | 'modules' | 'upgrades'

export class HangarScreen extends ScreenBase {
  protected readonly name = 'hangar'
  private readonly backdrop = new Backdrop('hangar_ship01', 0.32)
  private readonly header = new ScreenHeader({
    title: 'Hangar',
    subtitle: 'Docked · Orbital Station',
    titleSize: 22,
    subtitleSize: 18,
    subtitleAlpha: 0.7,
    subtitleLetterSpacing: 2,
    subtitleGap: 30,
  })
  private readonly shipStats = new ShipStats()
  private readonly unitStats = new UnitStats()
  private readonly credits = new Credits()

  private readonly cargoButton = new IconButton({ alias: 'icon.cargo', label: 'Cargo', size: MENU_SIZE, onClick: () => this.select('cargo') })
  private readonly shipButton = new IconButton({ alias: 'icon.ship', label: 'Ships', size: MENU_SIZE, onClick: () => this.select('ships') })
  private readonly unitButton = new IconButton({ alias: 'icon.unit', label: 'Units', size: MENU_SIZE, onClick: () => this.select('units') })
  private readonly moduleButton = new IconButton({ alias: 'icon.module', label: 'Modules', size: MENU_SIZE, onClick: () => this.select('modules') })
  private readonly upgradeButton = new IconButton({ alias: 'icon.upgrade', label: 'Upgrades', size: MENU_SIZE, onClick: () => this.select('upgrades') })
  private readonly repairButton = new IconButton({ alias: 'icon.repair', label: 'Repair', size: MENU_SIZE, onClick: () => this.repair() })
  private readonly fuelButton = new IconButton({ alias: 'icon.fuel', label: 'Fuel', size: MENU_SIZE, onClick: () => this.refuel() })
  private readonly menuButtons = [
    this.cargoButton,
    this.shipButton,
    this.unitButton,
    this.moduleButton,
    this.upgradeButton,
    this.repairButton,
    this.fuelButton,
  ]
  private readonly menu = new Container()
  private readonly trade: TradePanel
  private readonly equipment: EquipmentPanel
  private readonly upgradesPanel: UpgradesPanel
  private readonly launchButton = new IconButton({
    alias: 'icon.launch',
    label: 'Launch',
    size: MENU_SIZE,
    onClick: () => gameState.set('space'),
  })
  private readonly menuButton = new IconButton({
    alias: 'icon.menu',
    label: 'Menu',
    size: MENU_SIZE,
    onClick: () => gameState.set('menu'),
  })
  private selected: PanelId | null = null
  private viewWidth = 0
  private viewHeight = 0

  constructor(app: Application) {
    super()
    this.trade = new TradePanel(app)
    this.equipment = new EquipmentPanel(app, {
      onSlot: (kind, slot) => this.handleSlot(kind, slot),
      onEquip: (kind, id) => this.handleEquip(kind, id),
      onSell: (kind, id) => this.handleSell(kind, id),
    })
    this.upgradesPanel = new UpgradesPanel(app, stat => this.handleUpgrade(stat))
    this.equipment.visible = false
    this.upgradesPanel.visible = false
  }

  protected build(layer: Container) {
    this.menu.addChild(...this.menuButtons)
    layer.addChild(
      this.backdrop,
      this.header,
      this.credits,
      this.menu,
      this.trade,
      this.equipment,
      this.upgradesPanel,
      this.shipStats,
      this.unitStats,
      this.launchButton,
      this.menuButton,
    )
  }

  protected onMount() {
    this.refresh()
  }

  protected onLayout(width: number, height: number) {
    this.viewWidth = width
    this.viewHeight = height

    this.backdrop.layout(width, height)

    this.header.position.set(MARGIN, 28)
    this.credits.position.set(width - MARGIN, 30)

    const menuHeight = this.menuButtons.length * MENU_SIZE + (this.menuButtons.length - 1) * MENU_GAP
    const menuTop = Math.max(150, (height - menuHeight) / 2)
    const menuAvailable = height - menuTop - MARGIN - 12
    const menuScale = Math.min(1, Math.max(0, menuAvailable / menuHeight))
    this.menu.scale.set(menuScale)
    this.menu.position.set(
      MARGIN + (MENU_SIZE * menuScale) / 2,
      menuTop + (MENU_SIZE * menuScale) / 2,
    )
    this.menuButtons.forEach((button, index) => { button.position.set(0, index * (MENU_SIZE + MENU_GAP)) })

    this.layoutContent()

    const y = height - MARGIN - MENU_SIZE / 2
    this.menuButton.position.set(width - MARGIN - MENU_SIZE / 2, y)
    this.launchButton.position.set(width - MARGIN - MENU_SIZE - 12 - MENU_SIZE / 2, y)

    const statsMargin = MARGIN + MENU_SIZE * 2 + 12
    this.shipStats.layout(Math.max(180, width - statsMargin * 2))
    this.shipStats.position.set(width / 2, height - 54)
    this.layoutUnitStats()
  }

  private layoutUnitStats() {
    if (this.viewWidth <= 0 || this.viewHeight <= 0) return
    const unitHeight = this.viewHeight - (MARGIN + MENU_SIZE + 12) * 2
    this.unitStats.layout(Math.max(160, unitHeight))
    this.unitStats.position.set(
      this.viewWidth - MARGIN - (this.unitStats.dms.width >> 1),
      this.viewHeight >> 1,
    )
  }

  private layoutContent() {
    if (this.viewWidth <= 0 || this.viewHeight <= 0) return
    const areaX = MARGIN + MENU_SIZE + 28
    const unitGutter = this.unitStats.dms.width > 0 ? this.unitStats.dms.width + 16 : 0
    const areaWidth = this.viewWidth - areaX - MARGIN - unitGutter
    const panelY = 132
    const panelHeight = Math.max(260, this.viewHeight - panelY - 118)

    if (this.selected === 'units' || this.selected === 'modules') {
      const panelsGap = 12
      const leftWidth = Math.min(320, ((areaWidth * 0.42) | 0))
      const rightWidth = Math.min(480, areaWidth - leftWidth - panelsGap)
      const totalWidth = leftWidth + rightWidth + panelsGap
      const shiftX = (this.viewWidth - totalWidth) >> 1
      this.equipment.position.set(Math.max(areaX, shiftX), panelY)
      this.equipment.layout(leftWidth, panelHeight)
      this.trade.position.set(Math.max(areaX, leftWidth + shiftX + panelsGap), panelY)
      this.trade.layout(rightWidth, panelHeight)
    } else if (this.selected === 'upgrades') {
      const width = Math.min(480, areaWidth)
      const shiftX = (this.viewWidth - width) >> 1
      this.upgradesPanel.position.set(Math.max(areaX, shiftX), panelY)
      this.upgradesPanel.layout(width, panelHeight)
    } else {
      const width = Math.min(480, areaWidth)
      const shiftX = (this.viewWidth - width) >> 1
      this.trade.position.set(Math.max(areaX, shiftX), panelY)
      this.trade.layout(width, panelHeight)
    }
  }

  private select(id: PanelId) {
    this.selected = id
    this.refresh()
  }

  private refresh() {
    const ship = profile.ship
    this.updateShipStats()
    this.updateUnitStats()
    this.credits.setCredits(profile.credits)
    this.header.setSubtitle(`${world.dockTarget.kind === 'planet' ? 'Landed' : 'Docked'} · ${world.dockTarget.name}`)

    this.backdrop.setTexture(ship.id === 'ship01' ? 'hangar_ship01' : 'hangar_empty')
    if (this.viewWidth > 0) this.backdrop.layout(this.viewWidth, this.viewHeight)

    this.updateMenuState()
    this.updateServiceButtons()
    this.refreshPanel()
    this.layoutContent()
  }

  private updateShipStats() {
    const stats = profile.stats
    this.shipStats.setValues({
      fuel: profile.fuel,
      fuelMax: stats.fuel,
      hull: profile.hull,
      hullMax: stats.hull,
      thrust: stats.thrust,
      turn: stats.turn,
      autoRepair: profile.autoRepair,
      energyGeneration: profile.energyGeneration,
      energyConsumption: profile.energyConsumption,
    })
    const cargo = profile.cargo
    this.shipStats.setCargo(cargo.used, cargo.capacity, cargo.entries().map(stack => ({
      size: stack.size,
      color: stack.mineral.color,
    })))
  }

  private updateUnitStats() {
    this.unitStats.setUnits(profile.unitIds, profile.unitIntegrity)
    this.layoutUnitStats()
  }

  private refreshEquipment(kind: EquipmentKind, creditsChanged: boolean) {
    this.updateShipStats()
    if (kind === 'unit') this.updateUnitStats()
    this.equipment.refresh()
    this.updateEquipmentHeader(kind)
    if (creditsChanged) {
      this.credits.setCredits(profile.credits)
      this.updateServiceButtons()
      this.updateEquipmentGoods(kind)
    }
    this.layoutContent()
  }

  private updateMenuState() {
    this.cargoButton.setActive(this.selected === 'cargo')
    this.shipButton.setActive(this.selected === 'ships')
    this.unitButton.setActive(this.selected === 'units')
    this.moduleButton.setActive(this.selected === 'modules')
    this.upgradeButton.setActive(this.selected === 'upgrades')
  }

  private updateServiceButtons() {
    const repairCost = profile.repairCost
    const refuelCost = profile.refuelCost
    this.cargoButton.setLabel(this.menuButtonLabel('Cargo', `${profile.cargo.used}/${profile.cargo.capacity}`))
    this.repairButton.setLabel(this.menuButtonLabel('Repair', `${formatCredits(repairCost)} cr`))
    this.fuelButton.setLabel(this.menuButtonLabel('Fuel', `${formatCredits(refuelCost)} cr`))
    this.repairButton.setEnabled(repairCost > 0 && profile.canAfford(repairCost))
    this.fuelButton.setEnabled(refuelCost > 0 && profile.canAfford(refuelCost))
    this.launchButton.setEnabled(profile.fuel > 0)
  }

  private menuButtonLabel(title: string, value: string): Container {
    const container = new Container()
    const label = createLabel(title.toUpperCase(), { size: 10, color: COLOR.ice, letterSpacing: 1, weight: 'bold' })
    const valueLabel = createLabel(value, { size: 10, color: COLOR.orange80, weight: 'bold' })
    label.anchor.set(0, 0.5)
    valueLabel.anchor.set(0, 0.5)
    const gap = 6
    const total = label.width + gap + valueLabel.width
    const left = -(total * 0.5)
    label.position.set(left, 0)
    valueLabel.position.set(left + label.width + gap, 0)
    container.addChild(label, valueLabel)
    return container
  }

  private refreshPanel() {
    const showEquipment = this.selected === 'units' || this.selected === 'modules'
    const showUpgrades = this.selected === 'upgrades'
    this.equipment.visible = showEquipment
    this.upgradesPanel.visible = showUpgrades
    this.trade.visible = this.selected !== null && !showUpgrades

    if (this.selected === 'cargo') this.showCargo()
    else if (this.selected === 'ships') this.showShips()
    else if (this.selected === 'units') this.showEquipment('unit')
    else if (this.selected === 'modules') this.showEquipment('module')
    else if (this.selected === 'upgrades') this.showUpgrades()
  }

  private showCargo() {
    const cargo = profile.cargo
    const stacks = cargo.entries()
    this.trade.setHeader('Cargo', `${cargo.used} / ${cargo.capacity} used · ${formatCredits(cargo.totalValue)} cr`)
    this.trade.setFooter(stacks.length > 0 ? 'Sell all' : null, () => this.sellAll())
    this.trade.setMessage(
      stacks.length > 0 ? 'Sell a stack to convert it into credits.' : 'Cargo bay is empty. Launch and mine asteroids to fill it.',
    )
    this.trade.setGoods(stacks.map<TradeRow>(stack => ({
      id: stack.mineral.id,
      title: stack.mineral.name,
      subtitle: `×${stack.amount} · ${stack.size} cargo`,
      meta: `${formatCredits(stack.value)} cr`,
      action: 'Sell',
      actionEnabled: true,
      onAction: () => this.sellStack(stack.mineral.id),
      accent: stack.mineral.color,
    })))
  }

  private showShips() {
    const ownedCount = SHIP_STOCK.filter(ship => profile.isOwned(ship.id)).length
    this.trade.setHeader('Ships', `${formatCredits(profile.credits)} credits · ${ownedCount} hulls owned`)
    this.trade.setFooter(null)
    this.trade.setMessage('Buy a hull or switch to one you own. Cargo must fit the new bay.')
    this.trade.setGoods(SHIP_STOCK.map<TradeRow>(ship => {
      const active = profile.shipId === ship.id
      const owned = profile.isOwned(ship.id)
      const stats = profile.getStatsFor(ship.id)
      return {
        id: ship.id,
        thumb: ship.id,
        title: ship.name,
        subtitle: `${stats.hull} hull · ${stats.cargo} cargo · ${stats.unitSlots}U ${stats.moduleSlots}M`,
        meta: active ? 'Current ship' : owned ? 'Owned' : `${formatCredits(ship.price)} cr`,
        action: active ? 'Active' : owned ? 'Select' : 'Buy',
        actionEnabled: !active && (owned || profile.canAfford(ship.price)),
        onAction: () => this.handleShip(ship.id),
      }
    }))
  }

  private showEquipment(kind: EquipmentKind) {
    this.equipment.setKind(kind)
    this.updateEquipmentHeader(kind)
    this.trade.setFooter(null)
    this.trade.setMessage('Buy equipment, then install it from storage or click an empty slot on the sketch.')
    this.updateEquipmentGoods(kind)
  }

  private updateEquipmentHeader(kind: EquipmentKind) {
    this.trade.setHeader(
      kind === 'unit' ? 'Units' : 'Modules',
      `${formatCredits(profile.credits)} credits · ${profile.storedTotal(kind)} stored`,
    )
  }

  private updateEquipmentGoods(kind: EquipmentKind) {
    if (kind === 'unit') {
      this.trade.setGoods(Object.values(UNITS).map(unit => this.equipmentRow('unit', unit)))
    } else {
      this.trade.setGoods(Object.values(MODULES).map(module => this.equipmentRow('module', module)))
    }
  }

  private equipmentRow(kind: EquipmentKind, item: Unit | Module): TradeRow {
    return {
      id: item.id,
      thumb: kind === 'unit' ? 'icon.unit' : 'icon.module',
      title: item.name,
      subtitle: this.equipmentSubtitle(kind, item),
      meta: `${formatCredits(item.price)} cr`,
      action: 'Buy',
      actionEnabled: profile.canAfford(item.price),
      onAction: () => this.buyEquipment(kind, item.id),
    }
  }

  private equipmentSubtitle(kind: EquipmentKind, item: Unit | Module): string {
    if (kind === 'module') {
      const module = item as Module
      const value = module.value !== undefined ? ` · V ${module.value}` : ''
      return `${module.type} · ${module.energy}/s · WT ${module.weight}${value}`
    }
    const unit = item as Unit
    const parts = [unit.type, `${unit.energy}/s`, `WT ${unit.weight}`]
    if (unit.range !== undefined) parts.push(`${unit.range}px`)
    if (unit.power !== undefined) parts.push(`P ${unit.power}`)
    return parts.join(' · ')
  }

  private showUpgrades() {
    this.upgradesPanel.refresh()
    this.upgradesPanel.setMessage("Spend credits to permanently raise current hull base stats.")
  }

  private notify(text: string, color = COLOR.c70) {
    if (this.upgradesPanel.visible) this.upgradesPanel.setMessage(text, color)
    else this.trade.setMessage(text, color)
  }

  private repair() {
    const cost = profile.repair()
    this.refresh()
    if (cost > 0) {
      this.notify(`Hull and units repaired for ${formatCredits(cost)} cr.`, COLOR.cerulean)
    }
  }

  private refuel() {
    const cost = profile.refuel()
    this.refresh()
    if (cost > 0) {
      this.notify(`Fuel tank refilled for ${formatCredits(cost)} cr.`, COLOR.cerulean)
    }
  }

  private sellStack(mineralId: string) {
    const stack = profile.cargo.entries().find(entry => entry.mineral.id === mineralId)
    if (!stack) return
    const earned = profile.sell(mineralId, stack.amount)
    this.refresh()
    this.notify(`Sold ${stack.mineral.name} ×${stack.amount} for ${formatCredits(earned)} cr.`, COLOR.cerulean)
  }

  private sellAll() {
    const earned = profile.sellAll()
    this.refresh()
    this.notify(
      earned > 0 ? `Sold all cargo for ${formatCredits(earned)} cr.` : 'Cargo bay is empty.',
      earned > 0 ? COLOR.cerulean : COLOR.c70,
    )
  }

  private handleShip(shipId: string) {
    const result = profile.buyShip(shipId)
    const ship = SHIP_CATALOG[shipId]
    this.refresh()
    if (!ship) return
    if (result === 'poor') {
      this.notify('Not enough credits for this hull.', COLOR.red)
    } else if (result === 'cargo') {
      this.notify('Cargo is too heavy for this hull. Sell some cargo first.', COLOR.red)
    } else if (result === 'bought') {
      this.notify(`${ship.name} purchased and selected.`, COLOR.cerulean)
    } else if (result === 'selected') {
      this.notify(`${ship.name} selected.`, COLOR.cerulean)
    }
  }

  private buyEquipment(kind: EquipmentKind, id: string) {
    const item = kind === 'unit' ? UNITS[id] : MODULES[id]
    const result = profile.buyEquipment(kind, id)
    if (result === 'poor') {
      this.notify('Not enough credits for this item.', COLOR.red)
      return
    }
    if (result !== 'bought') return
    this.refreshEquipment(kind, true)
    this.notify(`${item?.name ?? id} purchased and stored.`, COLOR.cerulean)
  }

  private handleSlot(kind: EquipmentKind, slot: number) {
    const current = profile.equipmentAt(kind, slot)
    if (current) {
      const removed = profile.unequip(kind, slot)
      if (!removed) return
      this.refreshEquipment(kind, false)
      this.notify(`Uninstalled ${current.name} to storage.`, COLOR.cerulean)
      return
    }
    const stored = profile.storedIds(kind)
    if (stored.length === 0) {
      this.notify(`No stored ${kind}s to install.`, COLOR.c70)
      return
    }
    const id = stored[0]
    if (!profile.equip(kind, id, slot)) {
      this.notify('Cannot install into this slot.', COLOR.red)
      return
    }
    const item = kind === 'unit' ? UNITS[id] : MODULES[id]
    this.refreshEquipment(kind, false)
    this.notify(`Installed ${item?.name ?? id}.`, COLOR.cerulean)
  }

  private handleEquip(kind: EquipmentKind, id: string) {
    const item = kind === 'unit' ? UNITS[id] : MODULES[id]
    if (!profile.equip(kind, id)) {
      this.notify('No free slot. Unequip something first.', COLOR.red)
      return
    }
    this.refreshEquipment(kind, false)
    this.notify(`Installed ${item?.name ?? id}.`, COLOR.cerulean)
  }

  private handleSell(kind: EquipmentKind, id: string) {
    const item = kind === 'unit' ? UNITS[id] : MODULES[id]
    const earned = profile.sellStored(kind, id)
    if (earned <= 0) {
      this.notify('No stored item to sell.', COLOR.red)
      return
    }
    this.refreshEquipment(kind, true)
    this.notify(`Sold ${item?.name ?? id} for ${formatCredits(earned)} cr.`, COLOR.cerulean)
  }

  private handleUpgrade(stat: UpgradeStat) {
    const def = UPGRADES[stat]
    const result = profile.upgrade(stat)
    this.refresh()
    if (result === 'poor') {
      this.notify(`Not enough credits for the ${def.label} upgrade.`, COLOR.red)
    } else if (result === 'max') {
      this.notify(`${def.label} is already at maximum level.`, COLOR.c70)
    } else {
      this.notify(`${def.label} upgraded to level ${profile.getUpgradeLevel(stat)}/${UPGRADE_STEPS}.`, COLOR.cerulean)
    }
  }
}
