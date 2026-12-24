import { Container } from 'pixi.js'

import { unitIcon } from '~/data/units'
import { UnitIndicator } from '~/ui/indicator/unit'

const PROPS = {
  gap: 8
}

/** Right-side column of unit slot indicators, including empty slots. */
export class UnitStats extends Container {
  public readonly unit: UnitIndicator[] = []
  public readonly dms = { width: 0, height: 0 }

  constructor() {
    super()
  }

  public setUnits(ids: readonly (string | null)[]) {
    while (this.unit.length < ids.length) {
      const indicator = new UnitIndicator()
      this.unit.push(indicator)
      this.addChild(indicator)
    }
    while (this.unit.length > ids.length) {
      const indicator = this.unit.pop()
      if (!indicator) break
      this.removeChild(indicator)
      indicator.destroy({ children: true })
    }
    for (let i = 0; i < this.unit.length; i += 1) {
      this.unit[i].setIcon(unitIcon(ids[i]))
    }
    this.reposition()
  }

  public layout(maxHeight = 0) {
    const scale = maxHeight > 0 && maxHeight < this.dms.height ? maxHeight / this.dms.height : 1
    this.scale.set(scale)
  }

  private reposition() {
    const count = this.unit.length
    const size = count > 0 ? this.unit[0].dms.width : 0
    const height = count > 0 ? count * size + (count - 1) * PROPS.gap : 0
    this.dms.width = size
    this.dms.height = height
    let y = -height * 0.5 + size * 0.5
    for (const indicator of this.unit) {
      indicator.position.set(0, y)
      y += size + PROPS.gap
    }
  }
}
