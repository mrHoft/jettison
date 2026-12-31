import { Application } from 'pixi.js'

import { Renderer } from '~/renderer'
import { Sample } from '~/sample/page/page'
import { injector } from '~/utils/inject'

import '~/global.css'

const init = async () => {
  const root = document.querySelector<HTMLDivElement>('#app')!

  const app = injector.createInstance(Application)
  await app.init({
    background: '#0a0c14',
    resizeTo: window,
    antialias: true,
    autoDensity: true,
    resolution: window.devicePixelRatio || 1,
  })
  root.append(app.canvas)
  injector.createInstance(Renderer, { app })

  const sample = new Sample({ app })
  sample.start()
}

void init()
