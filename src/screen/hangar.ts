import type { Container } from 'pixi.js'

import { DEFAULT_SHIP_ID, SHIP_CATALOG } from '../data/ships'
import { gameState } from '../state/state'
import { ScreenBase } from './base'
import { Backdrop, Button, createLabel } from './ui'

const MARGIN = 44

export class HangarScreen extends ScreenBase {
  protected readonly name = 'hangar'
  private readonly ship = SHIP_CATALOG[DEFAULT_SHIP_ID]
  private readonly backdrop = new Backdrop('hangar_ship01', 0.12)
  private readonly header = createLabel('Hangar', {
    size: 11,
    color: 0xec9c5d,
    letterSpacing: 5,
    weight: 'bold',
  })
  private readonly shipName = createLabel(this.ship.name, {
    size: 36,
    color: 0xffffff,
    letterSpacing: 5,
    weight: 'bold',
  })
  private readonly shipDescription = createLabel(this.ship.description, {
    size: 13,
    color: 0xa2c2e0,
    alpha: 0.9,
  })
  private readonly stats = createLabel(
    `Hull ${this.ship.stats.hull}   Cargo ${this.ship.stats.cargo}   Units ${this.ship.stats.unitSlots}   Modules ${this.ship.stats.moduleSlots}`,
    { size: 11, color: 0x90a0bb, letterSpacing: 2, weight: 'bold' }
  )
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

  protected build(layer: Container) {
    layer.addChild(
      this.backdrop,
      this.header,
      this.shipName,
      this.shipDescription,
      this.stats,
      this.launchButton,
      this.menuButton
    )
  }

  protected onLayout(width: number, height: number) {
    this.backdrop.layout(width, height)

    this.header.position.set(MARGIN, 36)
    this.shipName.position.set(MARGIN, 58)
    this.shipDescription.position.set(MARGIN, 108)
    this.stats.position.set(MARGIN, height - MARGIN - 36)

    const y = height - MARGIN - 25
    this.menuButton.position.set(width - MARGIN - 80, y)
    this.launchButton.position.set(width - MARGIN - 160 - 12 - 100, y)
  }
}
