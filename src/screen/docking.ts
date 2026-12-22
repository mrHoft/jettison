import type { Container } from 'pixi.js'

import { world } from '../game/world'
import { gameState } from '../state/state'
import { ScreenBase } from './base'
import { Backdrop } from '../ui/backdrop'
import { Button } from '../ui/button'
import { COLOR } from '../ui/const'
import { createLabel } from '../ui/label'

const MARGIN = 44

export class DockingScreen extends ScreenBase {
  protected readonly name = 'docking'
  private readonly backdrop = new Backdrop('hangar_empty', 0.25)
  private readonly header = createLabel('Docked', {
    size: 11,
    color: COLOR.orange60,
    letterSpacing: 5,
    weight: 'bold',
  })
  private readonly stationName = createLabel('Orbital Station', {
    size: 36,
    color: 0xffffff,
    letterSpacing: 5,
    weight: 'bold',
  })
  private readonly stationInfo = createLabel('Docking Bay 04 · Systems nominal', {
    size: 13,
    color: COLOR.c90,
    alpha: 0.9,
  })
  private readonly hangarButton = new Button({
    label: 'Enter Hangar',
    primary: true,
    width: 200,
    height: 50,
    fontSize: 14,
    onClick: () => gameState.set('hangar'),
  })
  private readonly undockButton = new Button({
    label: 'Undock',
    width: 160,
    height: 50,
    onClick: () => gameState.set('space'),
  })

  protected build(layer: Container) {
    layer.addChild(
      this.backdrop,
      this.header,
      this.stationName,
      this.stationInfo,
      this.hangarButton,
      this.undockButton
    )
  }

  protected onMount() {
    const target = world.dockTarget
    this.header.text = target.kind === 'planet' ? 'Landed' : 'Docked'
    this.stationName.text = target.name
    this.stationInfo.text = target.description
  }

  protected onLayout(width: number, height: number) {
    this.backdrop.layout(width, height)

    this.header.position.set(MARGIN, 36)
    this.stationName.position.set(MARGIN, 58)
    this.stationInfo.position.set(MARGIN, 108)

    const y = height - MARGIN - 25
    this.undockButton.position.set(width - MARGIN - 80, y)
    this.hangarButton.position.set(width - MARGIN - 160 - 12 - 100, y)
  }
}
