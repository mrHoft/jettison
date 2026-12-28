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
  // Ship animation
  jet_stream_set: {
    frames: {
      'jet_stream_01': { frame: { x: 0, y: 0, w: 40, h: 80 } },
      'jet_stream_02': { frame: { x: 40, y: 0, w: 40, h: 80 } },
      'jet_stream_03': { frame: { x: 80, y: 0, w: 40, h: 80 } },
      'jet_stream_04': { frame: { x: 120, y: 0, w: 40, h: 80 } },
      'jet_stream_05': { frame: { x: 160, y: 0, w: 40, h: 80 } },
      'jet_stream_06': { frame: { x: 200, y: 0, w: 40, h: 80 } },
      'jet_stream_07': { frame: { x: 240, y: 0, w: 40, h: 80 } },
      'jet_stream_08': { frame: { x: 280, y: 0, w: 40, h: 80 } },
    },
    meta: { scale: 1 }
  },
  crackle_set: {
    frames: {
      'crackle_01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'crackle_02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'crackle_03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'crackle_04': { frame: { x: 0, y: 200, w: 200, h: 200 } },
      'crackle_05': { frame: { x: 200, y: 200, w: 200, h: 200 } },
      'crackle_06': { frame: { x: 400, y: 200, w: 200, h: 200 } },
      'crackle_07': { frame: { x: 0, y: 400, w: 200, h: 200 } },
      'crackle_08': { frame: { x: 200, y: 400, w: 200, h: 200 } },
      'crackle_09': { frame: { x: 400, y: 400, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  explosion_set: {
    frames: {
      'explosion_01': { frame: { x: 0, y: 0, w: 64, h: 64 } },
      'explosion_02': { frame: { x: 64, y: 0, w: 64, h: 64 } },
      'explosion_03': { frame: { x: 128, y: 0, w: 64, h: 64 } },
      'explosion_04': { frame: { x: 192, y: 0, w: 64, h: 64 } },
      'explosion_05': { frame: { x: 0, y: 64, w: 64, h: 64 } },
      'explosion_06': { frame: { x: 64, y: 64, w: 64, h: 64 } },
      'explosion_07': { frame: { x: 128, y: 64, w: 64, h: 64 } },
      'explosion_08': { frame: { x: 192, y: 64, w: 64, h: 64 } },
      'explosion_09': { frame: { x: 0, y: 128, w: 64, h: 64 } },
      'explosion_10': { frame: { x: 64, y: 128, w: 64, h: 64 } },
      'explosion_11': { frame: { x: 128, y: 128, w: 64, h: 64 } },
      'explosion_12': { frame: { x: 192, y: 128, w: 64, h: 64 } },
      'explosion_13': { frame: { x: 0, y: 192, w: 64, h: 64 } },
      'explosion_14': { frame: { x: 64, y: 192, w: 64, h: 64 } },
      'explosion_15': { frame: { x: 128, y: 192, w: 64, h: 64 } },
      'explosion_16': { frame: { x: 192, y: 192, w: 64, h: 64 } },
    },
    meta: { scale: 1 }
  },
  // Space objects
  wormhole_set: {
    frames: {
      'wormhole_01': { frame: { x: 0, y: 0, w: 100, h: 200 } },
      'wormhole_02': { frame: { x: 100, y: 0, w: 100, h: 200 } },
      'wormhole_03': { frame: { x: 200, y: 0, w: 100, h: 200 } },
      'wormhole_04': { frame: { x: 300, y: 0, w: 100, h: 200 } },
      'wormhole_05': { frame: { x: 400, y: 0, w: 100, h: 200 } },
      'wormhole_06': { frame: { x: 500, y: 0, w: 100, h: 200 } },
      'wormhole_07': { frame: { x: 600, y: 0, w: 100, h: 200 } },
      'wormhole_08': { frame: { x: 700, y: 0, w: 100, h: 200 } },
      'wormhole_09': { frame: { x: 800, y: 0, w: 100, h: 200 } },
      'wormhole_10': { frame: { x: 900, y: 0, w: 100, h: 200 } },
      'wormhole_11': { frame: { x: 1000, y: 0, w: 100, h: 200 } },
      'wormhole_12': { frame: { x: 1100, y: 0, w: 100, h: 200 } },
    },
    meta: { scale: 1 }
  },
  star1_set: {
    frames: {
      'star1_01': { frame: { x: 0, y: 0, w: 400, h: 400 } },
      'star1_02': { frame: { x: 400, y: 0, w: 400, h: 400 } },
      'star1_03': { frame: { x: 800, y: 0, w: 400, h: 400 } },
      'star1_04': { frame: { x: 1200, y: 0, w: 400, h: 400 } },
      'star1_05': { frame: { x: 1600, y: 0, w: 400, h: 400 } },
      'star1_06': { frame: { x: 2000, y: 0, w: 400, h: 400 } },
      'star1_07': { frame: { x: 2400, y: 0, w: 400, h: 400 } },
      'star1_08': { frame: { x: 2800, y: 0, w: 400, h: 400 } },
      'star1_09': { frame: { x: 3200, y: 0, w: 400, h: 400 } },
      'star1_10': { frame: { x: 3600, y: 0, w: 400, h: 400 } },
      'star1_11': { frame: { x: 4000, y: 0, w: 400, h: 400 } },
      'star1_12': { frame: { x: 4400, y: 0, w: 400, h: 400 } },
      'star1_13': { frame: { x: 4800, y: 0, w: 400, h: 400 } },
      'star1_14': { frame: { x: 5200, y: 0, w: 400, h: 400 } },
    },
    meta: { scale: 1 }
  },
  star2_set: {
    frames: {
      'star2_01': { frame: { x: 0, y: 0, w: 400, h: 400 } },
      'star2_02': { frame: { x: 400, y: 0, w: 400, h: 400 } },
      'star2_03': { frame: { x: 800, y: 0, w: 400, h: 400 } },
      'star2_04': { frame: { x: 1200, y: 0, w: 400, h: 400 } },
      'star2_05': { frame: { x: 1600, y: 0, w: 400, h: 400 } },
      'star2_06': { frame: { x: 2000, y: 0, w: 400, h: 400 } },
      'star2_07': { frame: { x: 2400, y: 0, w: 400, h: 400 } },
      'star2_08': { frame: { x: 2800, y: 0, w: 400, h: 400 } },
      'star2_09': { frame: { x: 3200, y: 0, w: 400, h: 400 } },
      'star2_10': { frame: { x: 3600, y: 0, w: 400, h: 400 } },
      'star2_11': { frame: { x: 4000, y: 0, w: 400, h: 400 } },
      'star2_12': { frame: { x: 4400, y: 0, w: 400, h: 400 } },
      'star2_13': { frame: { x: 4800, y: 0, w: 400, h: 400 } },
      'star2_14': { frame: { x: 5200, y: 0, w: 400, h: 400 } },
    },
    meta: { scale: 1 }
  },
  asteroid_set: {
    frames: {
      'asteroid01': { frame: { x: 0, y: 0, w: 100, h: 100 } },
      'asteroid02': { frame: { x: 100, y: 0, w: 100, h: 100 } },
      'asteroid03': { frame: { x: 200, y: 0, w: 100, h: 100 } },
      'asteroid04': { frame: { x: 300, y: 0, w: 100, h: 100 } },
      'asteroid05': { frame: { x: 0, y: 100, w: 100, h: 100 } },
      'asteroid06': { frame: { x: 100, y: 100, w: 100, h: 100 } },
      'asteroid07': { frame: { x: 200, y: 100, w: 100, h: 100 } },
      'asteroid08': { frame: { x: 300, y: 100, w: 100, h: 100 } },
      'asteroid09': { frame: { x: 0, y: 200, w: 100, h: 100 } },
      'asteroid10': { frame: { x: 100, y: 200, w: 100, h: 100 } },
      'asteroid11': { frame: { x: 200, y: 200, w: 100, h: 100 } },
      'asteroid12': { frame: { x: 300, y: 200, w: 100, h: 100 } },
      'asteroid13': { frame: { x: 0, y: 300, w: 100, h: 100 } },
      'asteroid14': { frame: { x: 100, y: 300, w: 100, h: 100 } },
      'asteroid15': { frame: { x: 200, y: 300, w: 100, h: 100 } },
      'asteroid16': { frame: { x: 300, y: 300, w: 100, h: 100 } },
    },
    meta: { scale: 1 }
  },
  planet_set1: {
    frames: {
      'planet01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'planet02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'planet03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'planet04': { frame: { x: 600, y: 0, w: 200, h: 200 } },
      'planet05': { frame: { x: 0, y: 200, w: 200, h: 200 } },
      'planet06': { frame: { x: 200, y: 200, w: 200, h: 200 } },
      'planet07': { frame: { x: 400, y: 200, w: 200, h: 200 } },
      'planet08': { frame: { x: 600, y: 200, w: 200, h: 200 } },
      'planet09': { frame: { x: 0, y: 400, w: 200, h: 200 } },
      'planet10': { frame: { x: 200, y: 400, w: 200, h: 200 } },
      'planet11': { frame: { x: 400, y: 400, w: 200, h: 200 } },
      'planet12': { frame: { x: 600, y: 400, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  planet_set2: {
    frames: {
      'planet13': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'planet14': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'planet15': { frame: { x: 400, y: 0, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  satellite_set: {
    frames: {
      'satellite01': { frame: { x: 0, y: 0, w: 100, h: 100 } },
      'satellite02': { frame: { x: 100, y: 0, w: 100, h: 100 } },
      'satellite03': { frame: { x: 200, y: 0, w: 100, h: 100 } },
      'satellite04': { frame: { x: 300, y: 0, w: 100, h: 100 } },
      'satellite05': { frame: { x: 400, y: 0, w: 100, h: 100 } },
      'satellite06': { frame: { x: 500, y: 0, w: 100, h: 100 } },
      'satellite07': { frame: { x: 600, y: 0, w: 100, h: 100 } },
      'satellite08': { frame: { x: 700, y: 0, w: 100, h: 100 } },
      'satellite09': { frame: { x: 800, y: 0, w: 100, h: 100 } },
      'satellite10': { frame: { x: 900, y: 0, w: 100, h: 100 } },
      'satellite11': { frame: { x: 1000, y: 0, w: 100, h: 100 } },
    },
    meta: { scale: 1 }
  },
  station_set: {
    frames: {
      'station01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'station02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'station03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'station04': { frame: { x: 600, y: 0, w: 200, h: 200 } },
      'station05': { frame: { x: 800, y: 0, w: 200, h: 200 } },
      'station06': { frame: { x: 1000, y: 0, w: 200, h: 200 } },
      'station07': { frame: { x: 1200, y: 0, w: 200, h: 200 } },
      'station08': { frame: { x: 1400, y: 0, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  // Modules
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
      'extractor04': { frame: { x: 0, y: 100, w: 200, h: 100 } },
      'extractor05': { frame: { x: 200, y: 100, w: 200, h: 100 } },
      'extractor06': { frame: { x: 400, y: 100, w: 200, h: 100 } },
      'extractor07': { frame: { x: 0, y: 200, w: 200, h: 100 } },
      'extractor08': { frame: { x: 200, y: 200, w: 200, h: 100 } },
      'extractor09': { frame: { x: 400, y: 200, w: 200, h: 100 } },
    },
    meta: { scale: 1 }
  },
  generator_set: {
    frames: {
      'generator01': { frame: { x: 0, y: 0, w: 200, h: 140 } },
      'generator02': { frame: { x: 200, y: 0, w: 200, h: 140 } },
      'generator03': { frame: { x: 400, y: 0, w: 200, h: 140 } },
      'generator04': { frame: { x: 0, y: 140, w: 200, h: 140 } },
      'generator05': { frame: { x: 200, y: 140, w: 200, h: 140 } },
      'generator06': { frame: { x: 400, y: 140, w: 200, h: 140 } },
      'generator07': { frame: { x: 0, y: 280, w: 200, h: 140 } },
      'generator08': { frame: { x: 200, y: 280, w: 200, h: 140 } },
      'generator09': { frame: { x: 400, y: 280, w: 200, h: 140 } },
    },
    meta: { scale: 1 }
  },
  repair_bot_set: {
    frames: {
      'repair_bot01': { frame: { x: 0, y: 0, w: 200, h: 128 } },
      'repair_bot02': { frame: { x: 200, y: 0, w: 200, h: 128 } },
      'repair_bot03': { frame: { x: 400, y: 0, w: 200, h: 128 } },
      'repair_bot04': { frame: { x: 600, y: 0, w: 200, h: 128 } },
      'repair_bot05': { frame: { x: 800, y: 0, w: 200, h: 128 } },
    },
    meta: { scale: 1 }
  },
  gripper_set: {
    frames: {
      'gripper01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'gripper02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'gripper03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'gripper04': { frame: { x: 600, y: 0, w: 200, h: 200 } },
      'gripper05': { frame: { x: 800, y: 0, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  shield_generator_set: {
    frames: {
      'shield_generator01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'shield_generator02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'shield_generator03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'shield_generator04': { frame: { x: 0, y: 200, w: 200, h: 200 } },
      'shield_generator05': { frame: { x: 200, y: 200, w: 200, h: 200 } },
      'shield_generator06': { frame: { x: 400, y: 200, w: 200, h: 200 } },
      'shield_generator07': { frame: { x: 0, y: 400, w: 200, h: 200 } },
      'shield_generator08': { frame: { x: 200, y: 400, w: 200, h: 200 } },
      'shield_generator09': { frame: { x: 400, y: 400, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
  scanner_set: {
    frames: {
      'scanner01': { frame: { x: 0, y: 0, w: 200, h: 200 } },
      'scanner02': { frame: { x: 200, y: 0, w: 200, h: 200 } },
      'scanner03': { frame: { x: 400, y: 0, w: 200, h: 200 } },
      'scanner04': { frame: { x: 600, y: 0, w: 200, h: 200 } },
    },
    meta: { scale: 1 }
  },
}
