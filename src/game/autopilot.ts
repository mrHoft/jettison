import { clamp } from '~/utils/math'
import type { FlightControls, ShipBody } from '~/game/flight'
import type { SpaceLocation } from '~/game/locations'

const TURN_GAIN = 2.6
const CRUISE_SPEED = 230
const ARRIVE_FACTOR = 0.75
const BRAKE_DISTANCE_FACTOR = 0.45
const FACING_THRESHOLD = 0.6
const VELOCITY_DEADBAND = 1
const FULL_THRUST_ERROR = 40
const FULL_STEER_ERROR = 8
const BRAKE_MIN_SPEED = 20
const BRAKE_FULL_ERROR = 80

/** Steers the ship toward a moving target and matches its velocity on arrival. */
export class Autopilot {
  public target: SpaceLocation | null = null
  public arrived = false

  public get active(): boolean {
    return this.target !== null
  }

  public engage(target: SpaceLocation) {
    this.target = target
    this.arrived = false
  }

  public cancel() {
    this.target = null
    this.arrived = false
  }

  /** Returns flight controls for the autopilot, or neutral controls when idle. */
  public update(body: ShipBody): FlightControls {
    const controls: FlightControls = { thrust: 0, brake: 0, turn: 0 }
    const target = this.target
    if (!target) return controls

    const dx = target.x - body.x
    const dy = target.y - body.y
    const distance = Math.hypot(dx, dy)
    const arriveDistance = target.triggerRadius * ARRIVE_FACTOR
    if (distance <= arriveDistance) {
      this.arrived = true
      controls.brake = body.speed > 1 ? 1 : 0
      return controls
    }

    const bearing = Math.atan2(dx, -dy)
    const bearingX = Math.sin(bearing)
    const bearingY = -Math.cos(bearing)

    // Target orbital velocity (derivative of its circular orbit position).
    const targetVx = -Math.sin(target.orbitAngle) * target.orbitRadius * target.orbitSpeed
    const targetVy = Math.cos(target.orbitAngle) * target.orbitRadius * target.orbitSpeed

    const remaining = Math.max(0, distance - arriveDistance)
    const stopping = Math.sqrt(2 * body.stats.brake * remaining * BRAKE_DISTANCE_FACTOR)
    const desiredSpeed = stopping < CRUISE_SPEED ? stopping : CRUISE_SPEED

    // Desired velocity closes on the target along the bearing and matches its orbit near arrival.
    const desiredVx = bearingX * desiredSpeed + targetVx
    const desiredVy = bearingY * desiredSpeed + targetVy
    const errorVx = desiredVx - body.vx
    const errorVy = desiredVy - body.vy
    const errorSpeed = Math.hypot(errorVx, errorVy)

    if (errorSpeed <= VELOCITY_DEADBAND) return controls

    const desiredAngle = Math.atan2(errorVx, -errorVy)
    let diff = desiredAngle - body.angle
    diff = Math.atan2(Math.sin(diff), Math.cos(diff))
    // Fade steering and thrust smoothly to zero as the velocity error vanishes
    // so controls do not chatter between frames.
    const steerWeight = clamp(errorSpeed / FULL_STEER_ERROR, 0, 1)
    controls.turn = clamp(diff * TURN_GAIN, -1, 1) * steerWeight

    const alignment = clamp((FACING_THRESHOLD - Math.abs(diff)) / FACING_THRESHOLD, 0, 1)
    controls.thrust = clamp(errorSpeed / FULL_THRUST_ERROR, 0, 1) * alignment

    const opposing = errorVx * body.vx + errorVy * body.vy
    if (opposing < 0 && body.speed > BRAKE_MIN_SPEED) {
      controls.brake = clamp(-opposing / (BRAKE_FULL_ERROR * body.speed), 0, 1)
    }
    return controls
  }
}
