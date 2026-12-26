import type { ShipBody } from '~/game/flight'
import type { SpaceLocation } from '~/game/locations'
import { PROPS } from '~/game/props'
import { clamp } from '~/utils/math'

export type LandingPhase = 'idle' | 'docking' | 'launching' | 'recovering'
export type LandingEvent = 'none' | 'docked' | 'launched'

const {
  dockOffsetX,
  dockOffsetY,
  launchOffsetX,
  launchOffsetY,
  travelSpeed,
  minDuration,
  maxDuration,
  dockedScale,
  cancelDuration,
} = PROPS.landing

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
}

/**
 * Animated ship approach to a station/planet and launch back into space.
 * Ship offsets and velocity are expressed relative to the moving target so the
 * animation stays in sync with its orbit.
 */
export class LandingSystem {
  private phase: LandingPhase = 'idle'
  private location: SpaceLocation | null = null
  private elapsed = 0
  private duration = 0
  private fromX = 0
  private fromY = 0
  private toX = 0
  private toY = 0
  private fromScale = 1
  private toScale = 1
  private scale = 1
  private lastWorldX = 0
  private lastWorldY = 0
  private recoveringFrom = 1
  private recoverElapsed = 0

  public get active(): boolean {
    return this.phase === 'docking' || this.phase === 'launching'
  }

  public get phaseName(): LandingPhase {
    return this.phase
  }

  public get target(): SpaceLocation | null {
    return this.location
  }

  public get scaleFactor(): number {
    return this.scale
  }

  /** Begins moving the ship from its current position to the body's side dock point. */
  public startDocking(body: ShipBody, location: SpaceLocation): boolean {
    if (this.active) return false
    this.location = location
    this.phase = 'docking'
    this.fromX = body.x - location.x
    this.fromY = body.y - location.y
    this.toX = location.bodyRadius * dockOffsetX
    this.toY = location.bodyRadius * dockOffsetY
    this.fromScale = this.scale
    this.toScale = dockedScale
    this.begin(body)
    return true
  }

  /** Begins moving the ship from the side dock point out into open space. */
  public startLaunch(body: ShipBody, location: SpaceLocation): boolean {
    if (this.active) return false
    this.location = location
    this.phase = 'launching'
    this.fromX = location.bodyRadius * dockOffsetX
    this.fromY = location.bodyRadius * dockOffsetY
    this.toX = location.bodyRadius * launchOffsetX
    this.toY = location.bodyRadius * launchOffsetY
    this.fromScale = dockedScale
    this.toScale = 1
    this.scale = dockedScale
    body.angle = Math.PI / 4
    body.x = location.x + this.fromX
    body.y = location.y + this.fromY
    this.begin(body)
    return true
  }

  /** Aborts an active dock/launch and transitions the ship scale back to normal. */
  public cancel(): boolean {
    if (!this.active) return false
    this.phase = 'recovering'
    this.recoveringFrom = this.scale
    this.recoverElapsed = 0
    this.location = null
    return true
  }

  public update(deltaSeconds: number, body: ShipBody): LandingEvent {
    if (this.phase === 'recovering') {
      this.recoverElapsed += deltaSeconds
      const t = clamp(this.recoverElapsed / cancelDuration, 0, 1)
      this.scale = this.recoveringFrom + (1 - this.recoveringFrom) * smoothstep(t)
      if (t >= 1) {
        this.scale = 1
        this.phase = 'idle'
      }
      return 'none'
    }
    if (this.phase === 'idle') return 'none'
    const location = this.location
    if (!location) {
      this.phase = 'idle'
      return 'none'
    }

    this.elapsed += deltaSeconds
    const t = clamp(this.elapsed / this.duration, 0, 1)
    const eased = smoothstep(t)
    const offsetX = this.fromX + (this.toX - this.fromX) * eased
    const offsetY = this.fromY + (this.toY - this.fromY) * eased
    const worldX = location.x + offsetX
    const worldY = location.y + offsetY
    const step = deltaSeconds > 0 ? 1 / deltaSeconds : 0
    body.vx = (worldX - this.lastWorldX) * step
    body.vy = (worldY - this.lastWorldY) * step
    body.x = worldX
    body.y = worldY
    this.lastWorldX = worldX
    this.lastWorldY = worldY
    this.scale = this.fromScale + (this.toScale - this.fromScale) * eased

    if (t < 1) return 'none'
    if (this.phase === 'docking') {
      this.phase = 'idle'
      return 'docked'
    }
    this.scale = 1
    this.phase = 'idle'
    return 'launched'
  }

  private begin(body: ShipBody) {
    const dx = this.toX - this.fromX
    const dy = this.toY - this.fromY
    const distance = Math.hypot(dx, dy)
    this.duration = clamp(distance / travelSpeed, minDuration, maxDuration)
    this.elapsed = 0
    this.lastWorldX = body.x
    this.lastWorldY = body.y
  }
}
