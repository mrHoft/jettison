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
const wide = 20, narrow = 10, thin = 8

const slots = (...points: [number, number][]): AnchorPoint[] => points.map(([x, y]) => ({ x, y }))

const mainWide: EngineAnchor[] = [{ x: 0.5, y: 0.9, w: wide }]
const mainDual: EngineAnchor[] = [{ x: 0.4, y: 0.9, w: narrow }, { x: 0.6, y: 0.9, w: narrow }]
const sideJets: EngineAnchor[] = [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }]

const extractorPair = slots([0.4, 0.4], [0.6, 0.4])

const units2 = slots([0.4, 0.42], [0.6, 0.42])
const units3 = slots([0.5, 0.26], [0.34, 0.48], [0.66, 0.48])
const units4 = slots([0.4, 0.26], [0.6, 0.26], [0.34, 0.5], [0.66, 0.5])
const units5 = slots([0.5, 0.22], [0.36, 0.34], [0.64, 0.34], [0.28, 0.56], [0.72, 0.56])
const units6 = slots([0.5, 0.2], [0.36, 0.3], [0.64, 0.3], [0.28, 0.5], [0.72, 0.5], [0.5, 0.32])

const modules1 = slots([0.5, 0.55])
const modules2 = slots([0.4, 0.55], [0.6, 0.55])
const modules3 = slots([0.5, 0.52], [0.34, 0.6], [0.66, 0.6])
const modules4 = slots([0.38, 0.54], [0.62, 0.54], [0.34, 0.66], [0.66, 0.66])

export const SHIPS: Record<string, ShipScheme> = {
  ship01: { engine: { main: mainDual, side: sideJets }, extractor: extractorPair, units: units2, modules: modules1 },
  ship02: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units2, modules: modules1 },
  ship03: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units2, modules: modules2 },
  ship04: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units3, modules: modules1 },
  ship05: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units3, modules: modules2 },
  ship06: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units3, modules: modules2 },
  ship07: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units3, modules: modules2 },
  ship08: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units4, modules: modules2 },
  ship09: { engine: { main: mainDual, side: sideJets }, extractor: extractorPair, units: units4, modules: modules2 },
  ship10: { engine: { main: mainDual, side: sideJets }, extractor: extractorPair, units: units4, modules: modules3 },
  ship11: { engine: { main: mainDual, side: sideJets }, extractor: extractorPair, units: units5, modules: modules3 },
  ship12: { engine: { main: mainWide, side: sideJets }, extractor: extractorPair, units: units6, modules: modules4 },
}

const FALLBACK_SCHEME = SHIPS.ship01

export function getShipScheme(shipId: string): ShipScheme {
  return SHIPS[shipId] ?? FALLBACK_SCHEME
}

/** Convert a normalized anchor (0..1) into local coordinates centered on the ship frame. */
export function anchorToLocal(anchor: AnchorPoint, frameSize = SHIP_FRAME_SIZE): AnchorPoint {
  return {
    x: (anchor.x - 0.5) * frameSize,
    y: (anchor.y - 0.5) * frameSize,
  }
}
