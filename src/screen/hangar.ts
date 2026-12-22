import { Container, Sprite } from 'pixi.js'

import { SHIP_CATALOG, SHIP_STOCK } from '../data/ships'
import { profile } from '../game/profile'
import { world } from '../game/world'
import { gameState } from '../state/state'
import { ScreenBase } from './base'
import { TradePanel, type TradeRow } from './panel'
import { Backdrop } from '../ui/backdrop'
import { Button } from '../ui/button'
import { COLOR } from '~/ui/const'
import { formatCredits } from '../ui/format'
import { IconButton } from '../ui/iconButton'
import { createLabel } from '../ui/label'

const MARGIN = 44
const MENU_SIZE = 86
const MENU_GAP = 10

type PanelId = 'overview' | 'cargo' | 'ships'

export class HangarScreen extends ScreenBase {
  protected readonly name = 'hangar'
  private readonly backdrop = new Backdrop('hangar_ship01', 0.32)
  private readonly header = createLabel('Hangar', { size: 11, color: COLOR.orange60, letterSpacing: 5, weight: 'bold' })
  private readonly location = createLabel('Docked · Orbital Station', { size: 11, color: COLOR.c70, alpha: 0.7, letterSpacing: 2 })
  private readonly shipName = createLabel('', { size: 30, color: 0xffffff, letterSpacing: 5, weight: 'bold' })
  private readonly shipDescription = createLabel('', { size: 12, color: COLOR.c90, alpha: 0.9 })
  private readonly stats = createLabel('', { size: 10, color: COLOR.c70, letterSpacing: 1, weight: 'bold' })
  private readonly creditsIcon = Sprite.from('icon.credits')
  private readonly creditsLabel = createLabel('', { size: 20, color: COLOR.orange80, letterSpacing: 1, weight: 'bold' })

  private readonly cargoButton = new IconButton({ alias: 'icon.cargo', label: 'Cargo', size: MENU_SIZE, onClick: () => this.select('cargo') })
  private readonly shipButton = new IconButton({ alias: 'icon.ship', label: 'Ships', size: MENU_SIZE, onClick: () => this.select('ships') })
  private readonly unitButton = new IconButton({ alias: 'icon.unit', label: 'Units', size: MENU_SIZE, onClick: () => { } })
  private readonly moduleButton = new IconButton({ alias: 'icon.module', label: 'Modules', size: MENU_SIZE, onClick: () => { } })
  private readonly upgradeButton = new IconButton({ alias: 'icon.upgrade', label: 'Upgrades', size: MENU_SIZE, onClick: () => { } })
  private readonly repairButton = new IconButton({ alias: 'icon.repair', label: 'Repair', size: MENU_SIZE, onClick: () => { } })
  private readonly fuelButton = new IconButton({ alias: 'icon.fuel', label: 'Fuel', size: MENU_SIZE, onClick: () => { } })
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
  private readonly panel = new TradePanel()
  private readonly launchButton = new Button({
    label: 'Launch',
    primary: true,
    width: 200,
    height: 50,
    fontSize: 14,
    onClick: () => gameState.set('space'),
  })
  private readonly menuButton = new Button({
    label: 'Menu',
    width: 160,
    height: 50,
    onClick: () => gameState.set('menu'),
  })
  private selected: PanelId = 'overview'
  private viewWidth = 0
  private viewHeight = 0

  constructor() {
    super()
    this.unitButton.setEnabled(false)
    this.moduleButton.setEnabled(false)
    this.upgradeButton.setEnabled(false)
    this.repairButton.setEnabled(false)
    this.fuelButton.setEnabled(false)
    this.creditsLabel.anchor.set(1, 0)
    this.creditsIcon.anchor.set(0.5)
    const iconSize = 24
    const { width, height } = this.creditsIcon.texture
    this.creditsIcon.scale.set(iconSize / Math.max(width, height))
  }

  protected build(layer: Container) {
    this.menu.addChild(...this.menuButtons)
    layer.addChild(
      this.backdrop,
      this.header,
      this.location,
      this.shipName,
      this.shipDescription,
      this.creditsIcon,
      this.creditsLabel,
      this.menu,
      this.panel,
      this.stats,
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
    this.location.position.set(MARGIN, 48)
    this.shipName.position.set(MARGIN, 64)
    this.shipDescription.position.set(MARGIN, 102)

    const menuHeight = this.menuButtons.length * MENU_SIZE + (this.menuButtons.length - 1) * MENU_GAP
    const menuTop = Math.max(150, (height - menuHeight) / 2)
    this.menu.position.set(MARGIN + MENU_SIZE / 2, menuTop + MENU_SIZE / 2)
    this.menuButtons.forEach((button, index) => { button.position.set(0, index * (MENU_SIZE + MENU_GAP)) })

    const panelX = MARGIN + MENU_SIZE + 28
    const panelY = 132
    const panelWidth = Math.max(320, width - panelX - MARGIN)
    const panelHeight = Math.max(260, height - panelY - 118)
    this.panel.position.set(panelX, panelY)
    this.panel.layout(panelWidth, panelHeight)

    this.stats.position.set(panelX, height - 100)
    this.layoutCredits()

    const y = height - MARGIN - 25
    this.menuButton.position.set(width - MARGIN - 80, y)
    this.launchButton.position.set(width - MARGIN - 160 - 12 - 100, y)
  }

  private select(id: PanelId) {
    this.selected = id
    this.refresh()
  }

  private refresh() {
    const ship = profile.ship
    this.shipName.text = ship.name
    this.shipDescription.text = ship.description
    this.stats.text = [
      `HULL ${ship.stats.hull}`,
      `CARGO ${profile.cargo.used}/${profile.cargo.capacity}`,
      `FUEL ${ship.stats.fuel}`,
      `ENERGY ${ship.stats.energy}`,
      `THRUST ${ship.stats.thrust}`,
      `TURN ${ship.stats.turn}`,
    ].join('   ')
    this.creditsLabel.text = formatCredits(profile.credits)
    this.location.text = `${world.dockTarget.kind === 'planet' ? 'Landed' : 'Docked'} · ${world.dockTarget.name}`

    this.backdrop.setTexture(ship.id === 'ship01' ? 'hangar_ship01' : 'hangar_empty')
    if (this.viewWidth > 0) this.backdrop.layout(this.viewWidth, this.viewHeight)

    this.updateMenuState()
    this.refreshPanel()
    this.layoutCredits()
  }

  private updateMenuState() {
    this.cargoButton.setActive(this.selected === 'cargo')
    this.shipButton.setActive(this.selected === 'ships')
  }

  private refreshPanel() {
    if (this.selected === 'cargo') this.showCargo()
    else if (this.selected === 'ships') this.showShips()
    else this.showOverview()
  }

  private showOverview() {
    const ship = profile.ship
    this.panel.setHeader(ship.name, ship.description)
    this.panel.setFooter(null)
    this.panel.setMessage('Pick a menu entry on the left, or launch when ready.')
    this.panel.setRows([
      { id: 'hull', title: 'Hull', subtitle: 'Structural integrity', meta: `${ship.stats.hull} HP` },
      { id: 'cargo', title: 'Cargo', subtitle: 'Bay capacity', meta: `${profile.cargo.capacity} units` },
      { id: 'fuel', title: 'Fuel', subtitle: 'Tank capacity', meta: `${ship.stats.fuel}` },
      { id: 'energy', title: 'Energy', subtitle: 'Battery capacity', meta: `${ship.stats.energy}` },
      { id: 'thrust', title: 'Thrust', subtitle: 'Main engine acceleration', meta: `${ship.stats.thrust}` },
      { id: 'turn', title: 'Turn', subtitle: 'Rotation speed', meta: `${ship.stats.turn} rad/s` },
      { id: 'units', title: 'Units', subtitle: 'Active system slots', meta: `${ship.stats.unitSlots}` },
      { id: 'modules', title: 'Modules', subtitle: 'Passive system slots', meta: `${ship.stats.moduleSlots}` },
    ])
  }

  private showCargo() {
    const cargo = profile.cargo
    const stacks = cargo.entries()
    this.panel.setHeader('Cargo', `${cargo.used} / ${cargo.capacity} used · ${formatCredits(cargo.totalValue)} cr`)
    this.panel.setFooter(stacks.length > 0 ? 'Sell all' : null, () => this.sellAll())
    this.panel.setMessage(
      stacks.length > 0 ? 'Sell a stack to convert it into credits.' : 'Cargo bay is empty. Launch and mine asteroids to fill it.',
    )
    this.panel.setRows(stacks.map<TradeRow>(stack => ({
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
    this.panel.setHeader('Ships', `${formatCredits(profile.credits)} credits · ${ownedCount} hulls owned`)
    this.panel.setFooter(null)
    this.panel.setMessage('Buy a hull or switch to one you own. Cargo must fit the new bay.')
    this.panel.setRows(SHIP_STOCK.map<TradeRow>(ship => {
      const active = profile.shipId === ship.id
      const owned = profile.isOwned(ship.id)
      return {
        id: ship.id,
        thumb: ship.id,
        title: ship.name,
        subtitle: `${ship.stats.hull} hull · ${ship.stats.cargo} cargo · ${ship.stats.unitSlots}U ${ship.stats.moduleSlots}M`,
        meta: active ? 'Current ship' : owned ? 'Owned' : `${formatCredits(ship.price)} cr`,
        action: active ? 'Active' : owned ? 'Select' : 'Buy',
        actionEnabled: !active && (owned || profile.canAfford(ship.price)),
        onAction: () => this.handleShip(ship.id),
      }
    }))
  }

  private sellStack(mineralId: string) {
    const stack = profile.cargo.entries().find(entry => entry.mineral.id === mineralId)
    if (!stack) return
    const earned = profile.sell(mineralId, stack.amount)
    this.refresh()
    this.panel.setMessage(
      `Sold ${stack.mineral.name} ×${stack.amount} for ${formatCredits(earned)} cr.`,
      COLOR.cerulean,
    )
  }

  private sellAll() {
    const earned = profile.sellAll()
    this.refresh()
    this.panel.setMessage(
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
      this.panel.setMessage('Not enough credits for this hull.', COLOR.red)
    } else if (result === 'cargo') {
      this.panel.setMessage('Cargo is too heavy for this hull. Sell some cargo first.', COLOR.red)
    } else if (result === 'bought') {
      this.panel.setMessage(`${ship.name} purchased and selected.`, COLOR.cerulean)
    } else if (result === 'selected') {
      this.panel.setMessage(`${ship.name} selected.`, COLOR.cerulean)
    }
  }

  private layoutCredits() {
    if (this.viewWidth <= 0) return
    this.creditsLabel.position.set(this.viewWidth - MARGIN, 30)
    const centerY = 30 + this.creditsLabel.height / 2
    this.creditsIcon.position.set(this.viewWidth - MARGIN - this.creditsLabel.width - 14, centerY)
  }
}
