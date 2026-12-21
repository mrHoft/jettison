interface AnchorPoint { x: number, y: number }
interface ShipScheme {
  engine: {
    main: (AnchorPoint & { w: number })[]
    side: (AnchorPoint & { w: number })[]
  }
  extractor: AnchorPoint[]
}

// Engine jet stream width
const wide = 20, narrow = 10, thin = 8

export const SHIPS: Record<string, ShipScheme> = {
  'ship01': { engine: { main: [{ x: 0.45, y: 0.9, w: narrow }, { x: 0.65, y: 0.9, w: narrow }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship02': { engine: { main: [{ x: 0.5, y: 0.9, w: wide }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship03': { engine: { main: [{ x: 0.5, y: 0.9, w: wide }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship04': { engine: { main: [{ x: 0.5, y: 0.9, w: wide }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship05': { engine: { main: [{ x: 0.5, y: 0.9, w: wide }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship06': { engine: { main: [{ x: 0.5, y: 0.9, w: wide }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship07': { engine: { main: [{ x: 0.5, y: 0.9, w: wide }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship08': { engine: { main: [{ x: 0.5, y: 0.9, w: wide }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship09': { engine: { main: [{ x: 0.3, y: 0.7, w: narrow }, { x: 0.7, y: 0.7, w: narrow }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship10': { engine: { main: [{ x: 0.45, y: 0.9, w: narrow }, { x: 0.65, y: 0.9, w: narrow }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship11': { engine: { main: [{ x: 0.45, y: 0.9, w: narrow }, { x: 0.65, y: 0.9, w: narrow }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
  'ship12': { engine: { main: [{ x: 0.5, y: 0.9, w: wide }], side: [{ x: 0.3, y: 0.7, w: 8 }, { x: 0.7, y: 0.7, w: thin }] }, extractor: [{ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }] },
}
