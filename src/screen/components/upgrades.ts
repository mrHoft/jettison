import { Container, Graphics, Sprite, type Application } from 'pixi.js'

import { UPGRADES, UPGRADE_ORDER, UPGRADE_STEPS, type UpgradeStat } from '~/data/upgrades'
import { profile } from '~/game/profile'
import { Button } from '~/ui/button'
import { COLOR } from '~/ui/const'
import { formatCredits } from '~/ui/format'
import { createLabel } from '~/ui/label'
import { Scroll, SCROLL_DMS } from '~/ui/scroll'

const PAD = 24
const ROW_HEIGHT = 84
const ICON_SIZE = 64
const ROW_GAP = 6
const HEADER_HEIGHT = 84
const FOOTER_HEIGHT = 40
const BUTTON_WIDTH = 96
const BUTTON_HEIGHT = 26
const SEGMENTS = UPGRADE_STEPS

function formatStat(stat: UpgradeStat, value: number): string {
  return stat === 'turn' ? value.toFixed(2) : `${(value + 0.5) | 0}`
}

/** Hangar upgrade panel: 8-step progress bars with a buy-next-level button per stat. */
export class UpgradesPanel extends Container {
  private readonly bg = new Graphics()
  private readonly headerIcon = Sprite.from('icon.upgrade')
  private readonly titleText = createLabel('Upgrades', { size: 22, weight: 'bold', letterSpacing: 3 })
  private readonly subtitleText = createLabel('', { size: 16, color: COLOR.c90, alpha: 0.9 })
  private readonly messageText = createLabel('', { size: 11, color: COLOR.c70, alpha: 0.85 })
  private readonly inner = new Container()
  private readonly scroll: Scroll
  private readonly rows: UpgradeRow[] = []
  private readonly onBuy: (stat: UpgradeStat) => void
  private panelWidth = 0
  private panelHeight = 0

  constructor(app: Application, onBuy: (stat: UpgradeStat) => void) {
    super()
    this.onBuy = onBuy
    this.scroll = new Scroll({ app, inner: this.inner })
    this.headerIcon.anchor.set(0.5)
    this.headerIcon.tint = COLOR.orange60
    const iconSize = 22
    const { width, height } = this.headerIcon.texture
    this.headerIcon.scale.set(Math.min(iconSize / width, iconSize / height))
    this.addChild(this.bg, this.headerIcon, this.titleText, this.subtitleText, this.scroll, this.messageText)
  }

  public setMessage(text: string, color = COLOR.c70) {
    this.messageText.text = text
    this.messageText.style.fill = color
  }

  public refresh() {
    this.subtitleText.text = profile.ship.name
    this.rebuildRows()
    if (this.panelWidth > 0) this.layout(this.panelWidth, this.panelHeight)
  }

  private rebuildRows() {
    this.rows.length = 0
    this.inner.removeChildren().forEach(child => child.destroy({ children: true }))
    const stats = profile.stats
    for (const stat of UPGRADE_ORDER) {
      const level = profile.getUpgradeLevel(stat)
      const def = UPGRADES[stat]
      const maxed = level >= UPGRADE_STEPS
      const row = new UpgradeRow({
        icon: def.icon,
        valueText: formatStat(stat, stats[stat]),
        level,
        cost: profile.getUpgradeCost(stat),
        maxed,
        canBuy: profile.canUpgrade(stat),
        onBuy: () => this.onBuy(stat),
      })
      this.rows.push(row)
      this.inner.addChild(row)
    }
    this.scroll.scrollToTop()
  }

  public layout(width: number, height: number) {
    this.panelWidth = width
    this.panelHeight = height
    this.bg
      .clear()
      .roundRect(0, 0, width, height, 14)
      .fill({ color: COLOR.c10, alpha: 0.82 })
      .stroke({ width: 1, color: COLOR.c30, alpha: 0.9 })

    this.headerIcon.position.set(PAD + 10, 30)
    this.titleText.position.set(PAD + 28, 18)
    this.subtitleText.position.set(PAD, 52)
    this.messageText.position.set(PAD, height - FOOTER_HEIGHT * 0.5 - 6)

    const listWidth = width - PAD * 2
    const rowWidth = Math.max(1, listWidth - SCROLL_DMS.width - 8)
    const listHeight = Math.max(1, height - HEADER_HEIGHT - FOOTER_HEIGHT)
    this.scroll.position.set(PAD, HEADER_HEIGHT)
    this.rows.forEach((row, index) => {
      row.position.set(0, index * (ROW_HEIGHT + ROW_GAP))
      row.layout(rowWidth, ROW_HEIGHT)
    })
    const innerHeight = this.rows.length > 0 ? this.rows.length * ROW_HEIGHT + (this.rows.length - 1) * ROW_GAP : 0
    this.scroll.resize({
      outer: { width: listWidth, height: listHeight },
      inner: { width: rowWidth, height: innerHeight },
    })
  }
}

interface UpgradeRowOptions {
  icon: string
  valueText: string
  level: number
  cost: number
  maxed: boolean
  canBuy: boolean
  onBuy: () => void
}

class UpgradeRow extends Container {
  private readonly bg = new Graphics()
  private readonly bar = new Graphics()
  private readonly icon: Sprite
  private readonly value: ReturnType<typeof createLabel>
  private readonly button: Button
  private readonly level: number

  constructor(options: UpgradeRowOptions) {
    super()
    this.level = options.level
    this.icon = Sprite.from(options.icon)
    this.icon.anchor.set(0.5)
    this.icon.tint = COLOR.c80
    const { width, height } = this.icon.texture
    this.icon.scale.set(Math.min(ICON_SIZE / width, ICON_SIZE / height))
    this.value = createLabel(options.valueText, { size: 13, color: COLOR.orange80, weight: 'bold' })
    this.button = new Button({
      label: options.maxed ? 'MAX' : `+ ${formatCredits(options.cost)} cr`,
      width: BUTTON_WIDTH,
      height: BUTTON_HEIGHT,
      fontSize: 9,
      onClick: options.onBuy,
    })
    this.button.setEnabled(!options.maxed && options.canBuy)
    this.addChild(this.bg, this.bar, this.icon, this.value, this.button)
  }

  public layout(width: number, height: number) {
    this.bg
      .clear()
      .roundRect(0, 0, width, height, 10)
      .fill({ color: COLOR.c10, alpha: 0.9 })
      .stroke({ width: 1, color: COLOR.c20, alpha: 0.9 })

    this.icon.position.set(height >> 1, height >> 1)
    this.value.position.set(height, height >> 3)
    this.button.position.set(width - 14 - BUTTON_WIDTH * 0.5, height * 0.5)

    const barHeight = 8
    const gap = 3
    const barX = height
    const barY = (height >> 1) - (barHeight >> 1)
    const availableWidth = Math.max(40, width - 14 - height - BUTTON_WIDTH - 12)
    const barWidth = Math.max(40, availableWidth)
    const segmentWidth = (barWidth - (SEGMENTS - 1) * gap) / SEGMENTS
    this.bar.clear()
    for (let i = 0; i < SEGMENTS; i += 1) {
      const x = barX + i * (segmentWidth + gap)
      const filled = i < this.level
      this.bar.roundRect(x, barY, segmentWidth, barHeight, 2)
      if (filled) this.bar.fill({ color: COLOR.orange60, alpha: 0.95 })
      else this.bar.fill({ color: COLOR.c20, alpha: 0.95 }).stroke({ width: 1, color: COLOR.c40, alpha: 0.7 })
    }
  }
}
