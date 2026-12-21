## Task 1: Architecture & Setup (done)
- Initialize project, version control.
- Make loading screen with progress for Loader, Renderer.
- Define core data structures (`Ship`, `Unit`, `Module`, `Mineral`, `Sector`).
- Set up State for game states (Menu, Hangar, Space, Docking).

## Task 2: Core Flight & Physics (done)
- Create Ship Scheme system (anchor points for Engines, Units, Modules).
- Create 12 ship variants and engine animations (thrust, turn tilt, brake).
- Implement 2D top-down physics (inertia, thrust, braking, turning).
- Implement fuel/energy depletion logic and associated speed/turn penalties.
- Integrate input handling (Keyboard + Pointer drag).

## Task 3: Mining & Interaction (done)
- Implement Asteroid spawning and mineral extraction logic.
- Build Extractor system (range, power, energy cost, raycast targeting).
- Build Tractor Beam system (pull physics, range, energy cost).
- Implement Cargo system (capacity limits, mass affecting ship physics).

## Task 4: Hazards & Damage (done)
- Implement collision detection (Asteroids vs. Ship) and hull damage calculation.
- Add side-impact logic for destroying specific units.
- Implement space anomalies (radiation/energy drain) and meteorite showers (random hull damage).
- Add Auto-repair module logic.

## Task 5: World & Navigation (done)
- Build procedural orbiting star system generator (dense/loose belts, open space, background stars).
- Implement Orbital Stations, Lagrangian point Stations and Habitable Planets (docking/landing triggers).
- Implement Auto-pilot logic to nearest habitable planet/station.
- Textures: planet01-12, satellite01-02, station01-08 (no station textures yet), star01-08 (no star textures yet).
- Orbiting star system: `src/game/starSystem.ts` generates a central star (`star01-08`), 2-4 planets (`planet01-12`, 0-2 `satellite01-02` each), 1-2 asteroid belts and 1-2 orbital stations (`station01-08`) on orbits. `src/game/star.ts` renders the central star; `src/game/locations.ts` orbits planets/satellites/stations around the system center; `src/game/asteroidField.ts` places small (1/5 scale) asteroids in orbiting belts; `src/game/starfield.ts` renders dot-only background stars with slow parallax opposite the ship's flight. Space camera is centered on the ship (ship stays in screen center; the star system layer moves opposite its world position). Habitable planets are landable, stations dockable; both trigger proximity prompts and dock/land directly into the hangar. Auto-pilot flies to the nearest habitable planet or station.

## Task 6: Hangar menu & Economy
- Hangar UI: Left menu column (cargo, ship, unit, module, upgrade, repair, fuel 64x64 icon buttons ).
- Implement economy (credits) by adding icon.credit and player credits value at the top-right corner of hangar UI.
- Implement reusable buy/sell interface.
- Set up "minerals" prices.
- Use "sell" interface to make "cargo" button active.
- Set up "ship" stock.
- Use "buy" interface to make "ship" button active.

## Task 7: Ship Customization
- Implement Unit/Module equipping (use 'ship_scheme' texture), energy routing, and stat calculations.
- Build upgrade system (8-step progress bars for base stats).

## Task 8: UI/UX Implementation
- Space HUD: Bottom arcs (Speed, Fuel, Hull, Energy), Cargo display, Auto-pilot button, Extractor readiness.
- Hangar UI: Ship display, Left menu column, Top-right credits, Bottom stats.
- Menus: Cargo (sell), Ships (buy/switch), Units/Modules (equip/sell), Upgrades (buy).

## Task 9: Visuals, VFX & Audio
- Implement VFX: Lidar circles, Extractor rays (`░▓█▓░` 'texture_ray'), Tractor dotted lines, damage masks.
- Integrate dynamic Synthwave/ambient music (tempo shifts based on fuel/attack).
- Add SFX (collisions, thrusters, extractors).
- Use ToneService for UI sounds.

## Task 10: Meta-Progression & Polish
- Implement death penalty (lose ship/unbanked cargo).
- Add meta-progression (blueprints/rep for permanent unlocks).
- Playtesting and balancing (fuel rates, mining yields, hazard damage).
