import { Container, Graphics, Sprite, Text } from 'pixi.js'

import { Button } from '~/ui/button'
import { COLOR } from '~/ui/const'
import { createLabel } from '~/ui/label'

export interface Characteristic {
  icon: string
  value: string | number
}

export interface StockItemOptions {
  id: string
  title: string
  subtitle?: string
  meta?: string
  metaIcon?: string
  /** Button caption, e.g. "Sell" or "Buy". Omit for read-only rows. */
  action?: string
  actionEnabled?: boolean
  onAction?: () => void
  /** Optional second button stacked above the main action, e.g. "Equip". */
  secondaryAction?: string
  secondaryActionEnabled?: boolean
  onSecondaryAction?: () => void
  /** Texture alias shown as a small thumbnail. */
  thumb?: string
  /** Accent color used by the meta line (mineral color, etc). */
  accent?: number
  /** Numeric characteristics shown with icon badges. */
  characteristics?: Characteristic[]
}

const PROPS = {
  padding: 16,
  radius: 10,
  thumb: {
    padding: 8,
    minSize: 44,
    gap: 12,
  },
  action: {
    width: 86,
    height: 30,
    fontSize: 10,
    right: 16,
    stackedGap: 4,
  },
  characteristic: {
    iconSize: 14,
    iconTint: COLOR.c80,
    textSize: 11,
    gap: 4,
    spacing: 12,
  },
  meta: {
    iconSize: 13,
    gap: 5,
  },
  text: {
    title: 18,
    compactTitle: 15,
    subtitle: 14,
    compactSubtitle: 11,
    meta: 14,
    compactMeta: 12,
  },
}

class CharacteristicView extends Container {
  private readonly iconSprite: Sprite
  private readonly valueText: Text
  public readonly dms = { width: 0 }

  constructor(characteristic: Characteristic) {
    super()
    const { iconSize, iconTint, textSize, gap } = PROPS.characteristic
    this.iconSprite = Sprite.from(characteristic.icon)
    this.iconSprite.anchor.set(0.5)
    this.iconSprite.tint = iconTint
    const { width, height } = this.iconSprite.texture
    const max = width > height ? width : height
    this.iconSprite.scale.set(max > 0 ? iconSize / max : 1)
    this.valueText = createLabel(String(characteristic.value), {
      size: textSize,
      color: COLOR.c90,
      weight: 'bold',
    })
    this.valueText.anchor.set(0, 0.5)
    this.iconSprite.position.set(iconSize * 0.5, 0)
    this.valueText.position.set(iconSize + gap, 0)
    this.dms.width = iconSize + gap + this.valueText.width
    this.addChild(this.iconSprite, this.valueText)
  }
}

/** Reusable list row used by trade panels and equipment stock lists. */
export class StockItem extends Container {
  private readonly bg = new Graphics()
  private readonly thumb: Sprite | null
  private readonly title: Text
  private readonly subtitle: Text | null
  private readonly meta: Text | null
  private readonly metaIcon: Sprite | null
  private readonly characteristicsLayer = new Container()
  private readonly characteristics: CharacteristicView[] = []
  private readonly action: Button | null
  private readonly secondaryAction: Button | null

  constructor(options: StockItemOptions) {
    super()
    const compact = (options.characteristics?.length ?? 0) > 0
    this.thumb = options.thumb ? Sprite.from(options.thumb) : null
    if (this.thumb) this.thumb.anchor.set(0.5)

    this.title = createLabel(options.title, {
      size: compact ? PROPS.text.compactTitle : PROPS.text.title,
      weight: 'bold',
    })
    this.subtitle = options.subtitle
      ? createLabel(options.subtitle, {
        size: compact ? PROPS.text.compactSubtitle : PROPS.text.subtitle,
        color: COLOR.c70,
        alpha: 0.9,
      })
      : null
    this.meta = options.meta
      ? createLabel(options.meta, {
        size: compact ? PROPS.text.compactMeta : PROPS.text.meta,
        color: options.accent ?? COLOR.ice,
        alpha: 0.95,
        weight: 'bold',
      })
      : null
    this.metaIcon = this.meta && options.metaIcon ? Sprite.from(options.metaIcon) : null
    if (this.metaIcon) {
      this.metaIcon.anchor.set(0.5)
      this.metaIcon.tint = COLOR.c80
      const { width, height } = this.metaIcon.texture
      const max = width > height ? width : height
      const size = PROPS.meta.iconSize
      this.metaIcon.scale.set(max > 0 ? size / max : 1)
    }
    for (const characteristic of options.characteristics ?? []) {
      this.characteristics.push(new CharacteristicView(characteristic))
    }
    const onAction = options.onAction
    this.action = options.action && onAction
      ? new Button({
        label: options.action,
        width: PROPS.action.width,
        height: PROPS.action.height,
        fontSize: PROPS.action.fontSize,
        onClick: onAction,
      })
      : null
    if (this.action) this.action.setEnabled(options.actionEnabled ?? true)
    const onSecondaryAction = options.onSecondaryAction
    this.secondaryAction = options.secondaryAction && onSecondaryAction
      ? new Button({
        label: options.secondaryAction,
        width: PROPS.action.width,
        height: PROPS.action.height,
        fontSize: PROPS.action.fontSize,
        onClick: onSecondaryAction,
      })
      : null
    if (this.secondaryAction) this.secondaryAction.setEnabled(options.secondaryActionEnabled ?? true)

    this.addChild(this.bg)
    if (this.thumb) this.addChild(this.thumb)
    this.addChild(this.title)
    if (this.subtitle) this.addChild(this.subtitle)
    if (this.metaIcon) this.addChild(this.metaIcon)
    if (this.meta) this.addChild(this.meta)
    for (const characteristic of this.characteristics) this.characteristicsLayer.addChild(characteristic)
    this.addChild(this.characteristicsLayer)
    if (this.action) this.addChild(this.action)
    if (this.secondaryAction) this.addChild(this.secondaryAction)
  }

  public layout(width: number, height: number) {
    const { padding, radius } = PROPS
    this.bg
      .clear()
      .roundRect(0, 0, width, height, radius)
      .fill({ color: COLOR.c10, alpha: 0.9 })
      .stroke({ width: 1, color: COLOR.c20, alpha: 0.9 })

    const thumbSize = Math.max(PROPS.thumb.minSize, height - PROPS.thumb.padding * 2)
    if (this.thumb) {
      const { width: tw, height: th } = this.thumb.texture
      const max = tw > th ? tw : th
      const scale = max > 0 ? thumbSize / max : 1
      this.thumb.scale.set(scale)
      this.thumb.position.set(padding + thumbSize * 0.5, height * 0.5)
    }

    const left = this.thumb ? padding + thumbSize + PROPS.thumb.gap : padding
    const hasAction = this.action !== null || this.secondaryAction !== null
    const actionLeft = hasAction ? width - PROPS.action.right - PROPS.action.width : width - padding
    const maxTextWidth = Math.max(1, actionLeft - PROPS.thumb.gap - left)
    const compact = this.characteristics.length > 0
    if (compact) {
      this.title.position.set(left, height * 0.07)
      this.fitText(this.title, maxTextWidth)
      if (this.subtitle) {
        this.subtitle.position.set(left, height * 0.26)
        this.fitText(this.subtitle, maxTextWidth)
      }
      const rowY = height * 0.53
      let cursor = 0
      for (const characteristic of this.characteristics) {
        characteristic.position.set(cursor, 0)
        cursor += characteristic.dms.width + PROPS.characteristic.spacing
      }
      const rowWidth = Math.max(1, cursor - PROPS.characteristic.spacing)
      const scale = Math.min(1, maxTextWidth / rowWidth)
      this.characteristicsLayer.scale.set(scale)
      this.characteristicsLayer.position.set(left, rowY)
      if (this.meta) this.layoutMeta(left, height * 0.74, maxTextWidth)
    } else {
      this.title.position.set(left, height * 0.16)
      this.fitText(this.title, maxTextWidth)
      if (this.subtitle) {
        this.subtitle.position.set(left, height * 0.4)
        this.fitText(this.subtitle, maxTextWidth)
      }
      if (this.meta) this.layoutMeta(left, height * 0.62, maxTextWidth)
    }

    const actionX = width - PROPS.action.right - PROPS.action.width * 0.5
    if (this.action && this.secondaryAction) {
      const { height: actionHeight, stackedGap } = PROPS.action
      const totalHeight = actionHeight * 2 + stackedGap
      const top = (height - totalHeight) * 0.5
      this.secondaryAction.position.set(actionX, top + actionHeight * 0.5)
      this.action.position.set(actionX, top + actionHeight + stackedGap + actionHeight * 0.5)
    } else if (this.action) {
      this.action.position.set(actionX, height * 0.5)
    } else if (this.secondaryAction) {
      this.secondaryAction.position.set(actionX, height * 0.5)
    }
  }

  private fitText(text: Text, maxWidth: number) {
    text.scale.set(1)
    if (text.width > maxWidth && text.width > 0) text.scale.set(maxWidth / text.width)
  }

  private layoutMeta(left: number, y: number, maxWidth: number) {
    if (!this.meta) return
    if (this.metaIcon) {
      const size = PROPS.meta.iconSize
      this.meta.scale.set(1)
      const available = Math.max(1, maxWidth - size - PROPS.meta.gap)
      if (this.meta.width > available && this.meta.width > 0) this.meta.scale.set(available / this.meta.width)
      this.metaIcon.position.set(left + size * 0.5, y + this.meta.height * 0.5)
      this.meta.position.set(left + size + PROPS.meta.gap, y)
      return
    }
    this.meta.position.set(left, y)
    this.fitText(this.meta, maxWidth)
  }
}
