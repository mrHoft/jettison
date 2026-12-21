import { Sprite, type Container } from 'pixi.js'

import { DEFAULT_SHIP_ID } from '../data/ships'
import { gameState } from '../state/state'
import { ScreenBase } from './base'
import { Button, createLabel, Starfield } from './ui'

const MARGIN = 44

export class SpaceScreen extends ScreenBase {
  protected readonly name = 'space'
  private readonly stars = new Starfield()
  private readonly ship = Sprite.from(DEFAULT_SHIP_ID)
  private readonly header = createLabel('Open Space', {
    size: 11,
    color: 0xec9c5d,
    letterSpacing: 5,
    weight: 'bold',
  })
  private readonly subtitle = createLabel('Sector not generated yet', {
    size: 13,
    color: 0x90a0bb,
    alpha: 0.75,
  })
  private readonly dockButton = new Button({
    label: 'Dock',
    primary: true,
    width: 200,
    height: 50,
    fontSize: 14,
    onClick: () => gameState.set('docking'),
  })
  private readonly menuButton = new Button({
    label: 'Menu',
    width: 160,
    height: 50,
    onClick: () => gameState.set('menu'),
  })
  private time = 0
  private shipX = 0
  private shipY = 0

  protected build(layer: Container) {
    this.ship.anchor.set(0.5)
    layer.addChild(this.stars, this.ship, this.header, this.subtitle, this.dockButton, this.menuButton)
  }

  protected onLayout(width: number, height: number) {
    this.stars.layout(width, height)

    this.shipX = width / 2
    this.shipY = height * 0.52
    this.ship.scale.set(Math.min(2.2, Math.max(0.7, Math.min(width, height) / 520)))
    this.ship.position.set(this.shipX, this.shipY)

    this.header.position.set(MARGIN, 36)
    this.subtitle.position.set(MARGIN, 58)

    const y = height - MARGIN - 25
    this.menuButton.position.set(width - MARGIN - 80, y)
    this.dockButton.position.set(width - MARGIN - 160 - 12 - 100, y)
  }

  protected onUpdate(deltaMS: number) {
    this.time += deltaMS
    this.ship.y = this.shipY + Math.sin(this.time / 700) * 6
    this.ship.rotation = Math.sin(this.time / 1400) * 0.04
  }
}
