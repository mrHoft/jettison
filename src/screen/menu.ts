import type { Container } from 'pixi.js'

import { gameState } from '../state/state'
import { ScreenBase } from './base'
import { Backdrop } from '../ui/backdrop'
import { Button } from '../ui/button'
import { COLOR } from '../ui/const'
import { createLabel } from '../ui/label'

export class MenuScreen extends ScreenBase {
  protected readonly name = 'menu'
  private readonly backdrop = new Backdrop('hangar_empty', 0.55)
  private readonly title = createLabel('Jettison', {
    size: 68,
    color: 0xffffff,
    weight: 'bold',
    letterSpacing: 20,
    anchor: 0.5,
  })
  private readonly subtitle = createLabel('Space Jet Miner', {
    size: 13,
    color: COLOR.c90,
    letterSpacing: 9,
    anchor: 0.5,
  })
  private readonly startButton = new Button({
    label: 'Start',
    primary: true,
    width: 240,
    height: 52,
    fontSize: 15,
    onClick: () => gameState.set('hangar'),
  })
  private readonly footer = createLabel('Prototype · Phase 1', {
    size: 10,
    color: COLOR.c70,
    alpha: 0.55,
    letterSpacing: 4,
    anchor: 0.5,
  })

  protected build(layer: Container) {
    layer.addChild(this.backdrop, this.title, this.subtitle, this.startButton, this.footer)
  }

  protected onLayout(width: number, height: number) {
    this.backdrop.layout(width, height)
    const centerX = width / 2
    this.title.position.set(centerX, height * 0.34)
    this.subtitle.position.set(centerX, height * 0.34 + 48)
    this.startButton.position.set(centerX, height * 0.62)
    this.footer.position.set(centerX, height - 26)
  }
}
