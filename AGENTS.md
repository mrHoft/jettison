# AGENTS.md

Browser 2D space-miner game ("Jettison") built with Vite, TypeScript, and PixiJS v8. No test suite, linter, or CI exists.

## Commands

- `npm run dev` — Vite dev server on port 3000.
- `npm run typecheck` — `tsc -noEmit`.
- `npm run build` — `tsc && vite build`.
- No test runner is configured. Do not invent test commands.

## Current state (verify before relying on it)

- `src/main.ts` boots the game: DOM loading overlay (`src/screen/loading.ts`), Pixi `Application`, `loader.load()`, then `Renderer.init()` (it can use loaded assets); it then registers the state screens and fades the overlay out onto the Menu screen. Renderer's top-level texture monkey-patches are active at import time, before any boot step.
- `src/state/state.ts` — `gameState` singleton (`boot | menu | hangar | space | docking`), `set()`, `onChange()`.
- `src/screen/` — `ScreenManager` swaps a `Screen` (`base.ts`/`types.ts`) per state; `menu.ts`, `hangar.ts`, `space.ts`, `docking.ts` are minimal previews with buttons; `ui.ts` has shared `Button`, `Backdrop` helpers. Screens are built once and kept alive between switches.
- `src/data/` — core types (`types.ts`) and catalogs: `ships.ts`, `units.ts`, `modules.ts`, `minerals.ts`, `sectors.ts`. `DEFAULT_SHIP_ID` is `ship_01`; ship ids match `ship.scheme.ts` and `ships_set` frames.
- Hangar backgrounds are loaded in `src/loader/texture.ts` as `hangar_empty` and `hangar_ship_01`.

## TypeScript / Vite constraints

- `tsconfig.json` has `noEmit`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals`, `noUnusedParameters`:
  - Use `import type` for type-only imports.
  - No constructor parameter properties, enums, or other non-erasable syntax.
- Imports use extensionless paths and `~/...` for `src/...`; use the `paths` alias from `tsconfig.json` instead of parent-relative paths:
  - "backward imports" restricted: `import { clamp } from '../utils/math'`
  - right: `import { clamp } from '~/utils/math'`
- Static files live in `public/`; `src/loader/texture.ts` references them as root paths (`/assets/...`).

## Architecture

- `src/renderer.ts` — `Renderer` wraps a Pixi `Application`. Its module top-level monkey-patches `Assets.get`, `Sprite.from`, and `Texture.from` so missing keys fall back to generated `dummy_asset` / `dummy_texture` (built from `Graphics`, not image files). Therefore `renderer.init()` must run before any sprite/texture lookup. Generated textures and blurred helpers (`pixel`, `blur_rect`, `blur_rect_rounded`, `blur_circle`) are stored in `Assets.cache`, which acts as the global texture registry.
- `src/loader/loader.ts` — singleton `loader`. `load()` first loads raw textures listed in `src/loader/texture.ts`, then parses `spriteSheet.ts` sheets into individual `Assets.cache` entries (frame names such as `ship_01`, `jet_stream_01`). When adding assets, update `texture.ts` for images and `spriteSheet.ts` for frames.
- `src/data/ship.scheme.ts` — `SHIPS` defines 12 ship variants; coordinates are normalized 0..1 anchor points for engine jets and extractors.
- `src/utils/` — shared singletons/helpers:
  - `inject.ts`: custom DI (`inject`, `injector`, `@Injectable()`); resolves classes without explicit provider registration.
  - `storage.local.ts`: singleton localStorage with dot-path keys; store name is currently `Jettison` (legacy name, kept as-is).
  - `router.ts`: history-based router; `frame.ts`: `nextFrame()` yields until after paint (needed between Pixi loading steps).
- `src/service/` — audio singletons: `toneService` (procedural WebAudio, no assets), `soundService` and `musicService` (buffer-based, depend on commented-out loader audio). `log` in `log.ts` is the preferred console wrapper.

## Project conventions

- `docs/GDD.md` is the design spec; `docs/pipeline.md` is the living task plan.
- On "next" prompt pick next available task from docs/pipeline.md, implement, mark as "done" (by changing docs/pipeline.md) and ask for review, testing.
- Use suggested_texture_name for missed textures: it will be replaced by dummy_texture until a new texture will be added.
- Do not install new libraries without asking; implement small utilities or ask first.
- Subtasks can be moved between tasks (by changing docs/pipeline.md).
- Use the `log` service (`LogService`) for console output (greeting, loading, init, etc.) instead of raw `console.log`.
- Do not perform `npm run build` verification.
- Do not perform visual verification with `npm run dev`.
- Avoid using Math library and division operations. Prefer to bitwise operations.
- Use Classes instead of modules with functions.
- Use unified color palette (src/ui/const.ts COLOR) for UI colors (except 0xffffff).
- Define PROPS object with fields for a new component constant parameters instead of defining multiple constants.
