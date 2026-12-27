import { Application } from 'pixi.js'

import { Renderer } from '~/renderer'
import { input } from '~/input/input'
import { loader } from '~/loader/loader'
import { DockingScreen } from '~/screen/docking'
import { HangarScreen } from '~/screen/hangar'
import { LoadingScreen } from '~/screen/loading'
import { ScreenManager } from '~/screen/manager'
import { MenuScreen } from '~/screen/menu'
import { AsteroidSectorScreen } from '~/screen/asteroidSector'
import { StarSystemScreen } from '~/screen/starSystem'
import { log } from '~/service/log'
import { gameState } from '~/state/state'
import { injector } from '~/utils/inject'

import '~/global.css'

/** Share of the boot progress bar owned by the Loader (the Renderer owns the rest). */
const LOADER_WEIGHT = 0.5

const boot = async () => {
  const root = document.querySelector<HTMLDivElement>('#app')!
  const screen = new LoadingScreen()
  screen.mount(root)

  log.post({ mode: 'Starting', text: 'Jettison' })

  try {
    screen.setProgress(0, `Assets 0/${loader.length}`)
    const app = injector.createInstance(Application)
    await app.init({
      background: '#0a0c14',
      resizeTo: window,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
    })
    app.canvas.classList.add('game-canvas')
    root.prepend(app.canvas)
    input.attach(app.canvas)

    let error: Error | null = null

    const loaderStarted = performance.now()
    await loader.load({
      onProgress: (progress) => {
        const loaded = Math.round(progress * (loader.length || 1))
        screen.setProgress(progress * LOADER_WEIGHT, `Assets ${loaded}/${loader.length}`)
      },
      onError: (reason) => { error = reason },
    })
    if (error) throw error
    log.post({ mode: 'Assets', text: `loaded (${loader.length} total) in ${Math.round(performance.now() - loaderStarted)}ms` })

    const rendererStarted = performance.now()
    const renderer = injector.createInstance(Renderer, { app })
    await renderer.init((progress, step, total) => {
      screen.setProgress(LOADER_WEIGHT + progress * (1 - LOADER_WEIGHT), `Renderer ${step}/${total}`)
    })
    log.post({ mode: 'Renderer', text: `initialized in ${Math.round(performance.now() - rendererStarted)}ms` })

    const manager = new ScreenManager(app)
    manager.register('menu', new MenuScreen())
    manager.register('hangar', new HangarScreen(app))
    manager.register('space', new StarSystemScreen())
    manager.register('asteroid', new AsteroidSectorScreen('loose'))
    manager.register('docking', new DockingScreen())
    gameState.set('menu')

    await screen.finish()
  } catch (reason) {
    const error = reason instanceof Error ? reason : new Error(String(reason))
    log.post({ mode: 'boot', text: `Launch failed: ${error.message}`, color: 'red' })
    screen.fail(error.message)
  }
}

void boot()
