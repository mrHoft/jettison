import { Container, Sprite } from 'pixi.js'

import { MINERALS } from '~/data/minerals'
import { SECTOR_KINDS } from '~/data/sectors'
import { SHIP_FRAME_SIZE } from '~/data/ship.scheme'
import { unitIcon } from '~/data/units'
import type { StarSystem } from '~/data/types'
import { AsteroidField } from '~/game/asteroidField'
import { Autopilot } from '~/game/autopilot'
import { resolveShipAsteroidCollisions, type CollisionResult } from '~/game/collision'
import { ExtractorSystem } from '~/game/extractor'
import { HazardSystem } from '~/game/hazards'
import { LandingSystem } from '~/game/landing'
import { LocationSystem, type SpaceLocation } from '~/game/locations'
import { ModuleSystem } from '~/game/modules'
import { PlayerShip, type UnitImpact } from '~/game/player'
import { profile } from '~/game/profile'
import { DeepStarfield } from '~/game/starfield'
import { SystemStar } from '~/game/obj/star'
import { generateStarSystem } from '~/game/starSystem'
import { target } from '~/game/target'
import { TractorSystem } from '~/game/tractor'
import { UnitVfx } from '~/game/unitVfx'
import { world } from '~/game/world'
import { input } from '~/input/input'
import { gameState } from '~/state/state'
import { clamp, ratioOf } from '~/utils/math'
import { Random } from '~/utils/random'
import { inject } from '~/utils/inject'
import { ScreenBase } from '~/screen/base'
import { COLOR } from '~/ui/const'
import { ScreenHeader } from '~/ui/header'
import { ShipHud, SPEED_GAUGE_MULTIPLIER } from '~/ui/shipHud'
import { IconButton } from '~/ui/iconButton'
import { createLabel } from '~/ui/label'
import { FloatingMessage } from '~/ui/message'
import { UnitStats } from '~/ui/unitStats'

const MARGIN = 44
const MENU_SIZE = 64

export class StarSystemScreen extends ScreenBase {
  protected readonly name = 'space'
  private readonly stars = new DeepStarfield()
  private readonly systemLayer = new Container()
  private readonly starLayer = new Container()
  private readonly locations = new LocationSystem()
  private readonly field = new AsteroidField()
  private readonly hazards = new HazardSystem()
  private readonly autopilot = new Autopilot()
  private readonly landing = new LandingSystem()
  private readonly unitVfx = new UnitVfx()
  private readonly shipLayer = new Container()
  private ship: PlayerShip
  private extractor: ExtractorSystem
  private tractor: TractorSystem
  private modules: ModuleSystem
  private shipId = ''
  private shipRevision = -1
  private readonly systemSeed = Random.seed()
  private system: StarSystem | null = null
  private star: SystemStar | null = null
  private nearLocation: SpaceLocation | null = null
  private readonly header = new ScreenHeader({
    title: 'Open Space',
    subtitle: 'Flight systems online',
  })
  private readonly alert = createLabel('', {
    size: 12,
    color: COLOR.red,
    alpha: 0.95,
    letterSpacing: 1,
  })
  private readonly prompt = createLabel('', {
    size: 12,
    color: COLOR.orange80,
    alpha: 0.95,
    letterSpacing: 2,
    weight: 'bold',
    anchor: 0.5,
  })
  private readonly hint = createLabel('W/↑ thrust · S/↓ brake · A/D or ←/→ turn · Space/pointer mine · hold pointer to steer', {
    size: 11,
    color: COLOR.c70,
    alpha: 0.55,
    letterSpacing: 1,
  })
  private readonly autopilotButton = new IconButton({
    alias: 'icon.auto_pilot',
    label: 'Auto-pilot',
    size: MENU_SIZE,
    onClick: () => this.toggleAutopilot(),
  })
  private readonly dockButton = new IconButton({
    alias: 'icon.land',
    label: 'Dock',
    size: MENU_SIZE,
    onClick: () => this.dockNearest(),
  })
  private readonly menuButton = new IconButton({
    alias: 'icon.menu',
    label: 'Menu',
    size: MENU_SIZE,
    onClick: () => gameState.set('menu'),
  })
  private readonly hud = new ShipHud()
  private readonly unitStats = new UnitStats()
  private readonly messages = inject(FloatingMessage)
  private viewWidth = 0
  private viewHeight = 0
  private baseScale = 0.4
  private dockedLocation: SpaceLocation | null = null
  private cancelArmed = false
  private alertTimer = 0
  private cargoUsed = -1
  private cargoCapacity = -1

  constructor() {
    super()
    this.shipLayer.label = 'player-ship'
    this.ship = this.createShip()
    this.extractor = new ExtractorSystem(this.ship.units, this.ship.unitSlots)
    this.tractor = new TractorSystem(this.ship.units)
    this.modules = new ModuleSystem(this.ship.modules)
    this.shipId = profile.shipId
    this.shipRevision = profile.revision
    this.dockButton.setEnabled(false)
    this.autopilotButton.setEnabled(false)
    this.systemLayer.label = 'star-system'
  }

  private createShip(): PlayerShip {
    const ship = new PlayerShip(
      profile.shipId,
      profile.unitIds,
      profile.moduleIds,
      profile.cargo,
      profile.stats,
      { generatorRate: profile.energyGeneration },
      profile.unitIntegrity,
    )
    ship.body.hull = profile.hull
    ship.body.fuel = profile.fuel
    this.shipLayer.addChild(ship)
    return ship
  }

  private rebuildShip() {
    const { x, y, angle } = this.ship.body
    this.ship.removeFromParent()
    this.ship.destroy({ children: true })
    this.ship = this.createShip()
    this.ship.body.x = x
    this.ship.body.y = y
    this.ship.body.angle = angle
    this.ship.position.set(x, y)
    this.applyShipScale()
    this.extractor = new ExtractorSystem(this.ship.units, this.ship.unitSlots)
    this.tractor = new TractorSystem(this.ship.units)
    this.modules = new ModuleSystem(this.ship.modules)
    this.shipId = profile.shipId
    this.shipRevision = profile.revision
  }

  private applyShipScale() {
    this.ship.scale.set(this.baseScale * this.landing.scaleFactor)
  }

  protected build(layer: Container) {
    this.systemLayer.addChild(this.starLayer, this.locations, this.field, this.shipLayer, this.unitVfx)
    layer.addChild(
      this.stars,
      this.systemLayer,
      this.hazards,
      this.header,
      this.alert,
      this.prompt,
      this.hint,
      this.hud,
      this.unitStats,
      this.autopilotButton,
      this.dockButton,
      this.menuButton,
    )
  }

  protected onMount() {
    this.layer.addChild(this.messages.element)
    if (profile.shipId !== this.shipId || profile.revision !== this.shipRevision) this.rebuildShip()
    this.unitStats.setUnits(profile.unitIds, profile.unitIntegrity)
    this.syncUnitHeat()
    this.ship.setUnitIntegrity(profile.unitIntegrity)
    this.ship.body.hull = profile.hull
    this.ship.body.fuel = profile.fuel
    this.ship.body.energy = this.ship.body.stats.energy
    this.ship.body.vx = 0
    this.ship.body.vy = 0
    this.cargoUsed = -1
    this.cargoCapacity = -1
    this.syncUnitIntegrity()
    this.updateHud(false)
    this.star?.start()
    input.setEnabled(true)
    if (this.dockedLocation) {
      const location = this.dockedLocation
      this.dockedLocation = null
      this.launchFrom(location)
    }
    this.applyShipScale()
  }

  protected onUnmount() {
    target.current = null
    this.unitVfx.clear()
    if (this.landing.active) this.landing.cancel()
    this.syncUnitIntegrity()
    profile.syncVitals(this.ship.body.hull, this.ship.body.fuel)
    this.star?.stop()
    input.setEnabled(false)
    this.autopilot.cancel()
  }

  protected onLayout(width: number, height: number) {
    this.viewWidth = width
    this.viewHeight = height
    this.baseScale = clamp(Math.min(width, height) / 1800, 0.25, 0.55)
    this.messages.setOrigin(width * 0.5, height * 0.5)

    if (!this.system && width > 0 && height > 0) {
      this.initSystem()
    }
    this.applyShipScale()

    this.stars.layout(width, height, this.system?.seed)
    this.hazards.layout(width, height)
    this.updateCamera()

    const dockGap = 12
    const buttonsY = height - MARGIN - MENU_SIZE / 2
    this.menuButton.position.set(width - MARGIN - MENU_SIZE / 2, buttonsY)
    this.dockButton.position.set(width - MARGIN - MENU_SIZE - dockGap - MENU_SIZE / 2, buttonsY)
    this.autopilotButton.position.set(width - MARGIN - MENU_SIZE / 2, MARGIN + MENU_SIZE / 2)
    this.header.position.set(MARGIN, 36)
    this.alert.position.set(MARGIN, 104)
    this.prompt.position.set(width / 2, height - MARGIN - 82)
    this.hint.position.set(MARGIN, 126)
    const hudMargin = MARGIN + MENU_SIZE * 2 + 12
    this.hud.layout(Math.max(180, width - hudMargin * 2))
    this.hud.position.set(width / 2, height - 54)
    const unitHeight = height - (MARGIN + MENU_SIZE + 12) * 2
    this.unitStats.layout(Math.max(160, unitHeight))
    this.unitStats.position.set(width - MARGIN - (this.unitStats.dms.width >> 1), height >> 1)
  }

  private initSystem() {
    const system = generateStarSystem(this.systemSeed)
    this.system = system
    world.system = system
    this.hazards.setKinds(system.hazards)
    this.header.setTitle(system.name)
    this.header.setSubtitle(`${SECTOR_KINDS[system.kind].label} · ${system.planets.length} planets · ${system.asteroidCount} asteroids`)

    this.star = new SystemStar(system.starFrame, system.starRadius)
    this.starLayer.addChild(this.star)
    this.star.start()
    this.locations.populate(system)
    this.field.populate(system)

    // Start docked at the nearest station and play the launch animation.
    const station = this.locations.nearestStation(0, 0)
    if (station) {
      this.launchFrom(station)
    } else {
      this.ship.body.x = 0
      this.ship.body.y = system.starRadius + 420
      this.ship.position.set(this.ship.body.x, this.ship.body.y)
      this.updateCamera()
    }
  }

  protected onUpdate(deltaMS: number) {
    const deltaSeconds = Math.min(deltaMS, 100) / 1000
    this.hud.update(deltaMS)
    if (this.alertTimer > 0) {
      this.alertTimer -= deltaSeconds
      if (this.alertTimer <= 0) this.alert.text = ''
    }

    const controls = input.read(
      this.ship.body.angle,
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      SHIP_FRAME_SIZE * this.ship.scale.x,
    )
    const anyInput = controls.thrust > 0 || controls.brake > 0 || controls.turn !== 0 || controls.action
    if (this.landing.active) {
      this.updateLanding(deltaSeconds, anyInput)
      return
    }
    if (this.landing.phaseName === 'recovering') {
      this.landing.update(deltaSeconds, this.ship.body)
      this.applyShipScale()
    }

    const manualInput = controls.thrust > 0 || controls.brake > 0 || controls.turn !== 0
    let thrust = controls.thrust
    let brake = controls.brake
    let turn = controls.turn

    if (this.autopilot.active) {
      if (manualInput) {
        this.autopilot.cancel()
      } else {
        const auto = this.autopilot.update(this.ship.body)
        thrust = auto.thrust
        brake = auto.brake
        turn = auto.turn
        if (this.autopilot.arrived && this.autopilot.target) {
          this.dockAt(this.autopilot.target)
          return
        }
      }
    }

    const near = this.locations.locationInRange(this.ship.body.x, this.ship.body.y)
    const pointerDock = controls.pointerAction && near !== null && target.current === near
    if (near && (controls.keyAction || pointerDock)) {
      this.dockAt(near)
      return
    }

    const radiationDrain = this.hazards.update(deltaSeconds, this.ship)
    const moduleDrain = this.modules.update(deltaSeconds, this.ship)
    const extractorDrain = this.extractor.update(deltaSeconds, this.ship.body, this.field, controls.action && !near)
    const tractorDrain = this.tractor.update(deltaSeconds, this.ship.body, this.field)
    this.showGatheredMinerals()
    this.ship.update(
      deltaSeconds,
      { thrust, brake, turn },
      extractorDrain + tractorDrain + moduleDrain + radiationDrain,
      this.hazards.inRadiation,
    )
    this.field.update(deltaSeconds)
    this.locations.update(deltaSeconds, this.ship.body.x, this.ship.body.y)

    const collisions = resolveShipAsteroidCollisions(this.ship, this.field)
    if (this.hazards.hullDamage > 0) {
      this.showHullDamage(this.hazards.hullDamage)
      this.showAlert(`METEOR HIT -${Math.round(this.hazards.hullDamage)}`)
    }
    if (collisions.length > 0) this.handleCollisions(collisions)
    this.ship.position.set(this.ship.body.x, this.ship.body.y)
    profile.syncVitals(this.ship.body.hull, this.ship.body.fuel)
    this.syncUnitIntegrity()

    this.nearLocation = this.locations.locationInRange(this.ship.body.x, this.ship.body.y)
    this.updateCamera()
    this.updatePrompts()
    this.unitVfx.update(deltaSeconds, this.ship, this.extractor, this.tractor)
    this.syncUnitHeat()
    this.updateHud()
  }

  /** Mirrors extractor heat onto the matching unit slot indicators. */
  private syncUnitHeat() {
    this.extractor.forEachHeat((slot, heat) => this.unitStats.unit[slot]?.setHeat(heat))
  }

  /** Mirrors unit integrity between the ship, profile and slot indicators. */
  private syncUnitIntegrity() {
    for (let i = 0; i < this.ship.units.length; i += 1) {
      const slot = this.ship.unitSlots[i]
      const max = this.ship.units[i].weight
      const integrity = this.ship.unitIntegrity[i]
      this.unitStats.unit[slot]?.setIntegrity(ratioOf(integrity, max) * 100)
      profile.setUnitIntegrity(slot, integrity)
    }
  }

  /** Keeps the ship centered by moving the whole star system opposite its world position. */
  private updateCamera() {
    this.systemLayer.position.set(
      this.viewWidth * 0.5 - this.ship.body.x,
      this.viewHeight * 0.5 - this.ship.body.y,
    )
    this.stars.parallax(this.ship.body.x, this.ship.body.y)
  }

  private toggleAutopilot() {
    if (this.autopilot.active) {
      this.autopilot.cancel()
      return
    }
    const destination = this.locations.nearestInteractive(this.ship.body.x, this.ship.body.y)
    if (destination) this.autopilot.engage(destination)
  }

  private dockNearest() {
    const near = this.locations.locationInRange(this.ship.body.x, this.ship.body.y)
    if (near) this.dockAt(near)
  }

  private dockAt(location: SpaceLocation) {
    if (this.landing.active) return
    this.autopilot.cancel()
    if (!this.landing.startDocking(this.ship.body, location)) return
    this.cancelArmed = false
    input.clearActivity()
    this.updatePrompts()
  }

  private launchFrom(location: SpaceLocation) {
    if (!this.landing.startLaunch(this.ship.body, location)) return
    this.cancelArmed = false
    input.clearActivity()
    this.ship.position.set(this.ship.body.x, this.ship.body.y)
    this.ship.rotation = this.ship.body.angle
    this.applyShipScale()
    this.updateCamera()
    this.updatePrompts()
  }

  private finishDocking() {
    const location = this.landing.target
    if (location) {
      world.dockTarget = {
        kind: location.kind,
        name: location.locationName,
        description: location.description,
      }
    }
    this.dockedLocation = location
    this.autopilot.cancel()
    this.nearLocation = null
    this.prompt.text = ''
    this.autopilotButton.setEnabled(false)
    this.dockButton.setEnabled(false)
    gameState.set('hangar')
  }

  private updateLanding(deltaSeconds: number, anyInput: boolean) {
    const activity = input.consumeActivity()
    if (anyInput || activity) {
      if (this.cancelArmed) {
        this.landing.cancel()
        this.cancelArmed = false
      }
    } else {
      this.cancelArmed = true
    }

    const body = this.ship.body
    this.extractor.update(deltaSeconds, body, this.field, false)
    this.field.update(deltaSeconds)
    this.locations.update(deltaSeconds, body.x, body.y)
    const event = this.landing.update(deltaSeconds, body)
    this.ship.position.set(body.x, body.y)
    this.ship.rotation = body.angle
    this.applyShipScale()
    profile.syncVitals(body.hull, body.fuel)
    this.syncUnitIntegrity()
    this.syncUnitHeat()
    this.unitVfx.clear()
    this.updateCamera()
    this.updateHud()

    if (event === 'docked') {
      this.finishDocking()
      return
    }
    this.nearLocation = this.locations.locationInRange(body.x, body.y)
    this.updatePrompts()
  }

  private updatePrompts() {
    if (this.landing.active) {
      const target = this.landing.target
      const label = target?.kind === 'planet' ? 'LANDING' : 'DOCKING'
      this.prompt.text = this.landing.phaseName === 'launching'
        ? 'LAUNCHING'
        : `${label} · ${target?.locationName ?? ''}`
      this.autopilotButton.setEnabled(false)
      this.dockButton.setEnabled(false)
      return
    }

    const near = this.nearLocation
    const destination = this.locations.nearestInteractive(this.ship.body.x, this.ship.body.y)
    this.autopilotButton.setEnabled(destination !== null || this.autopilot.active)
    this.autopilotButton.setLabel(this.autopilot.active ? 'Cancel' : 'Auto-pilot')
    this.dockButton.setEnabled(near !== null)
    this.dockButton.setLabel(near?.kind === 'planet' ? 'Land' : 'Dock')

    if (near) {
      this.prompt.text = `[SPACE] ${near.kind === 'planet' ? 'LAND' : 'DOCK'} · ${near.locationName}`
    } else if (this.autopilot.active && this.autopilot.target) {
      this.prompt.text = `AUTOPILOT → ${this.autopilot.target.locationName}`
    } else {
      this.prompt.text = ''
    }
  }

  private handleCollisions(collisions: CollisionResult[]) {
    let totalDamage = 0
    let maxImpact = 0
    let damagedCount = 0
    const destroyed: UnitImpact[] = []
    for (const hit of collisions) {
      totalDamage += hit.damage
      if (hit.impactSpeed > maxImpact) maxImpact = hit.impactSpeed
      damagedCount += hit.damagedUnits.length
      for (const impact of hit.destroyedUnits) destroyed.push(impact)
    }

    if (destroyed.length > 0) {
      for (const impact of destroyed) {
        profile.loseUnitAt(impact.slot)
        this.showUnitLost(impact.unit.id)
      }
      this.shipRevision = profile.revision
      this.unitStats.setUnits(profile.unitIds, profile.unitIntegrity)
      this.extractor.setUnits(this.ship.units, this.ship.unitSlots)
      this.tractor.setUnits(this.ship.units)
      this.syncUnitIntegrity()
      this.syncUnitHeat()
      const lostNames = destroyed.map(impact => impact.unit.name)
      this.showAlert(`IMPACT ${Math.round(maxImpact)} · LOST ${lostNames.join(', ')}`)
    } else if (totalDamage > 0) {
      const unitSuffix = damagedCount > 0 ? ' · UNITS DAMAGED' : ''
      this.showAlert(`HULL IMPACT -${Math.round(totalDamage)}${unitSuffix}`)
    }
    if (totalDamage > 0) this.showHullDamage(totalDamage)
  }

  private showHullDamage(damage: number) {
    if (damage <= 0) return
    this.messages.show({
      icon: Sprite.from('icon.hull'),
      color: COLOR.red,
      text: `${Math.round(damage)}`,
    })
  }

  private showGatheredMinerals() {
    for (const { mineralId, amount } of this.tractor.gathered) {
      const mineral = MINERALS[mineralId]
      if (!mineral) continue
      this.messages.show({
        icon: Sprite.from('icon.crystal'),
        color: mineral.color,
        text: `${mineral.value * amount}`,
      })
    }
  }

  private showUnitLost(unitId: string) {
    const icon = unitIcon(unitId)
    if (!icon) return
    this.messages.show({
      icon: Sprite.from(icon),
      color: COLOR.red,
    })
  }

  private showAlert(text: string, seconds = 2.2) {
    this.alert.text = text
    this.alertTimer = seconds
  }

  private updateHud(animate = true) {
    const body = this.ship.body
    const stats = body.stats
    this.hud.setValues({
      speed: body.speed,
      speedMax: stats.thrust * SPEED_GAUGE_MULTIPLIER,
      fuel: body.fuel,
      fuelMax: stats.fuel,
      hull: body.hull,
      hullMax: stats.hull,
      energy: body.energy,
      energyMax: stats.energy,
    }, animate)
    const cargo = body.cargo
    if (cargo.used !== this.cargoUsed || cargo.capacity !== this.cargoCapacity) {
      this.cargoUsed = cargo.used
      this.cargoCapacity = cargo.capacity
      this.hud.setCargo(cargo.used, cargo.capacity, cargo.entries().map(stack => ({
        size: stack.size,
        color: stack.mineral.color,
      })))
    }
  }
}
