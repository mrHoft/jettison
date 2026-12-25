import '~/screen/loading.css'

const FADE_DURATION = 500

/**
 * DOM based boot overlay: it is available before WebGL, so the user sees
 * progress while the Pixi application and the assets are still loading.
 */
export class LoadingScreen {
  private readonly root: HTMLDivElement
  private readonly fill: HTMLDivElement
  private readonly percent: HTMLSpanElement
  private readonly status: HTMLDivElement
  private readonly error: HTMLDivElement
  private progress = 0
  private destroyed = false

  constructor() {
    this.root = document.createElement('div')
    this.root.className = 'loading'
    this.root.innerHTML = `
      <div class="loading__stars"></div>
      <div class="loading__content">
        <div class="loading__title">Jettison</div>
        <div class="loading__subtitle">space jet miner</div>
        <div class="loading__bar"><div class="loading__fill"></div></div>
        <div class="loading__meta">
          <div class="loading__status">Booting</div>
          <div class="loading__percent">0%</div>
        </div>
        <div class="loading__error" hidden></div>
      </div>
    `

    this.fill = this.root.querySelector<HTMLDivElement>('.loading__fill')!
    this.percent = this.root.querySelector<HTMLSpanElement>('.loading__percent')!
    this.status = this.root.querySelector<HTMLDivElement>('.loading__status')!
    this.error = this.root.querySelector<HTMLDivElement>('.loading__error')!
  }

  public mount(parent: HTMLElement) {
    parent.append(this.root)
  }

  /** Progress is clamped to 0..1 and never moves backwards. */
  public setProgress(progress: number, status?: string) {
    const next = Math.max(this.progress, Math.min(1, progress))
    if (next === this.progress && !status) return

    this.progress = next
    const percent = Math.round(next * 100)
    this.fill.style.width = `${percent}%`
    this.percent.textContent = `${percent}%`
    if (status) this.status.textContent = status
  }

  public async finish() {
    if (this.destroyed) return
    this.setProgress(1, 'Ready')
    await nextPaint()
    this.root.classList.add('loading--done')
    await new Promise(resolve => setTimeout(resolve, FADE_DURATION))
    this.destroy()
  }

  public fail(message: string) {
    if (this.destroyed) return
    this.root.classList.add('loading--error')
    this.status.textContent = 'Launch failed'
    this.error.textContent = message
    this.error.hidden = false
  }

  private destroy() {
    if (this.destroyed) return
    this.destroyed = true
    this.root.remove()
  }
}

const nextPaint = () => new Promise<void>(resolve => {
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
})
