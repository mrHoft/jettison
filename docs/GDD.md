# "Jettison" - Game Design Document
**Genre:** Rogue-like Space Miner / Arcade Flight
**Inspiration:** Space Rangers, Asteroids, FTL
**Art Style:** Clean 2D art top-down

## 1. Overview & Core Loop
Pilot a customizable space jet to mine asteroids, manage resources, and survive hazards.
**Rogue-like Loop:**
1. **Deploy:** Launch from station with limited fuel.
2. **Mine & Survive:** Gather minerals, avoid hazards, manage hull/fuel.
3. **Extract:** Return to station before fuel depletes.
4. **Upgrade:** Sell cargo, refuel, repair ship, buy units/modules/upgrades.
5. **Death/Penalty:** If destroyed, lose the ship and unbanked cargo. Meta-progression (blueprints/rep) unlocks new starting ships or permanent hangar upgrades.

## 2. Gameplay Mechanics
### Flight & Physics
- **Thrust/Braking:** Accelerate/decelerate. Inertia applies. Flight speed halves without fuel.
- **Turning:** Rotates ship. Turn speed halves without fuel.
- **Fuel & Energy:** Fuel depletes over time/thrust. Energy depletes based on active Units/Modules. Generator stops if fuel = 0. Units stop if energy = 0.
- **Land/dock/launch mechanics:**
  - Change ship velocity to sync movement with planet/dock. The higher delta,- the longer animation.
  - At the same time:
    - Move ship from current position to planet/station x: size * 0.8 , y: 0 (land/dock from side). Or from x: size e* 0.8, y: 0 to x: size * 1.5, y: size * 1.5 for launch.
    - Ship scale animation.
  - Controls are disabled during animation.

### Mining & Interaction
- **Extractors:** Active mining tools. Require energy. Have "Range" and "Power" (yield speed).
- **Tractor Beam:** Pulls mined minerals into cargo. Has "Range".
- **Cargo:** Limited physical space. The greater the load, the lower thrust/turn speed.

### Damage & Hazards
- **Collisions:** Asteroid impacts damage hull and fitted units on the impacted side. Each unit's max integrity equals its weight; units are destroyed only when integrity reaches zero.
- **Hazards:** Space anomalies (radiation drains energy), micro-meteorite showers (random hull damage).
- **Repair:** Passive auto-repair restores hull, then unit integrity once hull is full; hangar services restore both.

## 3. Controls
- **Turn:** `A`/`D` or `Left`/`Right` keys.
- **Thrust:** `W` or `Up` keys.
- **Brake:** `S` or `Down` keys.
- **Action:** `Space` or Pointer down (targets nearest asteroid in Extractor range).
- A held-down pointer sets the direction of movement:
  - if direction is not match vector between ship and pointer position then ship turns.
  - at the same time: if pointer is ahead of the ship (> ship size / 2) then thrust.
  - if pointer is behind of the ship (> ship size / 2) then brake.
  - add "turn-ignore" delta angle (ahead: Math.PI * 0.05, behind: Math.PI * 0.5) to prevent ship shaking while pointer is already +/- ahead/behind of the ship.

## 4. World & Locations
- **Space (Top-Down 2D):** Procedurally generated star system with star in center, orbits with planets and 1-2 asteroid belts. Some planets can have up to 2 satellites. All objects slowly moves by its orbits. Ship movement actually moves star system: ship stays in center of the screen. Far stars at background are not moving.
- **Habitable Planets:** Landable. Contain unique hangars, rare markets, or lore.
- **Orbital Stations:** Dockable. Primary hubs for trading and upgrading.
- **Lagrangian point Stations:** Dockable. Primary hubs for trading and upgrading.

## 5. Ship Customization
Ships have predefined anchor points for Engines, Units (Active), and Modules (Passive).

### Units (Active Systems - Require Energy)
- **Extractors:** Mining lasers/drills.
- **Tractor Beam:** Pulls cargo.
- **Thrusters:** Main and side engines.
- **Energy Generator:** Generates energy.
- **Shield Generator:** Absorbs hull damage.

### Modules (Passive Systems - Require Energy)
- **Auto-Repair:** Slowly restores hull, then unit integrity when hull is full.
- **Signal Amplifiers:** Boost Extractor/Tractor range.
- **Mineral Scanner:** Highlights high-value asteroids on HUD.
- **Lidar:** Shows extractors, scanner, tractor beam range on HUD.

### Upgrades (Ship Stats)
Hull capacity, Cargo size, Unit/Module slot counts. Upgraded via hangar credits.

## 6. Visuals & Effects
### Space Ship (Top-Down)
- 12 ship variants (defined in `ship.scheme.ts`).
- **Engines:** Main (wide or two narrow), Turn (two thin, rotated -45° and -315°).
- **Animations:** Thrust (main), Turning (side + `scale.x` tilt effect), Braking (both side).
- **Damage:** "Damage" filter/mask applied to ship sprite.

### Unit Visual Effects
- **Lidar:** Thin dotted circle (extraction/scanner/tractor beam range).
- **Extractors:** `░▓█▓░` 1x5px texture stretched into a "ray".
- **Tractor Beam:** Dotted line to target with head ('gripper' texture).

### Hazard Visual Effects
- Meteor shower impact animation.
- Ship energetic crackle animation while inside a radiation field.

## 7. UI / UX
### Space HUD
- **Center:** Player jet.
- **Bottom Arcs:** Speed, Thrust, Fuel, Hull, Energy (sectioned).
- **Bottom-Center:** Cargo capacity.
- **Top-Left:** Round player stats button.
- **Top-Right:** Auto-pilot to nearest station button.
- **Bottom-Right column:** Extractor readiness (icon + progress),

### Hangar UI
- **Center:** Isometric ship on parking pad.
- **Left Column:** Menu buttons (Cargo, Ships, Units, Modules, Upgrades, Refuel, Repair).
- **Top-Right:** Credits display.
- **Bottom:** Ship stats (Cargo, Hull, Fuel, Energy, Speed).

## Unit/Module list item
- Image.
- Name.
- Characteristics: numeric values with icon.weight/icon.power/icon.energy/icon.range.
- Description.
- Price with icon.credits. Sell price: price / 2 * integrity / weight.

### Menus
- **Cargo:** List of minerals/items. Click to sell. "Sell All" button.
- **Ships:** List of 12 ships (thumbnail, slots, cost).
- **Units/Modules:**
  - *Left:* Ship scheme with installed items (click to uninstall to cargo). Stored items at bottom (click to sell).
  - *Right:* Shop list (thumbnail, energy cost, range, power, price).
- **Upgrades:** List of base stats. 8-step progress bar per stat. `+` button to buy next level and upgrade cost.

## 8. Audio
- **Music:** Synthwave/ambient space tracks. Tempo increases when fuel is low or under attack.
- **SFX:**
  - *UI:* Crisp, mechanical clicks and hums.
  - *Gameplay:* Muffled thuds for collisions, high-pitched whine for Extractors, heavy bass rumble for main thrusters.
