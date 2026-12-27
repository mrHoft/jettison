import { Container } from 'pixi.js'

import { profile } from '~/game/profile'
import { COLOR } from '~/ui/const'
import { formatCredits } from '~/ui/format'
import { IconButton } from '~/ui/iconButton'
import { createLabel } from '~/ui/label'

export type HangarPanelId = 'cargo' | 'ships' | 'units' | 'modules' | 'upgrades'

export interface HangarMenuCallbacks {
  onSelect: (id: HangarPanelId) => void
  onRepair: () => void
  onRefuel: () => void
}

const PROPS = {
  button: {
    size: 86,
    gap: 10,
  },
  label: {
    size: 10,
    letterSpacing: 1,
    gap: 6,
  },
  top: 150,
}

/** Hangar left menu column: panel tabs plus repair and fuel services. */
export class HangarMenu extends Container {
  private readonly cargoButton: IconButton
  private readonly shipButton: IconButton
  private readonly unitButton: IconButton
  private readonly moduleButton: IconButton
  private readonly upgradeButton: IconButton
  private readonly repairButton: IconButton
  private readonly fuelButton: IconButton
  private readonly buttons: IconButton[]

  constructor(callbacks: HangarMenuCallbacks) {
    super()
    const { size } = PROPS.button
    this.cargoButton = new IconButton({ alias: 'icon.cargo', label: 'Cargo', size, onClick: () => callbacks.onSelect('cargo') })
    this.shipButton = new IconButton({ alias: 'icon.ship', label: 'Ships', size, onClick: () => callbacks.onSelect('ships') })
    this.unitButton = new IconButton({ alias: 'icon.unit', label: 'Units', size, onClick: () => callbacks.onSelect('units') })
    this.moduleButton = new IconButton({ alias: 'icon.module', label: 'Modules', size, onClick: () => callbacks.onSelect('modules') })
    this.upgradeButton = new IconButton({ alias: 'icon.upgrade', label: 'Upgrades', size, onClick: () => callbacks.onSelect('upgrades') })
    this.repairButton = new IconButton({ alias: 'icon.repair', label: 'Repair', size, onClick: () => callbacks.onRepair() })
    this.fuelButton = new IconButton({ alias: 'icon.fuel', label: 'Fuel', size, onClick: () => callbacks.onRefuel() })
    this.buttons = [
      this.cargoButton,
      this.shipButton,
      this.unitButton,
      this.moduleButton,
      this.upgradeButton,
      this.repairButton,
      this.fuelButton,
    ]
    this.addChild(...this.buttons)
  }

  public setSelected(id: HangarPanelId | null) {
    this.cargoButton.setActive(id === 'cargo')
    this.shipButton.setActive(id === 'ships')
    this.unitButton.setActive(id === 'units')
    this.moduleButton.setActive(id === 'modules')
    this.upgradeButton.setActive(id === 'upgrades')
  }

  public refresh() {
    const repairCost = profile.repairCost
    const refuelCost = profile.refuelCost
    this.cargoButton.setLabel(this.buttonLabel('Cargo', `${profile.cargo.used}/${profile.cargo.capacity}`))
    this.repairButton.setLabel(this.buttonLabel('Repair', `${formatCredits(repairCost)} cr`))
    this.fuelButton.setLabel(this.buttonLabel('Fuel', `${formatCredits(refuelCost)} cr`))
    this.repairButton.setEnabled(repairCost > 0 && profile.canAfford(repairCost))
    this.fuelButton.setEnabled(refuelCost > 0 && profile.canAfford(refuelCost))
  }

  /** Places the column at the left edge, scaling it down to fit above the bottom line. */
  public layout(left: number, height: number, bottom: number) {
    const { size, gap } = PROPS.button
    const menuHeight = this.buttons.length * size + (this.buttons.length - 1) * gap
    const menuTop = Math.max(PROPS.top, (height - menuHeight) / 2)
    const available = height - menuTop - bottom
    const scale = Math.min(1, Math.max(0, available / menuHeight))
    this.scale.set(scale)
    this.position.set(left + (size * scale) / 2, menuTop + (size * scale) / 2)
    this.buttons.forEach((button, index) => { button.position.set(0, index * (size + gap)) })
  }

  private buttonLabel(title: string, value: string): Container {
    const { size, letterSpacing, gap } = PROPS.label
    const container = new Container()
    const label = createLabel(title.toUpperCase(), { size, color: COLOR.ice, letterSpacing, weight: 'bold' })
    const valueLabel = createLabel(value, { size, color: COLOR.orange80, weight: 'bold' })
    label.anchor.set(0, 0.5)
    valueLabel.anchor.set(0, 0.5)
    const total = label.width + gap + valueLabel.width
    const left = -(total * 0.5)
    label.position.set(left, 0)
    valueLabel.position.set(left + label.width + gap, 0)
    container.addChild(label, valueLabel)
    return container
  }
}
