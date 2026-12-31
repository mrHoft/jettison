import { Application, Assets, Container, Sprite, Graphics, Spritesheet, Texture } from 'pixi.js'

import { Controls } from '~/sample/ui/controls'
import { spriteSheet } from '~/loader/spriteSheet'

const assets = [
  { alias: 'ships_set', src: '/assets/ships_set.png' },
]
let initialized = false

const items = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
const defaultItem = items[0]
const SCALE = 2
const SIZE = 200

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

export default async function sampleShip({ app, nav }: { app: Application, nav?: HTMLElement }) {
  if (!initialized) {
    await Assets.load(assets)
    await parseSpriteSheet()
    initialized = true
  }
  const container = new Container()
  container.scale = SCALE

  const rect = new Graphics().rect(0, 0, SIZE, SIZE)
  const step = SIZE / 10
  for (let i = 1; i < 10; i += 1) {
    rect.moveTo(i * step, 0).lineTo(i * step, SIZE)
    rect.moveTo(0, i * step).lineTo(SIZE, i * step)
  }
  rect.stroke(0x808080)
  rect.zIndex = 2
  container.addChild(rect)

  let element: Sprite | undefined

  const draw = (item: string) => {
    if (element) {
      container.removeChild(element)
      element.destroy()
    }
    element = Sprite.from(`ship${item}`)
    container.addChild(element)
  }
  new Controls({ nav, handleClick: draw, items, defaultItem })

  draw(defaultItem)
  container.position.set(app.screen.width * 0.5 - SIZE * SCALE * 0.5, app.screen.height * 0.5 - SIZE * SCALE * 0.5)
  app.stage.addChild(container)

  const destroy = () => {
    container.destroy({ context: true, children: true })
    nav?.replaceChildren()
  }

  return destroy
}
