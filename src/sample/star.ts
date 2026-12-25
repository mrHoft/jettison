import { Application, Assets, Container, Spritesheet, Texture } from 'pixi.js'

import { Controls } from '~/sample/ui/controls'
import { SystemStar } from '~/game/obj/star'

import type { ResolvedAsset } from '~/loader/types'
import { spriteSheet } from '~/loader/spriteSheet'

const assets = ([
  { alias: 'star1_set', src: '/assets/star1_set.png' },
  { alias: 'star2_set', src: '/assets/star2_set.png' }
] as ResolvedAsset[]).concat()
let initialized = false


const items = ['star1', 'star2', 'star3']
const defaultItem = items[0]
const SCALE = 1

async function parseSpriteSheet() {
  const sheets = ['star1_set', 'star2_set', 'star3_set']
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

export default async function sampleSystemStar({ app, nav }: { app: Application, nav?: HTMLElement }) {
  if (!initialized) {
    await Assets.load(assets)
    await parseSpriteSheet()
    initialized = true
  }
  const container = new Container()
  container.scale = SCALE

  let element: SystemStar | undefined

  const draw = (item: string) => {
    container.removeChildren()
    element?.destroy()
    element = new SystemStar(item, 100)
    container.addChild(element)

    element.start()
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
