import { Container, Graphics, Sprite, Text } from 'pixi.js'

import { Button } from '../ui/button'
import { COLOR } from '../ui/const'
import { createLabel } from '../ui/label'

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

const PAD = 24
const ROW_HEIGHT = 64
const ROW_GAP = 10
const HEADER_HEIGHT = 86
const FOOTER_HEIGHT = 54
const ACTION_WIDTH = 108
const ACTION_HEIGHT = 30

/** Reusable list panel shared by the cargo sell screen and the ship shop. */
export class TradePanel extends Container {
  private readonly bg = new Graphics()
  private readonly titleText: Text
  private readonly subtitleText: Text
  private readonly messageText: Text
  private readonly rowsLayer = new Container()
  private readonly footerButton: Button
  private readonly rowViews: TradeRowView[] = []
  private rows: TradeRow[] = []
  private footerAction: (() => void) | null = null
  private panelWidth = 0
  private panelHeight = 0

  constructor() {
    super()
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

    this.addChild(this.bg, this.titleText, this.subtitleText, this.rowsLayer, this.messageText, this.footerButton)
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

  public setRows(rows: TradeRow[]) {
    this.rows = rows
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

    const columns = width >= 1100 ? 3 : width >= 720 ? 2 : 1
    const rowsTop = HEADER_HEIGHT
    const rowsBottom = height - FOOTER_HEIGHT
    const rowCount = Math.ceil(this.rows.length / columns)
    const available = Math.max(ROW_HEIGHT, rowsBottom - rowsTop)
    const fitted = rowCount > 0 ? (available - ROW_GAP * (rowCount - 1)) / rowCount : ROW_HEIGHT
    const rowHeight = Math.min(ROW_HEIGHT, Math.max(46, fitted))
    const rowWidth = (width - PAD * 2 - ROW_GAP * (columns - 1)) / columns

    this.rowViews.forEach((view, index) => {
      const column = index % columns
      const row = Math.floor(index / columns)
      view.position.set(PAD + column * (rowWidth + ROW_GAP), rowsTop + row * (rowHeight + ROW_GAP))
      view.layout(rowWidth, rowHeight)
    })

    this.messageText.position.set(PAD, height - FOOTER_HEIGHT / 2 - 6)
    this.footerButton.position.set(width - PAD - 65, height - FOOTER_HEIGHT / 2 - 4)
  }

  private rebuild() {
    this.rowsLayer.removeChildren().forEach(child => child.destroy({ children: true }))
    this.rowViews.length = 0
    for (const row of this.rows) {
      const view = new TradeRowView(row)
      this.rowViews.push(view)
      this.rowsLayer.addChild(view)
    }
    if (this.panelWidth > 0) this.layout(this.panelWidth, this.panelHeight)
  }
}

class TradeRowView extends Container {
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

    this.title = createLabel(row.title, { size: 13, weight: 'bold' })
    this.subtitle = row.subtitle
      ? createLabel(row.subtitle, { size: 10, color: COLOR.c70, alpha: 0.9 })
      : null
    this.meta = row.meta
      ? createLabel(row.meta, { size: 10, color: row.accent ?? COLOR.ice, alpha: 0.95, weight: 'bold' })
      : null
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

    const thumbSize = Math.min(44, height - 16)
    if (this.thumb) {
      const { width: tw, height: th } = this.thumb.texture
      const scale = Math.min(thumbSize / tw, thumbSize / th)
      this.thumb.scale.set(scale)
      this.thumb.position.set(14 + thumbSize / 2, height / 2)
    }

    const left = this.thumb ? 14 + thumbSize + 12 : 16
    this.title.position.set(left, height * 0.16)
    if (this.subtitle) this.subtitle.position.set(left, height * 0.4)
    if (this.meta) this.meta.position.set(left, height * 0.62)

    if (this.action) this.action.position.set(width - 16 - ACTION_WIDTH / 2, height / 2)
  }
}
