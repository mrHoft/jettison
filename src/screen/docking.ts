import type { Container } from 'pixi.js'

import { world } from '../game/world'
import { gameState } from '../state/state'
import { ScreenBase } from './base'
import { Backdrop } from '../ui/backdrop'
import { Button } from '../ui/button'
import { COLOR } from '../ui/const'
import { ScreenHeader } from '../ui/header'
import { createLabel } from '../ui/label'

const MARGIN = 44

export class DockingScreen extends ScreenBase {
  protected readonly name = 'docking'
  private readonly backdrop = new Backdrop('hangar_empty', 0.25)
  private readonly header = new ScreenHeader({
    title: 'Docked',
    subtitle: 'Orbital Station',
    subtitleSize: 36,
    subtitleColor: 0xffffff,
    subtitleAlpha: 1,
    subtitleLetterSpacing: 5,
    subtitleWeight: 'bold',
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
      this.stationInfo,
      this.hangarButton,
      this.undockButton
    )
  }

  protected onMount() {
    const target = world.dockTarget
    this.header.setTitle(target.kind === 'planet' ? 'Landed' : 'Docked')
    this.header.setSubtitle(target.name)
    this.stationInfo.text = target.description
  }

  protected onLayout(width: number, height: number) {
    this.backdrop.layout(width, height)

    this.header.position.set(MARGIN, 36)
    this.stationInfo.position.set(MARGIN, 108)

    const y = height - MARGIN - 25
    this.undockButton.position.set(width - MARGIN - 80, y)
    this.hangarButton.position.set(width - MARGIN - 160 - 12 - 100, y)
  }
}
