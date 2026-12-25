import { Application, Container, Graphics, Sprite, Rectangle, FederatedMouseEvent } from 'pixi.js'
import { COLOR } from '~/ui/const'

export const SCROLL_DMS = {
  width: 16,
  padding: 3
}

export class Scroll extends Container {
  private app: Application
  private inner: { element: Container, mask: Sprite }
  private scroll: { bg: Graphics, bar: Graphics }
  private dms = { outer: { width: 0, height: 0 }, inner: { width: 0, height: 0 }, scale: 1 }
  private pointer: { posY: number, target: 'inner' | null, scale: number } = { posY: 0, target: null, scale: 1 }

  constructor({ app, inner }: { app: Application, inner: Container }) {
    super()
    this.app = app

    this.inner = {
      element: inner,
      mask: Sprite.from('pixel')
    }
    this.scroll = {
      bg: new Graphics().rect(0, 0, SCROLL_DMS.width, SCROLL_DMS.width).fill(COLOR.c20),
      bar: new Graphics().rect(0, 0, SCROLL_DMS.width - SCROLL_DMS.padding * 2, SCROLL_DMS.width - SCROLL_DMS.padding * 2).fill(COLOR.c40)
    }
    this.scroll.bar
      .on('pointerdown', this.handlers.pointerDown)
      .eventMode = 'static'
    this
      .on('wheel', this.handlers.wheel)
      .on('pointerdown', this.handlers.pointerDown)
      .eventMode = 'static'

    this.inner.element.mask = this.inner.mask
    this.addChild(this.inner.element, this.inner.mask, this.scroll.bg, this.scroll.bar)

    document.addEventListener('viewportScaleChange', this.handlers.viewportScaleChange)
  }

  private handlers = {
    pointerDown: (event: FederatedMouseEvent) => {
      this.pointer.target = event.target !== this.scroll.bar ? 'inner' : null
      this.pointer.posY = event.clientY
      this.app.canvas.addEventListener('pointermove', this.handlers.pointerMove)
      this.app.canvas.addEventListener('pointerup', this.handlers.pointerUp)
    },
    pointerUp: () => {
      this.pointer.target = null
      this.app.canvas.removeEventListener('pointermove', this.handlers.pointerMove)
      this.app.canvas.removeEventListener('pointerup', this.handlers.pointerUp)
    },
    pointerMove: (event: MouseEvent) => {
      const deltaY = event.clientY - this.pointer.posY
      this.pointer.posY = event.clientY
      this.handleScroll(deltaY)
    },
    wheel: (event: WheelEvent) => {
      this.handleScroll(event.deltaY * 0.2)
    },
    viewportScaleChange: (event: Event) => {
      this.pointer.scale = (event as CustomEvent<{ scale: number }>).detail.scale
    }
  }

  private handleScroll = (deltaY: number) => {
    const dy = deltaY / this.pointer.scale
    if (this.pointer.target === 'inner') {
      const y = Math.min(Math.max(this.inner.element.y + dy, this.dms.outer.height - this.dms.inner.height), 0)
      this.scroll.bar.y = SCROLL_DMS.padding - y * this.dms.scale
      this.inner.element.y = y
    } else {
      let y = Math.max(this.scroll.bar.y + dy, SCROLL_DMS.padding)
      if (y + this.scroll.bar.height > this.dms.outer.height - SCROLL_DMS.padding) {
        y = this.dms.outer.height - this.scroll.bar.height - SCROLL_DMS.padding
      }
      this.scroll.bar.y = y
      this.inner.element.y = - (y - SCROLL_DMS.padding) / this.dms.scale
    }
  }

  public scrollToTop() {
    this.inner.element.y = 0
    this.scroll.bar.y = SCROLL_DMS.padding
  }

  public resize = ({ outer, inner }: { outer: { width: number, height: number }, inner: { width: number, height: number } }) => {
    const oldScale = this.dms.scale || 1
    const trackHeight = Math.max(1, outer.height - SCROLL_DMS.padding * 2)
    const scale = inner.height > 0 ? Math.min(trackHeight / inner.height, 1) : 1
    let restoreY = SCROLL_DMS.padding + Math.max(0, this.scroll.bar.y - SCROLL_DMS.padding) * (scale / oldScale)
    this.dms.outer = outer
    this.dms.inner = inner
    this.dms.scale = scale

    this.inner.mask.setSize(outer.width, outer.height)

    this.scroll.bg.x = outer.width - SCROLL_DMS.width
    this.scroll.bg.y = 0
    this.scroll.bg.height = outer.height

    this.scroll.bar.x = outer.width - SCROLL_DMS.width + SCROLL_DMS.padding
    this.scroll.bar.height = (outer.height - SCROLL_DMS.padding * 2) * scale
    if (restoreY + this.scroll.bar.height > outer.height - SCROLL_DMS.padding) {
      restoreY = outer.height - this.scroll.bar.height - SCROLL_DMS.padding
    }
    this.scroll.bar.y = restoreY

    this.inner.element.y = - (restoreY - SCROLL_DMS.padding) / scale

    if (this.dms.inner.height <= this.dms.outer.height) {
      this.scroll.bg.visible = false
      this.scroll.bar.visible = false
    } else {
      this.scroll.bg.visible = true
      this.scroll.bar.visible = true
    }
    this.hitArea = new Rectangle(0, 0, outer.width, outer.height)
  }

  public destroy() {
    [this.inner.mask, ...Object.values(this.scroll)].forEach(el => el.destroy({ context: true }))
    document.removeEventListener('viewportScaleChange', this.handlers.viewportScaleChange)
    this.off('wheel').off('pointerdown')
    super.destroy()
  }
}
