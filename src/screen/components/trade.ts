import { Container, Graphics, Sprite, Text, type Application } from 'pixi.js'

import { Button } from '~/ui/button'
import { COLOR } from '~/ui/const'
import { createLabel } from '~/ui/label'
import { Scroll, SCROLL_DMS } from '~/ui/scroll'

/** One line of a market list. `action` is omitted for read-only stat rows. */
export interface TradeRow {
  id: string
  title: string
  subtitle?: string
  meta?: string
  /** Button caption, e.g. "Sell" or "Buy". Omit for read-only rows. */
  action?: string
  actionEnabled?: boolean
  onAction?: () => void
  /** Texture alias shown as a small thumbnail. */
  thumb?: string
  /** Accent color used by the meta line (mineral color, etc). */
  accent?: number
}

// TODO: Move constants to PROPS object
const PAD = 24
const ITEM_HEIGHT = 86
const ITEM_GAP = 10
const HEADER_HEIGHT = 86
const FOOTER_HEIGHT = 54
const ACTION_WIDTH = 108
const ACTION_HEIGHT = 30
const SCROLL_GAP = 8

/** Reusable list panel shared by the cargo sell screen and the ship shop. */
export class TradePanel extends Container {
  private readonly bg = new Graphics()
  private readonly titleText: Text
  private readonly subtitleText: Text
  private readonly messageText: Text
  private readonly goodsLayer = new Container()
  private readonly scroll: Scroll
  private readonly footerButton: Button
  private readonly rowViews: TradeItem[] = []
  private goods: TradeRow[] = []
  private footerAction: (() => void) | null = null
  private panelWidth = 0
  private panelHeight = 0

  constructor(app: Application) {
    super()
    this.scroll = new Scroll({ app, inner: this.goodsLayer })
    this.titleText = createLabel('', { size: 22, weight: 'bold', letterSpacing: 3 })
    this.subtitleText = createLabel('', { size: 12, color: COLOR.c90, alpha: 0.9 })
    this.messageText = createLabel('', { size: 11, color: COLOR.c70, alpha: 0.85 })
    this.footerButton = new Button({
      label: 'Sell all',
      width: 130,
      height: 36,
      fontSize: 11,
      onClick: () => this.footerAction?.(),
    })
    this.footerButton.visible = false

    this.addChild(this.bg, this.titleText, this.subtitleText, this.scroll, this.messageText, this.footerButton)
  }

  public setHeader(title: string, subtitle = '') {
    this.titleText.text = title
    this.subtitleText.text = subtitle
  }

  public setMessage(text: string, color = COLOR.c70) {
    this.messageText.text = text
    this.messageText.style.fill = color
  }

  public setFooter(label: string | null, onClick?: () => void) {
    this.footerAction = onClick ?? null
    this.footerButton.visible = label !== null
    if (label !== null) this.footerButton.setLabel(label)
  }

  public setGoods(goods: TradeRow[]) {
    this.goods = goods
    this.rebuild()
  }

  public layout(width: number, height: number) {
    this.panelWidth = width
    this.panelHeight = height

    this.bg
      .clear()
      .roundRect(0, 0, width, height, 14)
      .fill({ color: COLOR.c10, alpha: 0.82 })
      .stroke({ width: 1, color: COLOR.c30, alpha: 0.9 })

    this.titleText.position.set(PAD, 20)
    this.subtitleText.position.set(PAD, 54)

    const listTop = HEADER_HEIGHT
    const listHeight = Math.max(1, height - HEADER_HEIGHT - FOOTER_HEIGHT)
    const listWidth = Math.max(0, width - PAD * 2)
    const rowWidth = Math.max(0, listWidth - SCROLL_DMS.width - SCROLL_GAP)

    this.scroll.position.set(PAD, listTop)
    this.rowViews.forEach((view, index) => {
      view.position.set(0, index * (ITEM_HEIGHT + ITEM_GAP))
      view.layout(rowWidth, ITEM_HEIGHT)
    })
    const goodsHeight = this.goods.length > 0
      ? this.goods.length * ITEM_HEIGHT + (this.goods.length - 1) * ITEM_GAP
      : 0
    this.scroll.resize({
      outer: { width: listWidth, height: listHeight },
      inner: { width: rowWidth, height: goodsHeight },
    })

    this.messageText.position.set(PAD, height - FOOTER_HEIGHT / 2 - 6)
    this.footerButton.position.set(width - PAD - 65, height - FOOTER_HEIGHT / 2 - 4)
  }

  private rebuild() {
    this.goodsLayer.removeChildren().forEach(child => child.destroy({ children: true }))
    this.rowViews.length = 0
    for (const good of this.goods) {
      const view = new TradeItem(good)
      this.rowViews.push(view)
      this.goodsLayer.addChild(view)
    }
    this.scroll.scrollToTop()
    if (this.panelWidth > 0) this.layout(this.panelWidth, this.panelHeight)
  }
}

class TradeItem extends Container {
  private readonly bg = new Graphics()
  private readonly thumb: Sprite | null
  private readonly title: Text
  private readonly subtitle: Text | null
  private readonly meta: Text | null
  private readonly action: Button | null

  constructor(row: TradeRow) {
    super()
    this.thumb = row.thumb ? Sprite.from(row.thumb) : null
    if (this.thumb) this.thumb.anchor.set(0.5)

    this.title = createLabel(row.title, { size: 18, weight: 'bold' })
    this.subtitle = row.subtitle ? createLabel(row.subtitle, { size: 14, color: COLOR.c70, alpha: 0.9 }) : null
    this.meta = row.meta ? createLabel(row.meta, { size: 14, color: row.accent ?? COLOR.ice, alpha: 0.95, weight: 'bold' }) : null
    const onAction = row.onAction
    this.action = row.action && onAction
      ? new Button({
        label: row.action,
        width: ACTION_WIDTH,
        height: ACTION_HEIGHT,
        fontSize: 10,
        onClick: onAction,
      })
      : null
    if (this.action) this.action.setEnabled(row.actionEnabled ?? true)

    this.addChild(this.bg)
    if (this.thumb) this.addChild(this.thumb)
    this.addChild(this.title)
    if (this.subtitle) this.addChild(this.subtitle)
    if (this.meta) this.addChild(this.meta)
    if (this.action) this.addChild(this.action)
  }

  public layout(width: number, height: number) {
    this.bg
      .clear()
      .roundRect(0, 0, width, height, 10)
      .fill({ color: COLOR.c10, alpha: 0.9 })
      .stroke({ width: 1, color: COLOR.c20, alpha: 0.9 })

    const thumbSize = Math.max(44, height - 16)
    if (this.thumb) {
      const { width: tw, height: th } = this.thumb.texture
      const scale = Math.min(thumbSize / tw, thumbSize / th)
      this.thumb.scale.set(scale)
      this.thumb.position.set(18 + thumbSize / 2, height / 2)
    }

    const left = this.thumb ? 14 + thumbSize + 12 : 16
    this.title.position.set(left, height * 0.16)
    if (this.subtitle) this.subtitle.position.set(left, height * 0.4)
    if (this.meta) this.meta.position.set(left, height * 0.62)

    if (this.action) this.action.position.set(width - 16 - ACTION_WIDTH / 2, height / 2)
  }
}
