import { Container, Sprite, Texture } from 'pixi.js'

import { anchorToLocal, type EngineAnchor, type ShipScheme } from '~/data/ship.scheme'
import type { FlightControls } from '~/game/flight'
import { clamp } from '~/utils/math'

const JET_FRAME_NAMES = [
  'jet_stream_01', 'jet_stream_02', 'jet_stream_03', 'jet_stream_04',
  'jet_stream_05', 'jet_stream_06', 'jet_stream_07', 'jet_stream_08',
]

let jetFrames: Texture[] | null = null

function getJetFrames(): Texture[] {
  if (!jetFrames) jetFrames = JET_FRAME_NAMES.map(name => Texture.from(name))
  return jetFrames
}

interface Jet {
  sprite: Sprite
  widthScale: number
  phase: number
  anchorX: number
}

/**
 * Renders a ship hull with its engine jets. The view lives in ship-frame
 * coordinates (200x200), centered on the origin.
 */
export class ShipView extends Container {
  private readonly hull: Sprite
  private readonly mains: Jet[] = []
  private readonly sides: Jet[] = []
  private time = 0
  private tilt = 1

  constructor(shipId: string, scheme: ShipScheme) {
    super()
    const frames = getJetFrames()
    const frameWidth = frames[0].width || 40

    // Hull first so every jet stream renders on top of the ship
    this.hull = Sprite.from(shipId)
    this.hull.anchor.set(0.5)
    this.addChild(this.hull)

    const addJet = (anchor: EngineAnchor, side: boolean, index: number): Jet => {
      const sprite = Sprite.from(frames[0])
      sprite.anchor.set(0.5, 0)
      const local = anchorToLocal(anchor)
      sprite.position.set(local.x, local.y)
      sprite.rotation = side ? (anchor.x < 0.5 ? Math.PI / 4 : -Math.PI / 4) : 0
      const widthScale = anchor.w / frameWidth
      sprite.scale.set(widthScale)
      sprite.visible = false
      this.addChild(sprite)
      return { sprite, widthScale, phase: index * 1.7, anchorX: anchor.x }
    }

    scheme.engine.main.forEach((anchor, index) => this.mains.push(addJet(anchor, false, index)))
    scheme.engine.side.forEach((anchor, index) => this.sides.push(addJet(anchor, true, index)))
  }

  public update(deltaMS: number, controls: FlightControls) {
    this.time += deltaMS
    const frames = getJetFrames()
    const thrust = clamp(controls.thrust, 0, 1)
    const brake = clamp(controls.brake, 0, 1)
    const turn = clamp(controls.turn, -1, 1)

    // Bank/tilt the hull slightly while turning
    const targetTilt = 1 - Math.abs(turn) * 0.05
    this.tilt += (targetTilt - this.tilt) * Math.min(1, deltaMS / 90)
    this.hull.scale.set(this.tilt, 1)

    this.mains.forEach(jet => this.animateJet(jet, thrust, frames))
    this.sides.forEach(jet => {
      const isLeft = jet.anchorX < 0.5
      const turnStrength = isLeft ? Math.max(0, turn) : Math.max(0, -turn)
      this.animateJet(jet, Math.max(brake, turnStrength), frames)
    })
  }

  private animateJet(jet: Jet, strength: number, frames: Texture[]) {
    const active = strength > 0.05
    jet.sprite.visible = active
    if (!active) return

    const frameDuration = 70 - 35 * strength
    const frameIndex = Math.floor(this.time / frameDuration + jet.phase) % frames.length
    jet.sprite.texture = frames[frameIndex]
    jet.sprite.alpha = 0.55 + strength * 0.45
    jet.sprite.scale.set(jet.widthScale, jet.widthScale * (0.45 + strength * 0.85))
  }
}
