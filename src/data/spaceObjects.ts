export const SPACE_OBJECTS = {
  star: {
    alias: ['star1', 'star2'],
    baseSize: [160, 200] as [number, number],
    // colors: [0xffd27a, 0xffb36b, 0xfff1c9, 0xff8f6b, 0xa8d8ff],
    animation: {
      frames: 14,
      frameTime: 90,
      spriteRadius: 100,
    },
  },
  planet: {
    alias: Array.from({ length: 15 }, (_, index) => `planet${String(index + 1).padStart(2, '0')}`),
    baseSize: [64, 80] as [number, number],
    names: [
      'Verdant Prime', 'Aurelia', 'Mirefall', 'Cinderholm',
      'Thalassa', 'Erebus II', 'Solace', 'Nyxara',
      'Kestrel Minor', 'Tycho IV', 'Halcyon', 'Vesper',
      'Oberon', 'Sable', 'Lyra', 'Zephyr',
    ],
    habitableDescriptions: [
      'Habitable world · Landing pad open',
      'Frontier colony · Rare goods market',
      'Temperate moon · Quiet harbor',
      'Outpost settlement · Fuel available',
    ],
    barrenDescriptions: [
      'Barren world · No landing sites',
      'Uninhabitable rock · Orbit only',
      'Toxic atmosphere · No landing sites',
      'Frozen crust · Orbit only',
    ],
  },
  asteroid: {
    alias: Array.from({ length: 16 }, (_, index) => `asteroid${String(index + 1).padStart(2, '0')}`),
    baseSize: 86,
  },
  wormhole: {
    alias: Array.from({ length: 12 }, (_, index) => `wormhole_${String(index + 1).padStart(2, '0')}`),
    baseSize: [22, 26] as [number, number],
    animation: { frameTime: 95 },
    descriptions: [
      'Collapsing wormhole · Emergency transit',
      'Tidal aperture · Unstable readings',
      'Event horizon · Hangar uplink detected',
      'Warped space · Transit window open',
    ],
  },
  satellite: {
    alias: Array.from({ length: 10 }, (_, index) => `satellite${String(index + 1).padStart(2, '0')}`),
    baseSize: [14, 18] as [number, number],
  },
  station: {
    alias: Array.from({ length: 8 }, (_, index) => `station${String(index + 1).padStart(2, '0')}`),
    baseSize: [46, 62] as [number, number],
    names: [
      'Helios Orbital', 'Kestrel Anchorage', 'Tycho Docks', 'Orion Waypoint',
      'Solace Harbor', 'Vesper Gate', 'Cinder Exchange', 'Nyx Bastion',
    ],
    descriptions: [
      'Docking Bay 04 · Systems nominal',
      'Trade concourse · Fuel depot online',
      'Repair cradle ready · Clearance granted',
      'Customs beacon active · Welcome aboard',
    ],
  },
}
