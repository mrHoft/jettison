import { Container, Graphics, Text, type Application } from 'pixi.js'

import { StockItem, type StockItemOptions } from '~/screen/components/stockItem'
import { Button } from '~/ui/button'
import { COLOR } from '~/ui/const'
import { createLabel } from '~/ui/label'
import { Scroll, SCROLL_DMS } from '~/ui/scroll'

/** One line of a market list. Same data as a StockItem row. */
export type TradeRow = StockItemOptions

const PROPS = {
  padding: 24,
  radius: 14,
  item: {
    height: 100,
    gap: 10,
  },
  header: {
    height: 86,
    titleY: 20,
    subtitleY: 54,
  },
  footer: {
    height: 54,
    buttonWidth: 130,
    buttonHeight: 36,
    buttonFontSize: 11,
    buttonOffsetX: 65,
    messageOffsetY: 6,
  },
  scroll: {
    gap: 8,
  },
}

/** Reusable list panel shared by the cargo sell screen and the ship shop. */
export class TradePanel extends Container {
  private readonly bg = new Graphics()
  private readonly titleText: Text
  private readonly subtitleText: Text
  private readonly messageText: Text
  private readonly goodsLayer = new Container()
  private readonly scroll: Scroll
  private readonly footerButton: Button
  private readonly rowViews: StockItem[] = []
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
      width: PROPS.footer.buttonWidth,
      height: PROPS.footer.buttonHeight,
      fontSize: PROPS.footer.buttonFontSize,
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
    const { padding, radius, item, header, footer } = PROPS

    this.bg
      .clear()
      .roundRect(0, 0, width, height, radius)
      .fill({ color: COLOR.c10, alpha: 0.82 })
      .stroke({ width: 1, color: COLOR.c30, alpha: 0.9 })

    this.titleText.position.set(padding, header.titleY)
    this.subtitleText.position.set(padding, header.subtitleY)

    const listTop = header.height
    const listHeight = Math.max(1, height - header.height - footer.height)
    const listWidth = Math.max(0, width - padding * 2)
    const rowWidth = Math.max(0, listWidth - SCROLL_DMS.width - PROPS.scroll.gap)

    this.scroll.position.set(padding, listTop)
    this.rowViews.forEach((view, index) => {
      view.position.set(0, index * (item.height + item.gap))
      view.layout(rowWidth, item.height)
    })
    const goodsHeight = this.goods.length > 0
      ? this.goods.length * item.height + (this.goods.length - 1) * item.gap
      : 0
    this.scroll.resize({
      outer: { width: listWidth, height: listHeight },
      inner: { width: rowWidth, height: goodsHeight },
    })

    this.messageText.position.set(padding, height - footer.height * 0.5 - footer.messageOffsetY)
    this.footerButton.position.set(
      width - padding - footer.buttonOffsetX,
      height - footer.height * 0.5 - footer.messageOffsetY + 2,
    )
  }

  private rebuild() {
    this.goodsLayer.removeChildren().forEach(child => child.destroy({ children: true }))
    this.rowViews.length = 0
    for (const good of this.goods) {
      const view = new StockItem(good)
      this.rowViews.push(view)
      this.goodsLayer.addChild(view)
    }
    this.scroll.scrollToTop()
    if (this.panelWidth > 0) this.layout(this.panelWidth, this.panelHeight)
  }
}
