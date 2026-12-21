import type { SpritesheetData } from 'pixi.js'

export const spriteSheet: Record<string, SpritesheetData> = {
  ships_set: {
    frames: {
      'ship01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'ship02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'ship03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'ship04': { frame: { x: 600, y: 0, w: 200, h: 200 } },
      'ship05': { frame: { x: 0, y: 200, w: 200, h: 200 } },
      'ship06': { frame: { x: 200, y: 200, w: 200, h: 200 } },
      'ship07': { frame: { x: 400, y: 200, w: 200, h: 200 } },
      'ship08': { frame: { x: 600, y: 200, w: 200, h: 200 } },
      'ship09': { frame: { x: 0, y: 400, w: 200, h: 200 } },
      'ship10': { frame: { x: 200, y: 400, w: 200, h: 200 } },
      'ship11': { frame: { x: 400, y: 400, w: 200, h: 200 } },
      'ship12': { frame: { x: 600, y: 400, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  jet_stream_set: {
    frames: {
      'jet_stream01': { frame: { x: 0, y: 0, w: 40, h: 80 } },
      'jet_stream02': { frame: { x: 40, y: 0, w: 40, h: 80 } },
      'jet_stream03': { frame: { x: 80, y: 0, w: 40, h: 80 } },
      'jet_stream04': { frame: { x: 120, y: 0, w: 40, h: 80 } },
      'jet_stream05': { frame: { x: 160, y: 0, w: 40, h: 80 } },
      'jet_stream06': { frame: { x: 200, y: 0, w: 40, h: 80 } },
      'jet_stream07': { frame: { x: 240, y: 0, w: 40, h: 80 } },
      'jet_stream08': { frame: { x: 280, y: 0, w: 40, h: 80 } },
    },
    meta: { scale: 1 }
  },
  asteroid_set: {
    frames: {
      'asteroid01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'asteroid02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'asteroid03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'asteroid04': { frame: { x: 600, y: 0, w: 200, h: 200 } },
      'asteroid05': { frame: { x: 0, y: 200, w: 200, h: 200 } },
      'asteroid06': { frame: { x: 200, y: 200, w: 200, h: 200 } },
      'asteroid07': { frame: { x: 400, y: 200, w: 200, h: 200 } },
      'asteroid08': { frame: { x: 600, y: 200, w: 200, h: 200 } },
      'asteroid09': { frame: { x: 0, y: 400, w: 200, h: 200 } },
      'asteroid10': { frame: { x: 200, y: 400, w: 200, h: 200 } },
      'asteroid11': { frame: { x: 400, y: 400, w: 200, h: 200 } },
      'asteroid12': { frame: { x: 600, y: 400, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  planet_set: {
    frames: {
      'planet01': { frame: { x: 0, y: 0, w: 400, h: 400 } },
      'planet02': { frame: { x: 400, y: 0, w: 400, h: 400 } },
      'planet03': { frame: { x: 800, y: 0, w: 400, h: 400 } },
      'planet04': { frame: { x: 1200, y: 0, w: 400, h: 400 } },
      'planet05': { frame: { x: 0, y: 400, w: 400, h: 400 } },
      'planet06': { frame: { x: 400, y: 400, w: 400, h: 400 } },
      'planet07': { frame: { x: 800, y: 400, w: 400, h: 400 } },
      'planet08': { frame: { x: 1200, y: 400, w: 400, h: 400 } },
      'planet09': { frame: { x: 0, y: 800, w: 400, h: 400 } },
      'planet10': { frame: { x: 400, y: 800, w: 400, h: 400 } },
      'planet11': { frame: { x: 800, y: 800, w: 400, h: 400 } },
      'planet12': { frame: { x: 1200, y: 800, w: 400, h: 400 } },
    },
    meta: { scale: 1 }
  },
  satellite_set: {
    frames: {
      'satellite01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'satellite02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  engine_set: {
    frames: {
      'engine01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'engine02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'engine03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'engine04': { frame: { x: 600, y: 0, w: 200, h: 200 } },
      'engine05': { frame: { x: 0, y: 200, w: 200, h: 200 } },
      'engine06': { frame: { x: 200, y: 200, w: 200, h: 200 } },
      'engine07': { frame: { x: 400, y: 200, w: 200, h: 200 } },
      'engine08': { frame: { x: 600, y: 200, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  turn_engine_set: {
    frames: {
      'turn_engine01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'turn_engine02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'turn_engine03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'turn_engine04': { frame: { x: 600, y: 0, w: 200, h: 200 } },
      'turn_engine05': { frame: { x: 800, y: 0, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  extractor_set: {
    frames: {
      'extractor01': { frame: { x: 0, y: 0, w: 200, h: 100 } },
      'extractor02': { frame: { x: 200, y: 0, w: 200, h: 100 } },
      'extractor03': { frame: { x: 400, y: 0, w: 200, h: 100 } },
      'extractor04': { frame: { x: 600, y: 0, w: 200, h: 100 } },
      'extractor05': { frame: { x: 0, y: 100, w: 200, h: 100 } },
      'extractor06': { frame: { x: 200, y: 100, w: 200, h: 100 } },
      'extractor07': { frame: { x: 400, y: 100, w: 200, h: 100 } },
      'extractor08': { frame: { x: 600, y: 100, w: 200, h: 100 } }
    },
    meta: { scale: 1 }
  },
  generator_set: {
    frames: {
      'turn_engine01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'turn_engine02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'turn_engine03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'turn_engine04': { frame: { x: 0, y: 200, w: 200, h: 200 } },
      'turn_engine05': { frame: { x: 200, y: 200, w: 200, h: 200 } },
      'turn_engine06': { frame: { x: 400, y: 200, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
}
