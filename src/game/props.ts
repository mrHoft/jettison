import type { HazardKind, SectorKind } from '~/data/types'
import { COLOR } from '~/ui/const'

/**
 * Central registry of gameplay tuning constants, grouped by owning system.
 * Seeds and math utilities (TAU, default seeds) stay local to their modules.
 */
export const PROPS = {
  /** Procedural star-system generation. */
  system: {
    baseAsteroidCount: 24,
    orbitSpeed: 30,
    satelliteOrbitSpeed: [0.11, 0.225] as [number, number],
    planetCount: { open: 3, loose: 4, dense: 5 } as Record<SectorKind, number>,
    densityMultiplier: { open: 1, loose: 1.8, dense: 2.6 } as Record<SectorKind, number>,
    kindWeights: [
      ['open', 0.45],
      ['loose', 0.35],
      ['dense', 0.2],
    ] as ReadonlyArray<readonly [SectorKind, number]>,
  },
  /** Asteroid rendering and debris physics. */
  asteroid: {
    /** Asteroid frames are 200 px wide; this turns collision radius into sprite scale. */
    spriteScalePerRadius: 0.0125,
    chunkDrag: 0.7,
  },
  /** Asteroid belt population and debris scatter. */
  asteroidField: {
    directions: [
      [1, 0],
      [0.7, 0.7],
      [0, 1],
      [-0.7, 0.7],
      [-1, 0],
      [-0.7, -0.7],
      [0, -1],
      [0.7, -0.7],
    ] as ReadonlyArray<readonly [number, number]>,
  },
  /** Free-floating asteroid sector population, drift and wormhole placement. */
  asteroidSector: {
    baseAsteroidCount: 40,
    speedRange: [8, 28] as [number, number],
    spinRange: [-0.45, 0.45] as [number, number],
    spawnClearance: 24,
    wormhole: {
      triggerPadding: 64,
      positionMargin: 150,
    },
  },
  /** Deep background starfield. */
  starfield: {
    dotCount: 220,
    parallaxFactor: 0.08,
  },
  /** Ship engine jet animation and hull damage overlay. */
  shipView: {
    jetFrames: Array.from({ length: 8 }, (_, index) => `jet_stream_${String(index + 1).padStart(2, '0')}`),
    damage: {
      patches: 14,
      minRadius: 9,
      maxRadius: 22,
      spread: 58,
      alpha: 0.55,
      flashBoost: 0.45,
      flashTime: 0.3,
    },
  },
  /** Unit visual effects (extractor rays and tractor beam). */
  unitVfx: {
    extractor: {
      rayWidth: 7,
      alpha: 0.85,
      pulseRate: 18,
      color: COLOR.orange80
    },
    tractor: {
      dotSpacing: 6,
      dotRadius: 2,
      flowSpeed: 45,
      headScale: 0.34,
      headPulse: 0.05,
      color: 0xc0c0c0
    },
  },
  /** Autopilot steering and arrival behavior. */
  autopilot: {
    turnGain: 2.6,
    cruiseSpeed: 230,
    arriveFactor: 0.75,
    brakeDistanceFactor: 0.45,
    facingThreshold: 0.6,
    velocityDeadband: 1,
    fullThrustError: 40,
    fullSteerError: 8,
    brakeMinSpeed: 20,
    brakeFullError: 80,
  },
  /** Ship land/dock/launch animation around stations and planets. */
  landing: {
    /** Docking point offset from the body center as a fraction of body radius. */
    dockOffsetX: 0.8,
    dockOffsetY: 0,
    /** Launch exit point offset from the body center as a fraction of body radius. */
    launchOffsetX: 1.5,
    launchOffsetY: 1.5,
    /** Travel speed (px/s) used to derive animation duration from distance. */
    travelSpeed: 160,
    minDuration: 1.1,
    maxDuration: 4.8,
    /** Scale multiplier while docked/landed. */
    dockedScale: 0.4,
    /** Seconds for the ship scale to transition back after cancel. */
    cancelDuration: 0.3,
  },
  /** Player ship defaults and collision/impact thresholds. */
  player: {
    defaultUnitLoadout: ['extractor01', 'gripper01'],
    defaultModuleLoadout: ['repair_bot01'],
    shipCollisionRadius: 38,
    sideImpactMargin: 6,
  },
  /** Ship flight physics and resource tuning. */
  flight: {
    tuning: {
      idleFuelBurn: 0.25,
      thrustFuelBurn: 0.9,
      brakeFuelBurn: 0.4,
      generatorRate: 4,
      cargoThrustPenalty: 0.35,
      cargoTurnPenalty: 0.3,
    },
    noFuelEfficiency: 0.5,
  },
  /** Player progression tuning. */
  profile: {
    weightEfficiencyLoss: 0.0015,
    minWeightEfficiency: 0.75,
  },
  /** Ship-vs-asteroid collision resolution. */
  collision: {
    minImpactSpeed: 30,
    damagePerSpeed: 0.45,
    /** Fraction of hull impact damage applied to units on the impacted side. */
    unitDamageScale: 0.05,
    restitution: 0.45,
    asteroidPush: 0.15,
    asteroidRadiusFactor: 0.85,
  },
  /** Mining extractor heat and energy cut-off. */
  extractor: {
    /** Heat gained per second while mining (0..100 scale). */
    heatRate: 12,
    /** Heat lost per second while cooling. */
    coolRate: 18,
    /** Heat at which a working extractor overheats and stops. */
    maxHeat: 100,
    /** Heat an overheated extractor must cool to before firing again. */
    resumeHeat: 35,
    /** Seconds an extractor pauses after stopping before it can start again. */
    restartDelay: 0.5,
  },
  /** Tractor beam collection. */
  tractor: {
    collectRadius: 26,
    maxChunkSpeed: 260,
    /** Speed (px/s) at which the beam reaches a mineral before pulling starts. */
    beamSpeed: 320,
    minTravelTime: 0.15,
  },
  /** Environmental hazards. */
  hazards: {
    kinds: ['radiation', 'meteor-shower'] as readonly HazardKind[],
    radiation: {
      lengthFactor: 1.5,
      thicknessFactor: 0.2,
      rotation: Math.PI / 4,
      color: 0xff5733,
      drain: 8,
      firstDelay: [14, 26] as [number, number], // seconds
      duration: [12, 21] as [number, number],
      cooldown: [18, 32] as [number, number],
      speedRange: [25, 45] as [number, number],
      crackle: {
        frames: Array.from({ length: 9 }, (_, index) => `crackle_${String(index + 1).padStart(2, '0')}`),
        frameTime: 0.085,
        alpha: 0.8,
      },
    },
    shower: {
      firstDelay: [22, 34] as [number, number],
      duration: [3.5, 5.5] as [number, number],
      cooldown: [20, 35] as [number, number],
    },
    meteor: {
      hitInterval: [0.75, 1.5] as [number, number],
      damage: [10, 20] as [number, number],
      spawnRate: 16,
      life: 2.6,
      impact: {
        frames: Array.from({ length: 16 }, (_, index) => `explosion_${String(index + 1).padStart(2, '0')}`),
        frameTime: 0.04,
        scale: [0.8, 1.15] as [number, number],
        spread: 24,
      },
    },
  },
  /** Shared world state fallbacks. */
  world: {
    defaultDockTarget: {
      kind: 'station' as const,
      name: 'Orbital Station',
      description: 'Docking Bay 04 · Systems nominal',
    },
  },
}
