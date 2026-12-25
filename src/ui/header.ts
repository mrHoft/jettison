import { Container, type Text } from 'pixi.js'

import { COLOR } from '~/ui/const'
import { createLabel } from '~/ui/label'

export interface ScreenHeaderOptions {
  title: string
  subtitle?: string
  titleSize?: number
  subtitleSize?: number
  titleColor?: number
  subtitleColor?: number
  subtitleAlpha?: number
  titleLetterSpacing?: number
  subtitleLetterSpacing?: number
  subtitleGap?: number
  subtitleWeight?: 'normal' | 'bold'
  anchor?: number
}

/** Top-left screen heading with an accented title and secondary subtitle. */
export class ScreenHeader extends Container {
  private readonly titleText: Text
  private readonly subtitleText: Text
  private readonly subtitleGap: number

  constructor(options: ScreenHeaderOptions) {
    super()
    this.subtitleGap = options.subtitleGap ?? 22
    this.titleText = createLabel(options.title, {
      size: options.titleSize ?? 11,
      color: options.titleColor ?? COLOR.orange60,
      letterSpacing: options.titleLetterSpacing ?? 5,
      weight: 'bold',
      anchor: options.anchor,
    })
    this.subtitleText = createLabel(options.subtitle ?? '', {
      size: options.subtitleSize ?? 13,
      color: options.subtitleColor ?? COLOR.c70,
      alpha: options.subtitleAlpha ?? 0.75,
      letterSpacing: options.subtitleLetterSpacing ?? 0,
      weight: options.subtitleWeight ?? 'normal',
      anchor: options.anchor,
    })
    this.addChild(this.titleText, this.subtitleText)
    this.layout()
  }

  public setTitle(text: string) {
    this.titleText.text = text
  }

  public setSubtitle(text: string) {
    this.subtitleText.text = text
  }

  public layout() {
    this.subtitleText.position.set(0, this.subtitleGap)
  }
}
