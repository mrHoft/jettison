import { Application } from 'pixi.js'

import { samples } from '~/sample/index'
import { StorageLocal } from '~/utils/storage.local'
import { debounce } from '~/utils/throttle'

import styles from '~/sample/sample.module.css'

export class Sample {
  private app: Application
  private nav!: { right: HTMLElement, bottom: HTMLElement }
  private storage: StorageLocal
  private unsubscribe?: () => void
  private spoilers: Record<string, HTMLDetailsElement> = {}
  private buttons: Record<string, HTMLButtonElement> = {}

  constructor({ app }: { app: Application }) {
    this.app = app
    this.storage = new StorageLocal()

    this.createNavButtons()
  }

  public start() {
    this.openAvailableSample()
    this.registerEvents()
  }

  private openAvailableSample() {
    const savedSample = this.storage.get<string>('sample')
    if (savedSample && savedSample in samples) {
      this.openSample(savedSample)
      const spoiler = this.spoilers[savedSample]
      if (spoiler) spoiler.open = true

      return
    }

    const latestSample = Object.keys(samples).pop()
    if (latestSample) this.openSample(latestSample)
  }

  private handleUpdate = debounce(() => {
    this.unsubscribe?.()
    this.openAvailableSample()
  }, 500)

  private registerEvents() {
    window.addEventListener('resize', this.handleUpdate)
  }

  private openSample = (name: string) => {
    const func = samples[name as keyof typeof samples]
    if (typeof func === 'function') {
      this.nav.bottom.setAttribute('style', 'display: none')
      this.app.stage.removeChildren()
      this.unsubscribe?.()
      func().then(sample => sample({ app: this.app, nav: this.nav.bottom }).then(subscription => {
        this.unsubscribe = subscription
      }))
      Object.values(this.buttons).forEach(btn => btn.classList.remove(styles.active))
      this.buttons[name].classList.add(styles.active)
    }
  }

  private createNavButtons() {
    const root = document.querySelector<HTMLDivElement>('#app')!
    const right = document.createElement('nav')
    right.classList.add(styles.nav_right)

    const bottom = document.createElement('nav')
    bottom.classList.add(styles.nav_bottom)

    root.append(right, bottom)
    this.nav = { right, bottom }

    let currentSpoiler: HTMLDetailsElement | null = null

    for (const [name, func] of Object.entries(samples) as [string, unknown][]) {
      if (typeof func === 'function') {
        const button = document.createElement('button')
        button.className = styles.button
        button.textContent = name
        button.addEventListener('click', () => {
          this.storage.set('sample', name)
          this.openSample(name)
        })
        this.buttons[name] = button
        if (currentSpoiler) {
          currentSpoiler.append(button)
          this.spoilers[name] = currentSpoiler
        } else {
          right.append(button)
        }
      } else {
        if (currentSpoiler) right.append(currentSpoiler)

        currentSpoiler = document.createElement('details')
        currentSpoiler.className = styles.spoiler
        const summary = document.createElement('summary')
        summary.textContent = name
        currentSpoiler.append(summary)
      }
    }

    if (currentSpoiler) right.append(currentSpoiler)
  }
}
