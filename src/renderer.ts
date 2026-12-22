import { Application, Container, Sprite, Graphics, Assets, Texture, RenderTexture, BlurFilter, type TextureSourceLike, type ContainerChild } from 'pixi.js'
import { nextFrame } from './utils/frame'
import { OutlineFilter } from './utils/outline'
import { SHIPS } from './data/ship.scheme'

const originalAssetsGet = Assets.get.bind(Assets)
Assets.get = function <T = unknown>(keys: string | string[]): T | Record<string, T> {
  if (Array.isArray(keys)) {
    const result: Record<string, T> = {}
    for (const key of keys) {
      result[key] = originalAssetsGet(key) || originalAssetsGet('dummy_asset')
    }
    return result
  }
  return Assets.cache.has(keys) ? originalAssetsGet(keys) : originalAssetsGet('dummy_asset')
}

const originalSpriteFrom = Sprite.from.bind(Sprite)
Sprite.from = function (source: Texture | TextureSourceLike, skipCache?: boolean): Sprite {
  if (typeof source === 'string') {
    return Assets.cache.has(source) ? originalSpriteFrom(source, skipCache) : originalSpriteFrom('dummy_asset')
  }
  return originalSpriteFrom(source, skipCache)
}

const originalTextureFrom = Texture.from.bind(Texture)
Texture.from = function (id: TextureSourceLike, skipCache?: boolean): Texture {
  if (typeof id === 'string') {
    return Assets.cache.has(id) ? originalTextureFrom(id, skipCache) : originalTextureFrom('dummy_texture')
  }
  return originalTextureFrom(id, skipCache)
}

const s = 100, c = s / 4
const renderDummy: Record<string, () => Graphics | Container | Sprite> = {
  'pixel': () => new Graphics().rect(0, 0, 1, 1).fill(0xffffff),
  'dummy_asset': () => new Graphics().rect(0, 0, s, s).fill(0x303030).rect(c, 0, c, c).rect(c * 3, 0, c, c).rect(0, c, c, c).rect(c * 2, c, c, c).rect(c, c * 2, c, c).rect(c * 3, c * 2, c, c).rect(0, c * 3, c, c).rect(c * 2, c * 3, c, c).fill(0x404040).rect(1, 1, s - 1, s - 1).stroke({ width: 2, color: 0x000000 }),
  'dummy_texture': () => new Graphics().rect(0, 0, s, s).fill(0x303030).rect(c, 0, c, c).rect(c * 3, 0, c, c).rect(0, c, c, c).rect(c * 2, c, c, c).rect(c, c * 2, c, c).rect(c * 3, c * 2, c, c).rect(0, c * 3, c, c).rect(c * 2, c * 3, c, c).fill(0x404040),
}

export class Renderer {
  private app: Application
  private cached = new Set<string>()
  public readonly generateTexture: (_options: Container<ContainerChild>) => Texture
  get appRenderer() { return this.app.renderer }

  constructor({ app }: { app: Application }) {
    this.app = app
    this.generateTexture = this.app.renderer.generateTexture.bind(this.app.renderer)
  }

  public init = async (onProgress?: (progress: number, step: number, total: number) => void) => {
    const steps: (() => void)[] = [
      () => this.renderAssets(renderDummy),
      () => this.renderBlurredTextures(),
      ...Object.keys(SHIPS).map(key => () => this.renderSketch(key))
    ]

    onProgress?.(0, 0, steps.length)
    for (let i = 0; i < steps.length; i += 1) {
      steps[i]()
      onProgress?.((i + 1) / steps.length, i + 1, steps.length)
      await nextFrame()
    }
  }

  private renderAssets(renderFunc: Record<string, () => Graphics | Container | Sprite>) {
    const temp = new Container()
    Object.keys(renderFunc).forEach(key => {
      if (!Assets.cache.has(key)) {
        const graph = renderFunc[key]()
        if (graph instanceof Container) {
          Assets.cache.set(key, this.generateTexture(graph))
        } else {
          temp.removeChildren()
          temp.addChild(graph)
          const texture = this.generateTexture(temp)
          Assets.cache.set(key, texture)
        }
        graph.destroy({ context: true })
        this.cached.add(key)
      }
    })
    temp.destroy()
  }

  private renderBlurredTextures() {
    if (Assets.cache.has('blur_rect')) return

    const size = 128
    const container = new Container()
    const rect = new Graphics().rect(0, 0, size, size).fill(0xffffff)
    rect.filters = [new BlurFilter({ strength: 28 })]
    container.addChild(rect)
    const rectTexture = RenderTexture.create({ width: size, height: size })
    this.app.renderer.render({
      container,
      target: rectTexture,
      clear: true
    })
    Assets.cache.set('blur_rect', rectTexture)
    container.removeChild(rect)
    rect.destroy({ context: true })

    const circle = new Graphics().circle(size / 2, size / 2, size / 2).fill(0xffffff)
    circle.filters = [new BlurFilter({ strength: 28 })]
    container.addChild(circle)
    const rect1Texture = RenderTexture.create({ width: size, height: size })
    this.app.renderer.render({
      container,
      target: rect1Texture,
      clear: true
    })
    Assets.cache.set('blur_rect_rounded', rect1Texture)

    const mask = new Graphics().circle(size / 2, size / 2, size / 2).fill(0xffffff)
    container.mask = mask
    const circleTexture = RenderTexture.create({ width: size, height: size })
    this.app.renderer.render({
      container,
      target: circleTexture,
      clear: true
    })
    Assets.cache.set('blur_circle', circleTexture)

    circle.destroy({ context: true })
    mask.destroy({ context: true })
    container.destroy()
  }

  private renderSketch(name: string) {
    if (Assets.cache.has(`${name}_sketch`)) return

    const size = 200
    const container = new Container()
    container.filters = [new OutlineFilter()]
    const texture = RenderTexture.create({ width: size, height: size })
    const sprite = Sprite.from(name)
    container.addChild(sprite)
    this.app.renderer.render({ container, target: texture, clear: true })
    Assets.cache.set(`${name}_sketch`, texture)
    texture.destroy()
    container.destroy({ children: true })
  }

  public make(name: string, sprite: Container | Sprite) {
    const texture = this.app.renderer.generateTexture({
      target: sprite,
      // resolution: 2,
      clearColor: 0x000000,
      antialias: false
    })
    Assets.cache.set(name, texture)
    this.cached.add(name)

    return texture
  }

  public clear() {
    for (const name of this.cached) Assets.cache.remove(name)
    this.cached.clear()
  }
}
