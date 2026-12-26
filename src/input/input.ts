import { clamp } from '~/utils/math'

/** Per-frame flight controls. Axes are normalized to 0..1 (thrust/brake) or -1..1 (turn). */
export interface ControlState {
  thrust: number
  brake: number
  turn: number
  action: boolean
  keyAction: boolean
  pointerAction: boolean
}

/** Minimum pointer distance from the ship before its direction is used. */
const POINTER_DEADZONE = 10
/** Turn-ignore cone angles: ahead is a half-angle, behind is a full opening angle. */
const TURN_IGNORE: Record<'ahead' | 'behind', number> = {
  ahead: Math.PI * 0.05,
  behind: Math.PI * 0.5,
}
/** Thrust/brake engages when the pointer is farther than this many ship sizes. */
const THRUST_DISTANCE = 0.5

const THRUST_KEYS = new Set(['KeyW', 'ArrowUp'])
const BRAKE_KEYS = new Set(['KeyS', 'ArrowDown'])
const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft'])
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight'])
const ACTION_KEYS = new Set(['Space'])
const PREVENT_KEYS = new Set([...THRUST_KEYS, ...BRAKE_KEYS, ...LEFT_KEYS, ...RIGHT_KEYS, ...ACTION_KEYS])

/** Keyboard + held-pointer input. Only reads when enabled by the active screen. */
class InputService {
  private readonly keys = new Set<string>()
  private enabled = false
  private attached = false
  private canvas: HTMLCanvasElement | null = null
  private pointerId: number | null = null
  private pointerX = 0
  private pointerY = 0
  private activity = false

  public attach(canvas: HTMLCanvasElement) {
    if (this.attached) return
    this.attached = true
    this.canvas = canvas

    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.reset)
    canvas.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('pointermove', this.onPointerMove)
    window.addEventListener('pointerup', this.onPointerUp)
    window.addEventListener('pointercancel', this.onPointerUp)
  }

  public setEnabled(enabled: boolean) {
    if (this.enabled === enabled) return
    this.enabled = enabled
    if (!enabled) this.reset()
  }

  public reset = () => {
    this.keys.clear()
    this.pointerId = null
    this.activity = false
  }

  /** Returns true once after any fresh key or pointer press. */
  public consumeActivity(): boolean {
    const active = this.activity
    this.activity = false
    return active
  }

  /** Discards pending input activity, e.g. the press that started an animation. */
  public clearActivity() {
    this.activity = false
  }

  /**
   * Reads controls. A held pointer sets a direction relative to the ship's
   * screen position: pointing ahead engages thrust, pointing behind engages
   * brake, and pointing to either side turns the ship toward it. Holding the
   * pointer also activates extractors.
   */
  public read(shipAngle = 0, shipX = 0, shipY = 0, shipSize = 100): ControlState {
    if (!this.enabled) {
      return {
        thrust: 0,
        brake: 0,
        turn: 0,
        action: false,
        keyAction: false,
        pointerAction: false,
      }
    }

    let thrust = 0
    let brake = 0
    let turn = 0
    let keyAction = false
    let pointerAction = false

    for (const key of this.keys) {
      if (THRUST_KEYS.has(key)) thrust = 1
      if (BRAKE_KEYS.has(key)) brake = 1
      if (LEFT_KEYS.has(key)) turn -= 1
      if (RIGHT_KEYS.has(key)) turn += 1
      if (ACTION_KEYS.has(key)) keyAction = true
    }

    if (this.pointerId !== null) {
      const dx = this.pointerX - shipX
      const dy = this.pointerY - shipY
      const distance = Math.hypot(dx, dy)

      if (distance > POINTER_DEADZONE) {
        const cos = Math.cos(shipAngle)
        const sin = Math.sin(shipAngle)
        // Project the pointer direction onto the ship's nose and right-side axes.
        const forward = dx * sin - dy * cos
        const side = dx * cos + dy * sin
        const delta = Math.atan2(side, forward)
        const absDelta = Math.abs(delta)
        const ahead = absDelta <= TURN_IGNORE.ahead
        const behind = absDelta >= Math.PI - TURN_IGNORE.behind * 0.5

        if (!ahead && !behind) {
          turn = clamp(turn + (delta > 0 ? 1 : -1), -1, 1)
        } else if (distance > shipSize * THRUST_DISTANCE) {
          if (ahead) {
            thrust = 1
          } else {
            brake = 1
          }
        }
      }
      pointerAction = true
    }

    return {
      thrust,
      brake,
      turn: clamp(turn, -1, 1),
      action: keyAction || pointerAction,
      keyAction,
      pointerAction,
    }
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (!this.enabled) return
    if (!event.repeat) this.activity = true
    if (!PREVENT_KEYS.has(event.code)) return
    event.preventDefault()
    this.keys.add(event.code)
  }

  private onKeyUp = (event: KeyboardEvent) => {
    if (!PREVENT_KEYS.has(event.code)) return
    this.keys.delete(event.code)
  }

  private onPointerDown = (event: PointerEvent) => {
    if (!this.enabled || this.pointerId !== null) return
    this.activity = true
    this.pointerId = event.pointerId
    this.updatePointer(event)
  }

  private onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== this.pointerId) return
    this.updatePointer(event)
  }

  private onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== this.pointerId) return
    this.pointerId = null
  }

  private updatePointer(event: PointerEvent) {
    const canvas = this.canvas
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    this.pointerX = event.clientX - rect.left
    this.pointerY = event.clientY - rect.top
  }
}

export const input = new InputService()
