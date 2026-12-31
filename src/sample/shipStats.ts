import { Application, Assets, Container, Graphics } from 'pixi.js'

import { ShipStats } from '~/ui/shipStats'

import type { ResolvedAsset } from '~/loader/types'
import { assetsIcons } from '~/loader/icons'

const assets = ([] as ResolvedAsset[]).concat(assetsIcons)
let initialized = false

const SCALE = 1

export default async function sampleShipStats({ app, nav }: { app: Application, nav?: HTMLElement }) {
  if (!initialized) {
    await Assets.load(assets)
    initialized = true
  }
  const container = new Container()
  container.scale = SCALE

  const element = new ShipStats()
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
