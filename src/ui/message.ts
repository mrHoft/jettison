import { Application, Container, Graphics, Sprite, Text } from 'pixi.js'
import { BorderFilter } from '~/filters/border'
import { toneService } from '~/service/tone'

const PROPS = { size: 18, gap: 4, delay: 3000, shift: { x: 65, y: -40 }, step: 0.4 }

const textStyle = { fontFamily: 'sans-serif', fontSize: 14, fill: 0xffffff }

interface FloatingMessageData {
  icon?: Graphics | Sprite
  text?: string
  color?: number
  sound?: string
  delay?: number
}

interface FloatingMessageParams {
  icon?: { element: Graphics | Sprite, width: number, height: number, scale: number, sign: number }
  text?: string
  label?: Text
  element: Container
  timestamp: number
  width: number
  height: number
  delay: number
  repeat: number
  signature: FloatingMessageData
}

const isSameIcon = (a?: Graphics | Sprite, b?: Graphics | Sprite) => {
  if (a === b) return true
  if (a instanceof Sprite && b instanceof Sprite) return a.texture === b.texture
  return false
}

export class FloatingMessage {
  private app: Application
  private component: Container
  private colorFilter: BorderFilter
  private messages: FloatingMessageParams[] = []
  private coord = { cx: 0, cy: 0, width: PROPS.size }
  public get element() { return this.component }

  constructor({ app }: { app: Application }) {
    this.app = app
    this.component = new Container()
    this.colorFilter = new BorderFilter(2)
    this.component.zIndex = 9999
  }

  public show = (data: FloatingMessageData) => {
    const timestamp = performance.now()
    const previous = this.messages.at(-1)

    if (previous && this.isSameMessage(previous.signature, data)) {
      previous.repeat += 1
      previous.timestamp = timestamp
      previous.element.alpha = 1
      if (previous.icon && data.color && !data.text) {
        this.colorFilter.setColor(data.color)
        previous.icon.element.filters = [this.colorFilter]
      }
      this.updateLabel(previous)
      this.coord.width = previous.width
      this.layout()
      toneService.play(data.sound || 'p2')
      return
    }

    const element = new Container()
    let width = 0, height = 0
    let icon: { element: Graphics | Sprite, width: number, height: number, scale: number, sign: number } | undefined
    if (data.icon) {
      const ar = data.icon.width / data.icon.height
      width = Math.min(PROPS.size * ar, PROPS.size * 1.5)
      height = width / ar
      icon = { element: data.icon, width, height, scale: 1, sign: 1 }
      data.icon.setSize(width, height)
      if (data.icon instanceof Sprite) {
        data.icon.anchor.set(0.5)
        data.icon.position.set(width / 2, height / 2)
      }
      if (data.color && !data.text) {
        this.colorFilter.setColor(data.color)
        data.icon.filters = [this.colorFilter]
      }
      element.addChild(data.icon)
    }
    let label: Text | undefined
    if (data.text) {
      label = new Text({ text: data.text, style: { ...textStyle, fontSize: PROPS.size * 0.75, fill: data.color || textStyle.fill } })
      label.eventMode = 'none'
      label.x = width + PROPS.gap
      element.addChild(label)
      width += (PROPS.gap + label.width)
    }

    this.coord.width = width
    this.component.addChild(element)
    const length = this.messages.length
    this.messages.push({
      element, timestamp, width, height, icon, label, repeat: 1, text: data.text, delay: data.delay || PROPS.delay,
      signature: { icon: data.icon, text: data.text, color: data.color, sound: data.sound, delay: data.delay },
    })
    this.layout()
    if (length === 0) {
      this.app.ticker.add(this.messageTicker)
    }
    toneService.play(data.sound || 'p2')
  }

  private isSameMessage = (previous: FloatingMessageData, data: FloatingMessageData) =>
    previous.text === data.text &&
    previous.color === data.color &&
    previous.sound === data.sound &&
    previous.delay === data.delay &&
    isSameIcon(previous.icon, data.icon)

  private layout = () => {
    const length = this.messages.length
    this.messages.forEach((data, i) => {
      data.element.x = (this.coord.width - data.width) / 2 - this.coord.width / 2
      data.element.y = -(length - i) * (PROPS.size + PROPS.gap)
    })
  }

  private updateLabel = (data: FloatingMessageParams) => {
    const label = data.label || this.createLabel(data)
    label.text = data.text ? `x${data.repeat} ${data.text}` : `x${data.repeat}`
    data.width = (data.icon ? data.icon.width : 0) + PROPS.gap + label.width
  }

  private createLabel = (data: FloatingMessageParams) => {
    const label = new Text({
      text: '',
      style: { ...textStyle, fontSize: PROPS.size * 0.75, fill: data.signature.color || textStyle.fill },
    })
    label.eventMode = 'none'
    label.x = data.icon ? data.icon.width + PROPS.gap : 0
    data.element.addChild(label)
    data.label = label
    return label
  }

  private messageTicker = () => {
    const now = performance.now()

    for (let i = this.messages.length - 1; i >= 0; i--) {
      const data = this.messages[i]

      if (data.icon && data.icon.sign !== 0) {
        // Bounce
        data.icon.scale += 0.025 * data.icon.sign
        if (data.icon.scale >= 1.5) data.icon.sign = -1
        if (data.icon.scale <= 1) data.icon.sign = 0
        data.icon.element.setSize(data.icon.width * data.icon.scale, data.icon.height * data.icon.scale)
      } else if (data.timestamp + data.delay * 1.5 < now) {
        // Destroy
        this.component.removeChild(data.element)
        data.element.destroy({ children: true, context: true })
        this.messages.splice(i, 1)
      } else if (data.timestamp + data.delay < now) {
        // Fly up
        const deltaTime = now - data.timestamp - data.delay
        data.element.alpha = Math.max(0, 1 - deltaTime / (data.delay >> 1))
        data.element.y -= PROPS.step
        if (data.icon) data.icon.element.filters = null
      }
    }

    if (this.messages.length === 0) {
      this.app.ticker.remove(this.messageTicker)
    }
  }

  public setOrigin = (x: number, y: number) => {
    this.component.position.set(x + PROPS.shift.x, y + PROPS.shift.y)
  }

  public destroy() {
    this.app.ticker.remove(this.messageTicker)
    this.messages.forEach(data => data.element.destroy({ children: true }))
    this.component.destroy({ children: true })
  }
}
