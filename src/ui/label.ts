import { Text } from 'pixi.js'

import { COLOR } from '~/ui/const'

export const UI_FONT = 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif'

export interface LabelOptions {
  size?: number
  color?: number
  alpha?: number
  letterSpacing?: number
  weight?: 'normal' | 'bold'
  anchor?: number
}

export function createLabel(text: string, options: LabelOptions = {}) {
  const label = new Text({
    text,
    anchor: options.anchor ?? 0,
    style: {
      fontFamily: UI_FONT,
      fontSize: options.size ?? 14,
      fill: options.color ?? COLOR.ice,
      fontWeight: options.weight ?? 'normal',
      letterSpacing: options.letterSpacing ?? 0,
    },
  })
  if (options.alpha !== undefined) label.alpha = options.alpha
  return label
}
