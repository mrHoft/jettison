import type { Unit } from '~/data/types'
import type { AsteroidField } from '~/game/asteroidField'
import type { PlayerShip } from '~/game/player'

/** Collision tuning shared by ship-vs-asteroid resolution. */
export const COLLISION_TUNING = {
  /** Impacts slower than this (px/s) do not damage the hull. */
  minImpactSpeed: 30,
  /** Hull damage per px/s above the minimum impact speed. */
  damagePerSpeed: 0.45,
  /** Relative impact speed (px/s) that also tears off units on the hit side. */
  destroyImpactSpeed: 180,
  /** Fraction of normal velocity reflected back into the ship. */
  restitution: 0.45,
  /** Fraction of the bounce impulse transferred to the asteroid. */
  asteroidPush: 0.15,
  /** Asteroid sprite radius is slightly larger than its solid hull. */
  asteroidRadiusFactor: 0.85,
}

export interface CollisionResult {
  impactSpeed: number
  damage: number
  destroyedUnits: Unit[]
}

/** Resolves overlap and damage for every asteroid currently touching the ship. */
export function resolveShipAsteroidCollisions(ship: PlayerShip, field: AsteroidField): CollisionResult[] {
  const results: CollisionResult[] = []
  const body = ship.body
  const shipRadius = ship.collisionRadius

  for (const asteroid of field.asteroids) {
    if (asteroid.depleted) continue

    const dx = body.x - asteroid.x
    const dy = body.y - asteroid.y
    const minDistance = asteroid.radius * COLLISION_TUNING.asteroidRadiusFactor + shipRadius
    const distanceSq = dx * dx + dy * dy
    if (distanceSq >= minDistance * minDistance) continue

    const distance = Math.sqrt(distanceSq)
    const nx = distance > 0.0001 ? dx / distance : 0
    const ny = distance > 0.0001 ? dy / distance : 1

    // Push the ship out of the asteroid first so it cannot remain embedded.
    const overlap = minDistance - distance
    body.x += nx * overlap
    body.y += ny * overlap

    // Relative normal velocity: negative means approaching.
    const relVx = body.vx - asteroid.vx
    const relVy = body.vy - asteroid.vy
    const normalSpeed = relVx * nx + relVy * ny
    if (normalSpeed >= 0) continue

    const impactSpeed = -normalSpeed
    const bounce = (1 + COLLISION_TUNING.restitution) * impactSpeed
    body.vx += nx * bounce
    body.vy += ny * bounce
    asteroid.vx -= nx * bounce * COLLISION_TUNING.asteroidPush
    asteroid.vy -= ny * bounce * COLLISION_TUNING.asteroidPush

    const damage =
      impactSpeed > COLLISION_TUNING.minImpactSpeed
        ? (impactSpeed - COLLISION_TUNING.minImpactSpeed) * COLLISION_TUNING.damagePerSpeed
        : 0
    if (damage > 0) body.damage(damage)

    const destroyedUnits =
      impactSpeed >= COLLISION_TUNING.destroyImpactSpeed
        ? ship.destroyUnitsOnSide(-nx, -ny)
        : []

    if (damage > 0 || destroyedUnits.length > 0) {
      results.push({ impactSpeed, damage, destroyedUnits })
    }
  }

  return results
}
