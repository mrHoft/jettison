import { Application, Assets, Container } from 'pixi.js'

import { Renderer } from '~/renderer'
import { IconButton } from '~/ui/iconButton'
import { inject } from '~/utils/inject'

import type { ResolvedAsset } from '~/loader/types'
import { assetsIcons } from '~/loader/icons'

const assets = ([] as ResolvedAsset[]).concat(assetsIcons)
let initialized = false

const SCALE = 1

export default async function sampleIconButton({ app, nav }: { app: Application, nav?: HTMLElement }) {
  if (!initialized) {
    await Assets.load(assets)
    await inject(Renderer).init()
    initialized = true
  }
  const container = new Container()
  container.scale = SCALE

  const element = new IconButton({ alias: 'icon.ship', label: 'ship', onClick: () => {/* do nothing */ } })
  container.addChild(element)

  container.position.set(app.screen.width * 0.5, app.screen.height * 0.5)
  app.stage.addChild(container)

  const destroy = () => {
    container.destroy({ context: true, children: true })
    nav?.replaceChildren()
  }

  return destroy
}
