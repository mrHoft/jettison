import { Application, Assets, Container, Graphics, /* Spritesheet, Texture */ } from 'pixi.js'

import { COLOR } from '~/ui/const'
import { StatAtan, StatArc, FuelIndicator, BatteryIndicator, ValueIndicator, CargoGauge, UnitIndicator, type Indicator, type IndicatorConstructor } from '~/ui/indicator'

import type { ResolvedAsset } from '~/loader/types'
import { assetsIcons } from '~/loader/icons'
// import { spriteSheet } from '~/loader/spriteSheet'

const assets = ([] as ResolvedAsset[]).concat(assetsIcons)
let initialized = false

const indicator: Record<string, IndicatorConstructor> = {
  simple: ValueIndicator,
  arc: StatArc,
  atan: StatAtan,
  fuel: FuelIndicator,
  battery: BatteryIndicator,
  cargo: CargoGauge,
  unit: UnitIndicator,
}
const items = Object.keys(indicator)
const defaultItem = 'unit'
const SCALE = 2
/*
async function parseSpriteSheet() {
  const sheets = ['ships_set']
  for (const key of sheets) {
    const sheetData = spriteSheet[key]
    if (!Assets.cache.has(Object.keys(sheetData.frames)[0])) {
      const sheet = new Spritesheet(Texture.from(key), sheetData)
      await sheet.parse()
      for (const [key, texture] of Object.entries(sheet.textures)) {
        Assets.cache.set(key, texture)
      }
    }
  }
}
*/
export default async function sampleIndicator({ app, nav }: { app: Application, nav?: HTMLElement }) {
  if (!initialized) {
    await Assets.load(assets)
    // await parseSpriteSheet()
    initialized = true
  }
  const container = new Container()
  container.scale = SCALE

  let element: Indicator | undefined
  let rect: Graphics | undefined

  const draw = (item: string) => {
    container.removeChildren()
    element?.destroy({ context: true, children: true })
    element = new indicator[item]('icon.hull', COLOR.ice)
    rect?.destroy({ context: true })
    rect = new Graphics().rect(-element.dms.width >> 1, -element.dms.height >> 1, element.dms.width, element.dms.height).stroke(0x404040)
    container.addChild(rect, element)

    element.setValue(50, 100)
  }
  new Controls({ nav, handleClick: draw, items, defaultItem })

  draw(defaultItem)
  container.position.set(app.screen.width * 0.5, app.screen.height * 0.5)
  app.stage.addChild(container)

  const destroy = () => {
    container.destroy({ context: true, children: true })
    nav?.replaceChildren()
  }

  return destroy
}

class Controls {
  private btns: Record<string, HTMLElement> = {}
  private handleClick: (_key: string) => void

  constructor({ nav, handleClick, items, defaultItem }: { nav?: HTMLElement, handleClick: (_key: string) => void, items: string[], defaultItem?: string }) {
    this.handleClick = handleClick

    const container = document.createElement('div')

    const btns = items.map(key => {
      const button = document.createElement('button')
      button.innerText = key.replace('apparel.', '')
      button.addEventListener('click', () => {
        this.handleSelect(key)
        this.handleClick(key)
      })
      this.btns[key] = button
      return button
    })
    container.append(...btns)
    if (defaultItem) this.handleSelect(defaultItem)

    nav?.removeAttribute('style')
    nav?.replaceChildren(container)
  }

  private handleSelect = (key: string) => {
    Object.values(this.btns).forEach(btn => btn.removeAttribute('style'))
    Object.assign(this.btns[key].style, { backgroundColor: '#4a9eff', border: '2px solid #4a9eff', borderRadius: '2px' })
    this.btns[key].classList.add('styles.active')
    this.handleClick(key)
  }
}
