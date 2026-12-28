export interface AnchorPoint { x: number, y: number }
export interface EngineAnchor extends AnchorPoint { w: number }

export interface ShipScheme {
  engine: {
    main: EngineAnchor[]
    side: EngineAnchor[]
  }
  extractor: AnchorPoint[]
  /** Active unit slot anchors (normalized 0..1 inside the ship frame). */
  units: AnchorPoint[]
  /** Passive module slot anchors (normalized 0..1 inside the ship frame). */
  modules: AnchorPoint[]
}

/** Edge length of a ship frame in `ships_set` (px). */
export const SHIP_FRAME_SIZE = 200

// Engine jet stream width
const wide = 28, narrow = 16, thin = 10

const slots = (...points: [number, number][]): AnchorPoint[] => points.map(([x, y]) => ({ x, y }))

const mainWide: EngineAnchor[] = [{ x: 0.5, y: 0.9, w: wide }]
const mainDual: EngineAnchor[] = [{ x: 0.43, y: 0.9, w: narrow }, { x: 0.57, y: 0.9, w: narrow }]
const sideJets: EngineAnchor[] = [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }]

const extractorPair = slots([0.4, 0.4], [0.6, 0.4])

const units2 = slots([0.4, 0.42], [0.6, 0.42])
const units3 = slots([0.5, 0.26], [0.34, 0.48], [0.66, 0.48])
const units4 = slots([0.4, 0.26], [0.6, 0.26], [0.34, 0.5], [0.66, 0.5])
const units5 = slots([0.5, 0.22], [0.36, 0.34], [0.64, 0.34], [0.28, 0.56], [0.72, 0.56])
const units6 = slots([0.5, 0.2], [0.36, 0.3], [0.64, 0.3], [0.28, 0.5], [0.72, 0.5], [0.5, 0.32])

const modules2 = slots([0.4, 0.55], [0.6, 0.55])
const modules3 = slots([0.5, 0.52], [0.34, 0.6], [0.66, 0.6])
const modules4 = slots([0.38, 0.54], [0.62, 0.54], [0.34, 0.66], [0.66, 0.66])
const modules6 = slots([0.38, 0.54], [0.62, 0.54], [0.34, 0.66], [0.66, 0.66])  // TODO: extend to 6

export const SHIPS: Record<string, ShipScheme> = {
  ship01: { engine: { main: mainDual, side: sideJets }, extractor: extractorPair, units: units2, modules: modules2 },
  ship02: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units2, modules: modules2 },
  ship03: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units2, modules: modules2 },
  ship04: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units3, modules: modules3 },
  ship05: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units3, modules: modules3 },
  ship06: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units3, modules: modules4 },
  ship07: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units3, modules: modules4 },
  ship08: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units4, modules: modules4 },
  ship09: { engine: { main: mainDual, side: sideJets }, extractor: extractorPair, units: units4, modules: modules4 },
  ship10: { engine: { main: mainDual, side: sideJets }, extractor: extractorPair, units: units4, modules: modules6 },
  ship11: { engine: { main: mainDual, side: sideJets }, extractor: extractorPair, units: units5, modules: modules6 },
  ship12: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units6, modules: modules6 },
}

const FALLBACK_SCHEME = SHIPS.ship01

/** Extra anchor points used when upgrades add slots beyond the base scheme. */
const EXTRA_UNIT_ANCHORS: AnchorPoint[] = [
  { x: 0.5, y: 0.14 }, { x: 0.24, y: 0.28 }, { x: 0.76, y: 0.28 },
  { x: 0.2, y: 0.62 }, { x: 0.8, y: 0.62 }, { x: 0.32, y: 0.76 },
  { x: 0.68, y: 0.76 }, { x: 0.5, y: 0.66 },
]
const EXTRA_MODULE_ANCHORS: AnchorPoint[] = [
  { x: 0.3, y: 0.4 }, { x: 0.7, y: 0.4 }, { x: 0.5, y: 0.72 },
  { x: 0.22, y: 0.75 }, { x: 0.78, y: 0.75 }, { x: 0.5, y: 0.24 },
  { x: 0.34, y: 0.2 }, { x: 0.66, y: 0.2 },
]

export function getShipScheme(shipId: string): ShipScheme {
  return SHIPS[shipId] ?? FALLBACK_SCHEME
}

/**
 * Returns the anchor points for a ship's slots. Base slots come straight from
 * `SHIPS`; upgraded slots fall back to extra hull positions.
 */
export function getSlotAnchors(shipId: string, kind: 'units' | 'modules', count: number): AnchorPoint[] {
  const scheme = getShipScheme(shipId)
  const base = scheme[kind]
  const anchors: AnchorPoint[] = []
  for (let i = 0; i < count; i += 1) {
    const extraIndex = i - base.length
    anchors.push(base[i] ?? (kind === 'units' ? EXTRA_UNIT_ANCHORS : EXTRA_MODULE_ANCHORS)[extraIndex % 8] ?? { x: 0.5, y: 0.5 })
  }
  return anchors
}

/** Convert a normalized anchor (0..1) into local coordinates centered on the ship frame. */
export function anchorToLocal(anchor: AnchorPoint, frameSize = SHIP_FRAME_SIZE): AnchorPoint {
  return {
    x: (anchor.x - 0.5) * frameSize,
    y: (anchor.y - 0.5) * frameSize,
  }
}
