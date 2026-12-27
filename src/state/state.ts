export const GAME_STATES = ['boot', 'menu', 'hangar', 'space', 'asteroid', 'docking'] as const

export type GameState = (typeof GAME_STATES)[number]

export type StateListener = (state: GameState, previous: GameState) => void

class StateService {
  private state: GameState = 'boot'
  private readonly listeners = new Set<StateListener>()

  public get current(): GameState {
    return this.state
  }

  public set(state: GameState) {
    if (state === this.state) return
    const previous = this.state
    this.state = state
    for (const listener of this.listeners) listener(state, previous)
  }

  public is(state: GameState) {
    return this.state === state
  }

  /** Returns an unsubscribe function. */
  public onChange(listener: StateListener) {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
}

export const gameState = new StateService()
