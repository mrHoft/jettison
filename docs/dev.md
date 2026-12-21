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

## Additional task: Pointer control fix
- Make trust and brake trigger on Pointer drag in ship rotation angle direction.

## Task 5: World & Navigation
- Build procedural sector generator (dense/loose belts, open space, background stars).
- Implement Orbital Stations and Habitable Planets (docking/landing triggers).
- Implement Auto-pilot logic to nearest station.

## Task 6: Ship Customization & Economy
- Implement Unit/Module equipping, energy routing, and stat calculations.
- Build upgrade system (8-step progress bars for base stats).
- Implement economy (buy/sell, credits, fuel costs).

## Task 7: UI/UX Implementation
- Space HUD: Bottom arcs (Speed, Fuel, Hull, Energy), Cargo display, Auto-pilot button, Extractor readiness.
- Hangar UI (Isometric): Ship display, Left menu column, Top-right credits, Bottom stats.
- Menus: Cargo (sell), Ships (buy/switch), Units/Modules (equip/sell), Upgrades (buy).

## Task 8: Visuals, VFX & Audio
- Implement VFX: Lidar circles, Extractor rays (`░▓█▓░` texture), Tractor dotted lines, damage masks.
- Integrate dynamic Synthwave/ambient music (tempo shifts based on fuel/attack).
- Add SFX (collisions, thrusters, extractors).
- Use ToneService for UI sounds.

## Task 9: Meta-Progression & Polish
- Implement death penalty (lose ship/unbanked cargo).
- Add meta-progression (blueprints/rep for permanent unlocks).
- Playtesting and balancing (fuel rates, mining yields, hazard damage).
