import { Container, type Application, type Ticker } from 'pixi.js'

import { log } from '~/service/log'
import { gameState, type GameState } from '~/state/state'
import type { Screen } from '~/screen/types'
import { FloatingMessage } from '~/ui/message'
import { injector } from '~/utils/inject'

/** Switches screens in response to game state changes and forwards resize/tick. */
export class ScreenManager {
  private readonly app: Application
  private readonly root = new Container()
  private readonly screens = new Map<GameState, Screen>()
  private current: Screen | null = null
  private currentState: GameState | null = null

  constructor(app: Application) {
    this.app = app
    this.root.label = 'screens'
    app.stage.addChild(this.root)
    injector.createInstance(FloatingMessage, { app })
    app.ticker.add(this.tick)
    app.renderer.on('resize', this.resize)
    gameState.onChange(this.switch)
  }

  public register(state: GameState, screen: Screen) {
    this.screens.set(state, screen)
    if (state === gameState.current) this.switch(state)
  }

  private switch = (state: GameState) => {
    if (state === this.currentState) return

    if (this.current) {
      this.current.unmount()
      this.current = null
    }
    this.currentState = state

    const screen = this.screens.get(state)
    if (!screen) {
      log.post({ mode: 'state', text: `No screen registered for "${state}"`, color: 'yellow' })
      return
    }

    screen.mount(this.root)
    screen.layout(this.app.screen.width, this.app.screen.height)
    this.current = screen
    log.post({ mode: 'state', text: `Entered ${state}` })
  }

  private resize = (width: number, height: number) => {
    this.current?.layout(width, height)
  }

  private tick = (ticker: Ticker) => {
    this.current?.update?.(ticker.deltaMS)
  }
}
