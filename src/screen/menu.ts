import type { Container } from 'pixi.js'

import { gameState } from '~/state/state'
import { ScreenBase } from '~/screen/base'
import { Backdrop } from '~/ui/backdrop'
import { Button } from '~/ui/button'
import { COLOR } from '~/ui/const'
import { ScreenHeader } from '~/ui/header'
import { createLabel } from '~/ui/label'

export class MenuScreen extends ScreenBase {
  protected readonly name = 'menu'
  private readonly backdrop = new Backdrop('hangar_empty', 0.55)
  private readonly header = new ScreenHeader({
    title: 'Jettison',
    subtitle: 'Space Jet Miner',
    titleSize: 68,
    titleColor: 0xffffff,
    titleLetterSpacing: 20,
    subtitleSize: 13,
    subtitleColor: COLOR.c90,
    subtitleAlpha: 1,
    subtitleLetterSpacing: 9,
    subtitleGap: 48,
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
    layer.addChild(this.backdrop, this.header, this.startButton, this.footer)
  }

  protected onLayout(width: number, height: number) {
    this.backdrop.layout(width, height)
    const centerX = width / 2
    this.header.position.set(centerX, height * 0.34)
    this.startButton.position.set(centerX, height * 0.62)
    this.footer.position.set(centerX, height - 26)
  }
}
