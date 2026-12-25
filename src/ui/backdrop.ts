import { Container, Graphics, Sprite, Texture } from 'pixi.js'

import { COLOR } from '~/ui/const'

/** Scales a sprite so it covers the whole viewport (like CSS `object-fit: cover`). */
export function fitCover(sprite: Sprite, width: number, height: number) {
  const { width: textureWidth, height: textureHeight } = sprite.texture
  const scale = Math.max(width / textureWidth, height / textureHeight)
  sprite.scale.set(scale)
  sprite.position.set((width - textureWidth * scale) / 2, (height - textureHeight * scale) / 2)
}

/** Full-bleed image background with a dark tint for UI contrast. */
export class Backdrop extends Container {
  private readonly image: Sprite
  private readonly shade = new Graphics()
  private readonly dim: number

  constructor(alias: string, dim = 0.25) {
    super()
    this.dim = dim
    this.image = Sprite.from(alias)
    this.addChild(this.image, this.shade)
  }

  /** Swaps the background image; call `layout` afterwards to refit it. */
  public setTexture(alias: string) {
    this.image.texture = Texture.from(alias)
  }

  public layout(width: number, height: number) {
    fitCover(this.image, width, height)
    this.shade.clear().rect(0, 0, width, height).fill({ color: COLOR.c10, alpha: this.dim })
  }
}
