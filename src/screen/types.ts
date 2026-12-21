import type { Container } from 'pixi.js'

/** A game state view. The ScreenManager mounts one screen per game state. */
export interface Screen {
  /** Attach the screen to the given stage container. */
  mount(root: Container): void
  /** Detach and dispose everything the screen created. */
  unmount(): void
  /** Fit to the new viewport size (px). Called after mount and on every resize. */
  layout(width: number, height: number): void
  /** Called every frame while mounted. */
  update?(deltaMS: number): void
}
