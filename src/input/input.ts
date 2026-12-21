import { clamp } from '../utils/math'

/** Per-frame flight controls. Axes are normalized to 0..1 (thrust/brake) or -1..1 (turn). */
export interface ControlState {
  thrust: number
  brake: number
  turn: number
  action: boolean
}

const DRAG_DEADZONE = 10
const DRAG_RANGE = 110

const THRUST_KEYS = new Set(['KeyW', 'ArrowUp'])
const BRAKE_KEYS = new Set(['KeyS', 'ArrowDown'])
const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft'])
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight'])
const ACTION_KEYS = new Set(['Space'])
const PREVENT_KEYS = new Set([...THRUST_KEYS, ...BRAKE_KEYS, ...LEFT_KEYS, ...RIGHT_KEYS, ...ACTION_KEYS])

/** Keyboard + pointer-drag input. Only reads when enabled by the active screen. */
class InputService {
  private readonly keys = new Set<string>()
  private enabled = false
  private attached = false
  private pointerId: number | null = null
  private startX = 0
  private startY = 0
  private currentX = 0
  private currentY = 0

  public attach(canvas: HTMLCanvasElement) {
    if (this.attached) return
    this.attached = true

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
  }

  public read(): ControlState {
    if (!this.enabled) return { thrust: 0, brake: 0, turn: 0, action: false }

    let thrust = 0
    let brake = 0
    let turn = 0
    let action = false

    for (const key of this.keys) {
      if (THRUST_KEYS.has(key)) thrust = 1
      if (BRAKE_KEYS.has(key)) brake = 1
      if (LEFT_KEYS.has(key)) turn -= 1
      if (RIGHT_KEYS.has(key)) turn += 1
      if (ACTION_KEYS.has(key)) action = true
    }

    if (this.pointerId !== null) {
      const dx = this.currentX - this.startX
      const dy = this.currentY - this.startY
      const distance = Math.hypot(dx, dy)

      if (distance > DRAG_DEADZONE) {
        const strength = clamp((distance - DRAG_DEADZONE) / DRAG_RANGE, 0, 1)
        if (Math.abs(dx) > Math.abs(dy)) {
          turn = clamp(turn + Math.sign(dx) * strength, -1, 1)
        } else if (dy < 0) {
          thrust = Math.max(thrust, strength)
        } else {
          brake = Math.max(brake, strength)
        }
      }
      action = true
    }

    return { thrust, brake, turn: clamp(turn, -1, 1), action }
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (!this.enabled || !PREVENT_KEYS.has(event.code)) return
    event.preventDefault()
    this.keys.add(event.code)
  }

  private onKeyUp = (event: KeyboardEvent) => {
    if (!PREVENT_KEYS.has(event.code)) return
    this.keys.delete(event.code)
  }

  private onPointerDown = (event: PointerEvent) => {
    if (!this.enabled || this.pointerId !== null) return
    this.pointerId = event.pointerId
    this.startX = event.clientX
    this.startY = event.clientY
    this.currentX = event.clientX
    this.currentY = event.clientY
  }

  private onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== this.pointerId) return
    this.currentX = event.clientX
    this.currentY = event.clientY
  }

  private onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== this.pointerId) return
    this.pointerId = null
  }
}

export const input = new InputService()
