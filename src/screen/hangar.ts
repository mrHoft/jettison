import { Container, type Application } from 'pixi.js'

import { SHIP_CATALOG, SHIP_STOCK } from '~/data/ships'
import { profile } from '~/game/profile'
import { world } from '~/game/world'
import { gameState } from '~/state/state'
import { ScreenBase } from './base'
import { TradePanel, type TradeRow } from './trade'
import { Backdrop } from '~/ui/backdrop'
import { COLOR } from '~/ui/const'
import { Credits } from '~/ui/credits'
import { formatCredits } from '~/ui/format'
import { ScreenHeader } from '~/ui/header'
import { IconButton } from '~/ui/iconButton'
import { createLabel } from '~/ui/label'

const MARGIN = 44
const MENU_SIZE = 86
const MENU_GAP = 10

type PanelId = 'overview' | 'cargo' | 'ships'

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
  private readonly stats = createLabel('', { size: 10, color: COLOR.c70, letterSpacing: 1, weight: 'bold' })
  private readonly credits = new Credits()

  private readonly cargoButton = new IconButton({ alias: 'icon.cargo', label: 'Cargo', size: MENU_SIZE, onClick: () => this.select('cargo') })
  private readonly shipButton = new IconButton({ alias: 'icon.ship', label: 'Ships', size: MENU_SIZE, onClick: () => this.select('ships') })
  private readonly unitButton = new IconButton({ alias: 'icon.unit', label: 'Units', size: MENU_SIZE, onClick: () => { } })
  private readonly moduleButton = new IconButton({ alias: 'icon.module', label: 'Modules', size: MENU_SIZE, onClick: () => { } })
  private readonly upgradeButton = new IconButton({ alias: 'icon.upgrade', label: 'Upgrades', size: MENU_SIZE, onClick: () => { } })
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
  private selected: PanelId = 'overview'
  private viewWidth = 0
  private viewHeight = 0

  constructor(app: Application) {
    super()
    this.trade = new TradePanel(app)
    this.unitButton.setEnabled(false)
    this.moduleButton.setEnabled(false)
    this.upgradeButton.setEnabled(false)
  }

  protected build(layer: Container) {
    this.menu.addChild(...this.menuButtons)
    layer.addChild(
      this.backdrop,
      this.header,
      this.credits,
      this.menu,
      this.trade,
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
    this.credits.position.set(width - MARGIN, 30)

    const menuHeight = this.menuButtons.length * MENU_SIZE + (this.menuButtons.length - 1) * MENU_GAP
    const menuTop = Math.max(150, (height - menuHeight) / 2)
    this.menu.position.set(MARGIN + MENU_SIZE / 2, menuTop + MENU_SIZE / 2)
    this.menuButtons.forEach((button, index) => { button.position.set(0, index * (MENU_SIZE + MENU_GAP)) })

    const panelWidth = Math.min(480, width - MARGIN - MENU_SIZE - 28)
    const panelX = (width - panelWidth) >> 1
    const panelY = 132
    const panelHeight = Math.max(260, height - panelY - 118)
    this.trade.position.set(panelX, panelY)
    this.trade.layout(panelWidth, panelHeight)

    this.stats.position.set(panelX, height - 100)

    const y = height - MARGIN - MENU_SIZE / 2
    this.menuButton.position.set(width - MARGIN - MENU_SIZE / 2, y)
    this.launchButton.position.set(width - MARGIN - MENU_SIZE - 12 - MENU_SIZE / 2, y)
  }

  private select(id: PanelId) {
    this.selected = id
    this.refresh()
  }

  private refresh() {
    const ship = profile.ship
    this.stats.text = [
      `HULL ${(profile.hull + 0.5) | 0}/${ship.stats.hull}`,
      `CARGO ${profile.cargo.used}/${profile.cargo.capacity}`,
      `FUEL ${(profile.fuel + 0.5) | 0}/${ship.stats.fuel}`,
      `ENERGY ${ship.stats.energy}`,
      `THRUST ${ship.stats.thrust}`,
      `TURN ${ship.stats.turn}`,
    ].join('   ')
    this.credits.setCredits(profile.credits)
    this.header.setSubtitle(`${world.dockTarget.kind === 'planet' ? 'Landed' : 'Docked'} · ${world.dockTarget.name}`)

    this.backdrop.setTexture(ship.id === 'ship01' ? 'hangar_ship01' : 'hangar_empty')
    if (this.viewWidth > 0) this.backdrop.layout(this.viewWidth, this.viewHeight)

    this.updateMenuState()
    this.updateServiceButtons()
    this.refreshPanel()
  }

  private updateMenuState() {
    this.cargoButton.setActive(this.selected === 'cargo')
    this.shipButton.setActive(this.selected === 'ships')
  }

  private updateServiceButtons() {
    const repairCost = profile.repairCost
    const refuelCost = profile.refuelCost
    this.repairButton.setLabel(this.serviceLabel('Repair', repairCost))
    this.fuelButton.setLabel(this.serviceLabel('Fuel', refuelCost))
    this.repairButton.setEnabled(repairCost > 0 && profile.canAfford(repairCost))
    this.fuelButton.setEnabled(refuelCost > 0 && profile.canAfford(refuelCost))
  }

  private serviceLabel(title: string, cost: number): Container {
    const container = new Container()
    const label = createLabel(title.toUpperCase(), { size: 10, color: COLOR.ice, letterSpacing: 1, weight: 'bold' })
    const price = createLabel(`${formatCredits(cost)} cr`, { size: 10, color: COLOR.orange80, weight: 'bold' })
    label.anchor.set(0, 0.5)
    price.anchor.set(0, 0.5)
    const gap = 6
    const total = label.width + gap + price.width
    const left = -(total * 0.5)
    label.position.set(left, 0)
    price.position.set(left + label.width + gap, 0)
    container.addChild(label, price)
    return container
  }

  private refreshPanel() {
    if (this.selected === 'cargo') this.showCargo()
    else if (this.selected === 'ships') this.showShips()
    else this.showOverview()
  }

  private showOverview() {
    const ship = profile.ship
    this.trade.setHeader(ship.name, ship.description)
    this.trade.setFooter(null)
    this.trade.setMessage('Pick a menu entry on the left, or launch when ready.')
    this.trade.setGoods([
      { id: 'hull', title: 'Hull', subtitle: 'Structural integrity', meta: `${(profile.hull + 0.5) | 0}/${ship.stats.hull} HP` },
      { id: 'cargo', title: 'Cargo', subtitle: 'Bay capacity', meta: `${profile.cargo.capacity} units` },
      { id: 'fuel', title: 'Fuel', subtitle: 'Tank capacity', meta: `${(profile.fuel + 0.5) | 0}/${ship.stats.fuel}` },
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

  private repair() {
    const cost = profile.repairHull()
    this.refresh()
    if (cost > 0) {
      this.trade.setMessage(`Hull repaired for ${formatCredits(cost)} cr.`, COLOR.cerulean)
    }
  }

  private refuel() {
    const cost = profile.refuel()
    this.refresh()
    if (cost > 0) {
      this.trade.setMessage(`Fuel tank refilled for ${formatCredits(cost)} cr.`, COLOR.cerulean)
    }
  }

  private sellStack(mineralId: string) {
    const stack = profile.cargo.entries().find(entry => entry.mineral.id === mineralId)
    if (!stack) return
    const earned = profile.sell(mineralId, stack.amount)
    this.refresh()
    this.trade.setMessage(
      `Sold ${stack.mineral.name} ×${stack.amount} for ${formatCredits(earned)} cr.`,
      COLOR.cerulean,
    )
  }

  private sellAll() {
    const earned = profile.sellAll()
    this.refresh()
    this.trade.setMessage(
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
      this.trade.setMessage('Not enough credits for this hull.', COLOR.red)
    } else if (result === 'cargo') {
      this.trade.setMessage('Cargo is too heavy for this hull. Sell some cargo first.', COLOR.red)
    } else if (result === 'bought') {
      this.trade.setMessage(`${ship.name} purchased and selected.`, COLOR.cerulean)
    } else if (result === 'selected') {
      this.trade.setMessage(`${ship.name} selected.`, COLOR.cerulean)
    }
  }

}
