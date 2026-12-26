import type { AsteroidField } from '~/game/asteroidField'
import { PROPS } from '~/game/props'
import type { PlayerShip, UnitImpact } from '~/game/player'

const {
  minImpactSpeed,
  damagePerSpeed,
  unitDamageScale,
  restitution,
  asteroidPush,
  asteroidRadiusFactor,
} = PROPS.collision

export interface CollisionResult {
  impactSpeed: number
  damage: number
  damagedUnits: UnitImpact[]
  destroyedUnits: UnitImpact[]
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
    const minDistance = asteroid.radius * asteroidRadiusFactor + shipRadius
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
    const bounce = (1 + restitution) * impactSpeed
    body.vx += nx * bounce
    body.vy += ny * bounce
    asteroid.vx -= nx * bounce * asteroidPush
    asteroid.vy -= ny * bounce * asteroidPush

    const damage =
      impactSpeed > minImpactSpeed
        ? (impactSpeed - minImpactSpeed) * damagePerSpeed
        : 0
    let damagedUnits: UnitImpact[] = []
    let destroyedUnits: UnitImpact[] = []
    if (damage > 0) {
      body.damage(damage)
      const unitImpact = ship.damageUnitsOnSide(-nx, -ny, damage * unitDamageScale)
      damagedUnits = unitImpact.damaged
      destroyedUnits = unitImpact.destroyed
    }

    if (damage > 0 || destroyedUnits.length > 0) {
      results.push({ impactSpeed, damage, damagedUnits, destroyedUnits })
    }
  }

  return results
}
