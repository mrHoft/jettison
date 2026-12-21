import { Graphics, type Container } from 'pixi.js'

import { DEFAULT_SHIP_ID } from '../data/ships'
import { AsteroidField } from '../game/asteroidField'
import { ExtractorSystem } from '../game/extractor'
import { PlayerShip } from '../game/player'
import { TractorSystem } from '../game/tractor'
import { input } from '../input/input'
import { gameState } from '../state/state'
import { clamp } from '../utils/math'
import { ScreenBase } from './base'
import { Button, createLabel, Starfield } from './ui'

const MARGIN = 44

export class SpaceScreen extends ScreenBase {
  protected readonly name = 'space'
  private readonly stars = new Starfield()
  private readonly field = new AsteroidField()
  private readonly beams = new Graphics()
  private readonly ship: PlayerShip
  private readonly extractor: ExtractorSystem
  private readonly tractor: TractorSystem
  private readonly header = createLabel('Open Space', {
    size: 11,
    color: 0xec9c5d,
    letterSpacing: 5,
    weight: 'bold',
  })
  private readonly subtitle = createLabel('Flight systems online', {
    size: 13,
    color: 0x90a0bb,
    alpha: 0.75,
  })
  private readonly status = createLabel('', {
    size: 12,
    color: 0xd4e8ec,
    alpha: 0.85,
    letterSpacing: 1,
  })
  private readonly hint = createLabel('W/↑ thrust · S/↓ brake · A/D or ←/→ turn · Space/pointer mine · drag to steer', {
    size: 11,
    color: 0x90a0bb,
    alpha: 0.55,
    letterSpacing: 1,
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
  private positioned = false
  private viewWidth = 0
  private viewHeight = 0

  constructor() {
    super()
    this.ship = new PlayerShip(DEFAULT_SHIP_ID)
    this.extractor = new ExtractorSystem(this.ship.units)
    this.tractor = new TractorSystem(this.ship.units)
  }

  protected build(layer: Container) {
    layer.addChild(
      this.stars,
      this.field,
      this.ship,
      this.beams,
      this.header,
      this.subtitle,
      this.status,
      this.hint,
      this.dockButton,
      this.menuButton,
    )
  }

  protected onMount() {
    input.setEnabled(true)
  }

  protected onUnmount() {
    input.setEnabled(false)
  }

  protected onLayout(width: number, height: number) {
    this.viewWidth = width
    this.viewHeight = height
    this.stars.layout(width, height)

    const displayScale = clamp(Math.min(width, height) / 1800, 0.25, 0.55)
    this.ship.scale.set(displayScale)

    if (!this.positioned) {
      this.positioned = true
      this.ship.body.x = width / 2
      this.ship.body.y = height * 0.52
      this.ship.position.set(this.ship.body.x, this.ship.body.y)
    }
    this.field.layout(width, height, { x: this.ship.body.x, y: this.ship.body.y, radius: 140 })

    const dockGap = 12
    const buttonsY = height - MARGIN - 25
    this.menuButton.position.set(width - MARGIN - 80, buttonsY)
    this.dockButton.position.set(width - MARGIN - 80 - dockGap - 100, buttonsY)
    this.header.position.set(MARGIN, 36)
    this.subtitle.position.set(MARGIN, 58)
    this.status.position.set(MARGIN, 82)
    this.hint.position.set(MARGIN, height - 30)
  }

  protected onUpdate(deltaMS: number) {
    const deltaSeconds = Math.min(deltaMS, 100) / 1000
    const controls = input.read()
    const extractorDrain = this.extractor.update(deltaSeconds, this.ship.body, this.field, controls.action)
    const tractorDrain = this.tractor.update(deltaSeconds, this.ship.body, this.field)
    this.ship.update(deltaSeconds, controls, extractorDrain + tractorDrain)
    this.field.update(deltaSeconds)
    this.wrapShip()
    this.drawBeams()
    this.updateStatus()
  }

  private wrapShip() {
    const body = this.ship.body
    const margin = 110 * this.ship.scale.x
    const width = this.viewWidth + margin * 2
    const height = this.viewHeight + margin * 2

    if (body.x < -margin) body.x += width
    else if (body.x > this.viewWidth + margin) body.x -= width
    if (body.y < -margin) body.y += height
    else if (body.y > this.viewHeight + margin) body.y -= height
  }

  private drawBeams() {
    this.beams.clear()

    const target = this.extractor.target
    if (this.extractor.active && target && !target.depleted) {
      const anchors = this.ship.scheme.extractor
      const count = Math.min(this.extractor.activeUnitCount, anchors.length)
      for (let i = 0; i < count; i += 1) {
        const start = this.ship.getAnchorWorld(anchors[i])
        this.beams
          .moveTo(start.x, start.y)
          .lineTo(target.x, target.y)
          .stroke({ width: 2, color: 0xffc26b, alpha: 0.72 })
      }
      this.beams
        .circle(target.x, target.y, target.radius + 4)
        .stroke({ width: 1, color: 0xffc26b, alpha: 0.28 })
    }

    const chunk = this.tractor.target
    if (this.tractor.active && chunk) {
      this.beams
        .moveTo(this.ship.body.x, this.ship.body.y)
        .lineTo(chunk.x, chunk.y)
        .stroke({ width: 1.5, color: 0x9fe8ff, alpha: 0.6 })
    }
  }

  private updateStatus() {
    const body = this.ship.body
    const cargo = body.cargo
    const fuelState = body.hasFuel ? '' : '  NO FUEL'
    const cargoState = cargo.remaining <= 0 ? ' FULL' : ''
    const activity = this.extractor.active ? '  MINING' : this.tractor.active ? '  TRACTOR' : ''
    this.status.text = [
      `SPD ${Math.round(body.speed)}`,
      `FUEL ${body.fuel.toFixed(0)}/${body.stats.fuel}`,
      `ENERGY ${body.energy.toFixed(0)}/${body.stats.energy}`,
      `CARGO ${cargo.used}/${cargo.capacity}`,
    ].join('   ') + fuelState + cargoState + activity
  }
}
