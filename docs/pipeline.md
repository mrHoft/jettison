# Development pipeline

## Architecture & Setup (done)
- Initialize project, version control.
- Make loading screen with progress for Loader, Renderer.
- Define core data structures (`Ship`, `Unit`, `Module`, `Mineral`, `Sector`).
- Set up State for game states (Menu, Hangar, Space, Docking).

## Core Flight & Physics (done)
- Create Ship Scheme system (anchor points for Engines, Units, Modules).
- Create 12 ship variants and engine animations (thrust, turn tilt, brake).
- Implement 2D top-down physics (inertia, thrust, braking, turning).
- Implement fuel/energy depletion logic and associated speed/turn penalties.
- Integrate input handling (Keyboard + Pointer drag).

## Mining & Interaction (done)
- Implement Asteroid spawning and mineral extraction logic.
- Build Extractor system (range, power, energy cost, raycast targeting).
- Build Tractor Beam system (pull physics, range, energy cost).
- Implement Cargo system (capacity limits, mass affecting ship physics).

## Hazards & Damage (done)
- Implement collision detection (Asteroids vs. Ship) and hull damage calculation.
- Add side-impact logic for destroying specific units.
- Implement space anomalies (radiation/energy drain) and meteorite showers (random hull damage).
- Add Auto-repair module logic.

## World & Navigation (done)
- Build procedural orbiting star system generator (dense/loose belts, open space, background stars).
- Implement Orbital Stations, Lagrangian point Stations and Habitable Planets (docking/landing triggers).
- Implement Auto-pilot logic to nearest habitable planet/station.
- Textures: planet01-12, satellite01-02, station01-08 (no station textures yet), star01-08 (no star textures yet).
- Orbiting star system: `src/game/starSystem.ts` generates a central star (`star01-08`), 2-4 planets (`planet01-12`, 0-2 `satellite01-02` each), 1-2 asteroid belts and 1-2 orbital stations (`station01-08`) on orbits. `src/game/star.ts` renders the central star; `src/game/locations.ts` orbits planets/satellites/stations around the system center; `src/game/asteroidField.ts` places small (1/5 scale) asteroids in orbiting belts; `src/game/starfield.ts` renders dot-only background stars with slow parallax opposite the ship's flight. Space camera is centered on the ship (ship stays in screen center; the star system layer moves opposite its world position). Habitable planets are landable, stations dockable; both trigger proximity prompts and dock/land directly into the hangar. Auto-pilot flies to the nearest habitable planet or station.

## Hangar menu & Economy (done)
- Hangar UI: Left menu column (cargo, ship, unit, module, upgrade, repair, fuel 64x64 icon buttons ).
- Implement economy (credits) by adding icon.credit and player credits value at the top-right corner of hangar UI.
- Implement reusable buy/sell interface.
- Set up "minerals" prices.
- Use "sell" interface to make "cargo" button active.
- Set up "ship" stock.
- Use "buy" interface to make "ship" button active.
- Hangar: left column of 64x64 `IconButton`s (cargo and ships active; unit/module/upgrade/repair/fuel disabled until later tasks), credits with `icon.credits` top-right, ship overview panel, shared `TradePanel` (`src/screen/panel.ts`) for sell/buy lists, cargo sell (per stack + sell all) using `MINERALS` values, and 12-ship stock with prices in `SHIP_CATALOG` (buy/select).
- `src/game/profile.ts` holds player credits, owned ships, active ship and the shared `CargoHold`; the space screen rebuilds its `PlayerShip` when the active hull changes, so mining cargo persists into the hangar for selling.

## Ship refuel & repair (done)
- Define starting credits, hull repair cost, fuel cost constants in a new src/data/credits.ts
- Change setLabel(label: string) method to setLabel(label: string | Component) in IconButton (src/ui/iconButton.ts).
- Make repair and fuel hangar menu buttons to show repair/fuel cost. Make cost value have COLOR.orange80 color.
- Make repair and fuel buttons to be enabled/disabled depend of player balance.
- Make repair and fuel buttons to repair/refuel in cost of credits.
- `src/data/credits.ts` holds `STARTING_CREDITS`, `HULL_REPAIR_COST` and `FUEL_COST`; `profile` tracks current hull/fuel (synced with the space ship), computes full-repair/refill costs and exposes `repairHull()` / `refuel()`. Hangar repair/fuel buttons show a two-line label with the cost in `COLOR.orange80`, enable only when service is needed and affordable, and update stats after payment.

## Ship Customization (done)
- Implement Unit/Module equipping (use `ship${n}_sketch` 200x200px texture).
- Place slots on sketch depend of anchor points from SHIPS (src/data/ship.scheme.ts)
- Implement stat calculations: energy generation, energy consumption, total weight.
- Build upgrade system (8-step progress bars for base stats).
- Units/Modules and Upgrades hangar menus are active. `profile` owns stored equipment, slot-indexed loadouts (install/unequip/sell, loss on impact), per-hull 8-step upgrades (`src/data/upgrades.ts`), and derived energy generation, energy consumption and total weight (weight reduces thrust/turn). `EquipmentPanel` (`src/screen/equipment.ts`) renders `ship${n}_sketch` with slot markers from `getSlotAnchors()` plus stored gear; `UpgradesPanel` (`src/screen/upgrades.ts`) shows 8-segment progress bars and buy buttons. Generator units (`generator1`, `generator2`) feed `ShipBody`'s generator rate; the space ship rebuilds when loadout/upgrades change.

## UI/UX Implementation (done)
- Space HUD:
  - Sectioned bottom stats arcs (Speed, Fuel, Hull, Energy). Make new sections to appear in green (with delayed tint to normal color) and disappear (damage/consumption) in red.
  - Cargo display (round rect with "capacity used" sections).
  - Remove textual stats.
- Hangar UI:
  - Sectioned bottom stats arcs (reuse Space HUD components but show max values).
  - Cargo display.
  - Remove textual stats.
- `src/ui/shipHud.ts` provides shared `ShipHud` / `StatArc` / `CargoGauge`: 12-section arcs for speed, fuel, hull and energy with a numeric readout under each arc (gains flash `COLOR.green` then settle to normal, losses flash `COLOR.red` before clearing), plus a rounded cargo bar sectioned by capacity and colored by mineral stacks. `StarSystemScreen` feeds live ship/cargo values and moved the controls hint to the top. `src/ui/shipStats.ts` provides the separate Hangar `ShipStats` row in order engine, turn, fuel, cargo, hull, auto_repair, battery: square numeric stat badges, current fuel/hull arcs, cargo gauge, and a battery-style generator gauge (no icon) scaled by generation vs max energy consumption (red when consumption >= generation). Both screens dropped their textual stat readouts.

## UnitStats (done)
- Based on src/ui/indicator/simple.ts, make UnitIndicator component: rounded square with icon and integrity bar at bottom. Public methods:
  - setIcon(icon: string|null). Setting icon to null make indicator to flash red (once) to indicate a unit was lost.
  - setHeat(value:number /* 0-100*/). Fills red gradient background (from 0.2 to 0.8).
  - setIntegrity(value:number /* 0-100*/).
- Create UnitStats component with vertically placed indicators of available unit slots (include empty ones).
- Place UnitStats at the right side of Space HUD, Hangar UI (no update logic in this task).
- Sync UnitIndicator.setIcon with installing/removing modules (EquipmentPanel).
- `src/ui/indicator/unit.ts` provides `UnitIndicator` (icon tile, masked heat gradient fill, integrity bar, one-shot red loss flash via ticker). `src/ui/unitStats.ts` provides `UnitStats` with one indicator per unit slot (including empty ones), mapped from unit type via `unitIcon()` in `src/data/units.ts`. Both screens initialize it on mount and position it in a right-side column (Hangar reserves a right gutter for its panels).

## Extractors overheat (done)
- Make UnitStats to provide public unit: UnitIndicator[].
- Sync UnitIndicator.setIcon with with module destroying (StarSystemScreen).
- Add extractors overheat logic. Working extractors must call UnitStats.unit[n].setHeat(value). Extractor with overheat value>=100 must stop and begin to cool down.
- Make extractors to stop if no enough energy.
- `ExtractorSystem` tracks per-unit heat/overheat lockout, a restart pause after stopping, and unit slot indices from `PlayerShip.unitSlots`; `PROPS.extractor` tunes heat/cool rates, restart delay, `StarSystemScreen.syncUnitHeat()` mirrors heat onto `UnitStats.unit[n]`, icons clear heat when changed/lost, and the system cools all extractors when idle, out of range, overheated or short of battery energy for the step.

## Unit integrity (done)
- Make units to have its own integrity value (0-100).
- Make units to lost integrity on collisions and destroy only if integrity drop <= 0.
- Make auto repair to restore units integrity if hull is full.
- Extend Hangar repair by repairing units (include repair cost calculation: the same price as for hull).
- `PlayerShip` tracks runtime `unitIntegrity` (0..unit weight, with unit weight as each unit's max integrity) parallel to fitted units, `damageUnitsOnSide` reduces side-impacted units and destroys only at zero, and `repairUnits` restores them. Collision unit damage is hull damage scaled by `PROPS.collision.unitDamageScale` (0.15) so light impacts wear units gradually instead of destroying them immediately. `profile` stores slot-aligned integrity, syncs it with space, includes missing unit integrity in `repairCost`, and `repair()` restores hull plus all fitted units. `ModuleSystem` auto_repairs hull first, then unit integrity once hull is full. `UnitStats.setUnits` normalizes profile integrities to 0-100% so both screens show live bars, and collisions report `damaged`/`destroyed` unit impacts.

## Implement ship land/dock/launch mechanics: (done)
  - Change ship velocity to sync movement with planet/dock. The higher delta,- the longer animation.
  - At the same time:
    - Move ship from current position to planet/station x: size * 0.8 , y: 0 (land/dock from side). Or from x: size e* 0.8, y: 0 to x: size * 1.5, y: size * 1.5 for launch.
    - Ship scale animation.
  - Regular controls are disabled during animation.
  - Any pointer/key action stops land/dock and return ship scale (with transition).
  - `src/game/landing.ts` (`LandingSystem`, tuned by `PROPS.landing`) animates docking/landing from the ship's position to `radius * 0.8` on the body's side and launch from there to `radius * 1.5` on both axes, deriving duration from travel distance and syncing ship offset/velocity to the moving orbit. `StarSystemScreen` runs docking/launching with regular controls and gameplay paused, transitions to the hangar after docking completes, launches from the docked body on return, and cancels active animations into a smooth scale recovery when any fresh pointer/key input arrives. Launch begins with the ship rotated `Math.PI / 4`; animation durations are doubled via `PROPS.landing`. Interactive locations expose body `Rectangle` hitboxes with `pointerover`/`pointerout` handlers updating the shared `target.current` (`src/game/target.ts`); pointer-triggered docking requires `target.current === near` with no per-tick hit test, while Space/buttons still work.

## Visuals (done)
- Implement unit VFX:
  - Extractor rays (`░▓█▓░` 'texture_ray' 1x5px stretched to "ray").
  - Tractor Beam: Dotted line with head ('gripper' texture).
- Implement ship VFX:
  - Meteor shower impact animation (explosion_01-16 64x64px).
  - Ship energetic crackle animation while inside a radiation field (crackle_01-09 200x200px).
  - Hull damage mask.
- `src/game/unitVfx.ts` (`UnitVfx`) renders pulsed `texture_ray` beams from extractor anchors with a target ring, plus a two-stage cerulean tractor beam: the beam front travels outward from the ship to the mineral with outward-flowing dots and a moving `gripper`, then the gripper locks on and dots flow back toward the ship while the mineral is pulled in; `StarSystemScreen` hosts it in the world layer and clears it while landing/unmounted. `HazardSystem` plays 16-frame meteor impact explosions near the centered ship on hull hits, and `ShipView` loops the untinted 9-frame radiation crackle over the ship while it is inside the active radiation band. `ShipView` reveals a seeded red damage overlay masked to growing blotches as hull health drops, flashing on fresh damage.

## Asteroid sector (done)
Create AsteroidSectorScreen (similar to src/screen/starSystem.ts):
- Both for SECTOR_KINDS.loose and dense.
- Field with asteroids, each with its own vector, velocity and rotation.
- Handle asteroid collision.
- Enable hazards.
- One animated wormhole (wormhole_01 - 12) in random position.
- Ship and asteroid movement wrap to the screen.
- Ship appears in sector near wormhole using "launch" mechanics.
- Wormhole can be used by "land" and "auto-pilot" mechanics (similar to stations).
- Temporary:
  - Entering wormhole ways to Hangar screen.
  - Add a Wormhole iconButton (icon.wormhole) near the "Launch" button to start loose asteroid belt sector.
- `src/screen/asteroidSector.ts` extends the space flow for free-floating `loose`/`dense` belts: `AsteroidField.populateSector` spawns drifting asteroids scaled by sector density and wraps asteroids/chunks to screen bounds, the ship wraps while flying, and a single random animated `Wormhole` (`src/game/obj/wormhole.ts`) uses the shared launch/docking/autopilot mechanics; entering it opens the hangar with a `wormhole` dock target. The hangar has a `Wormhole` icon button beside Launch that starts the loose belt. Sector hazards use the shared `HazardSystem` (radiation drain and meteor showers selected once per generated sector from `SECTOR_KINDS[kind].hazardCount` using runtime randomness, with screen-space ship coordinates so impacts and radiation track the wrapped ship).

## Floating messages (done)
- injector.createInstance(FloatingMessage, {app}) in ScreenManager.
- inject and add FloatingMessage.element to StarSystemScreen, AsteroidSectorScreen.
- Call FloatingMessage.show for:
  - hull damage (icon.hull, red, damage value).
  - mineral gather (icon.crystal, mineral color, mineral value).
  - unit lost (unit icon, red, no label).
- `ScreenManager` creates the shared `FloatingMessage` via the injector; both space screens reattach `FloatingMessage.element` on mount and set its origin (screen center in open space, the wrapped ship position in asteroid sectors) and `TractorSystem.gathered` reports chunks collected each update. Collisions/meteors show hull damage, tractor pickups show the mineral's value on a crystal icon colored by mineral, and destroyed units show their unit icon with a red outline flash.

## Units/Modules (done)
- Update MODULES (src/data/modules.ts) by adding a new ones:
engine01-08 (module)
turn_engine01-05 (module)
extractor01-09 (unit)
generator01-09 (module)
repair_bot01-05 (module)
gripper01-05 (tractor) (unit)
shield_generator01-09 (module)
scanner01-04 (module)
- Rename and destructure TradeItem (src/screen/components/trade.ts) to StockItem (src/screen/components/stockItem.ts).
- Use unit/module texture for StockItem thumb.
- Use icons icon.weight/icon.power/icon.energy/icon.range for unit/module characteristics.
- `MODULES` now holds `engine`, `turn_engine`, `generator`, `repair_bot`, `shield_generator` and `scanner` sets (with `MODULE_ICONS` / `moduleIcon`), `UNITS` holds `extractor` and `tractor` (`gripper`) tiers, and defaults use `extractor01` + `gripper01` and `repair_bot01`. Generator energy now comes from fitted generator modules and repair bots use the `repair_bot` module type. `StockItem` (`src/screen/components/stockItem.ts`) is the extracted reusable row: equipment rows use the item texture as thumb, show description, credit-icon price, and weight/power/energy/range icon characteristics.

## Units/Modules menu update (done)
Slots in ship scheme:
- Draw unit icons (shield, scanner, tractor, extractor, fuel_tank, generator, engine, turn_engine, repair) instead of text.
- Remove color.
Unit/module list:
- Use StockItem to make the same view as in trade (+ equip button).
- `EquipmentPanel` slot markers render neutral tiles with `unitIcon`/`moduleIcon` icons (no per-type color accents), and stored unit/module rows are `StockItem` views with thumbnail, description, characteristics, sell price and stacked Sell/Equip actions (new optional secondary action support in `StockItem`, shared `equipmentCharacteristics` helper, wider equipment panel / smaller sketch to fit the fuller rows).

## Audio
- Integrate dynamic Synthwave/ambient music (tempo shifts based on fuel/attack).
- Add SFX (collisions, thrusters, extractors).
- Use ToneService for UI sounds.

## Meta-Progression & Polish
- Implement death penalty (lose ship/unbanked cargo).
- Add meta-progression (blueprints/rep for permanent unlocks).
- Playtesting and balancing (fuel rates, mining yields, hazard damage).
