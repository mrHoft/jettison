import { Container, Graphics } from 'pixi.js'

import { PROPS } from '~/game/props'
import { Random } from '~/utils/random'

const { dotCount, parallaxFactor } = PROPS.starfield

interface StarDot {
  x: number
  y: number
  size: number
  alpha: number
}

/** Seeded parallax starfield: dot stars that drift slowly opposite the ship's flight. */
export class DeepStarfield extends Container {
  private readonly dots = new Graphics()
  private readonly stars: StarDot[] = []
  private tileWidth = 0
  private tileHeight = 0

  constructor() {
    super()
    this.addChild(this.dots)
  }

  public layout(width: number, height: number, seed = 0x5eed) {
    this.tileWidth = width
    this.tileHeight = height
    this.stars.length = 0
    this.dots.clear()
    this.dots.position.set(0, 0)
    if (width <= 0 || height <= 0) return

    const rng = new Random(seed ^ 0x57a25)
    for (let i = 0; i < dotCount; i += 1) {
      this.stars.push({
        x: rng.range(0, width),
        y: rng.range(0, height),
        size: rng.next() < 0.85 ? 1 : 2,
        alpha: 0.25 + rng.next() * 0.65,
      })
    }

    // Draw 3x3 tiled copies so parallax offsets wrap seamlessly.
    for (let ty = -1; ty <= 1; ty += 1) {
      for (let tx = -1; tx <= 1; tx += 1) {
        const offsetX = tx * width
        const offsetY = ty * height
        for (const star of this.stars) {
          this.dots
            .circle(star.x + offsetX, star.y + offsetY, star.size)
            .fill({ color: 0xd4e8ec, alpha: star.alpha })
        }
      }
    }
  }

  /** Shifts the background slowly opposite the ship's world position. */
  public parallax(shipX: number, shipY: number) {
    if (this.tileWidth <= 0 || this.tileHeight <= 0) return
    this.dots.position.set(
      wrap(-shipX * parallaxFactor, this.tileWidth),
      wrap(-shipY * parallaxFactor, this.tileHeight),
    )
  }
}

function wrap(value: number, span: number): number {
  const wrapped = value % span
  return wrapped < 0 ? wrapped + span : wrapped
}
