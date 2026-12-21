# Development pipeline
- Bundler: Vite
- WebGL engine: pixi.js
- Pick next available phase, implement, mark as "done" (by changing this document) and ask for review, testing.
- Use Graphics.rect for missed textures.
- Do not install new libraries: implement own solutions for light utils or ask for required modules.
- Tasks can be moved between phases (by changing this document).
- Use LogService for console logs (greeting, loading, initialization, etc.)

## Phase 1: Architecture & Setup
*   Initialize project, version control. (done)
*   Make loading screen with progress for Loader, Renderer.
*   Define core data structures (`Ship`, `Unit`, `Module`, `Mineral`, `Sector`).
*   Set up State for game states (Menu, Hangar, Space, Docking).

## Phase 2: Core Flight & Physics
*   Create Ship Scheme system (anchor points for Engines, Units, Modules). (done)
*   Create 12 ship variants and engine animations (thrust, turn tilt, brake).
*   Implement 2D top-down physics (inertia, thrust, braking, turning).
*   Implement fuel/energy depletion logic and associated speed/turn penalties.
*   Integrate input handling (Keyboard + Pointer drag).

## Phase 3: Mining & Interaction
*   Implement Asteroid spawning and mineral extraction logic.
*   Build Extractor system (range, power, energy cost, raycast targeting).
*   Build Tractor Beam system (pull physics, range, energy cost).
*   Implement Cargo system (capacity limits, mass affecting ship physics).

## Phase 4: Hazards & Damage
*   Implement collision detection (Asteroids vs. Ship) and hull damage calculation.
*   Add side-impact logic for destroying specific units.
*   Implement space anomalies (radiation/energy drain) and meteorite showers (random hull damage).
*   Add Auto-repair module logic.

## Phase 5: World & Navigation
*   Build procedural sector generator (dense/loose belts, open space, background stars).
*   Implement Orbital Stations and Habitable Planets (docking/landing triggers).
*   Implement Auto-pilot logic to nearest station.

## Phase 6: Ship Customization & Economy
*   Implement Unit/Module equipping, energy routing, and stat calculations.
*   Build upgrade system (8-step progress bars for base stats).
*   Implement economy (buy/sell, credits, fuel costs).

## Phase 7: UI/UX Implementation
*   Space HUD: Bottom arcs (Speed, Fuel, Hull, Energy), Cargo display, Auto-pilot button, Extractor readiness.
*   Hangar UI (Isometric): Ship display, Left menu column, Top-right credits, Bottom stats.
*   Menus: Cargo (sell), Ships (buy/switch), Units/Modules (equip/sell), Upgrades (buy).

## Phase 8: Visuals, VFX & Audio
*   Implement VFX: Lidar circles, Extractor rays (`░▓█▓░` texture), Tractor dotted lines, damage masks.
*   Integrate dynamic Synthwave/ambient music (tempo shifts based on fuel/attack).
*   Add SFX (collisions, thrusters, extractors).
*   Use ToneService for UI sounds.

## Phase 9: Meta-Progression & Polish
*   Implement death penalty (lose ship/unbanked cargo).
*   Add meta-progression (blueprints/rep for permanent unlocks).
*   Playtesting and balancing (fuel rates, mining yields, hazard damage).
