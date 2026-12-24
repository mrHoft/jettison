import { Application, Assets, Container, Graphics } from 'pixi.js'

import { ShipHud, type ShipHudValues } from '~/ui/shipHud'

import type { ResolvedAsset } from '~/loader/types'
import { assetsIcons } from '~/loader/icons'

const assets = ([] as ResolvedAsset[]).concat(assetsIcons)
let initialized = false

const SCALE = 1

export default async function sampleShipHud({ app, nav }: { app: Application, nav?: HTMLElement }) {
  if (!initialized) {
    await Assets.load(assets)
    initialized = true
  }
  const container = new Container()
  container.scale = SCALE

  const values: ShipHudValues = {
    speed: 50,
    speedMax: 100,
    fuel: 50,
    fuelMax: 100,
    hull: 50,
    hullMax: 100,
    energy: 50,
    energyMax: 100
  }

  const element = new ShipHud()
  element.setValues(values)
  const rect = new Graphics().rect(-element.dms.width >> 1, -element.dms.height >> 1, element.dms.width, element.dms.height).stroke(0x404040)
  container.addChild(rect, element)

  container.position.set(app.screen.width * 0.5, app.screen.height * 0.5)
  app.stage.addChild(container)

  const destroy = () => {
    container.destroy({ context: true, children: true })
    nav?.replaceChildren()
  }

  return destroy
}
