import { Container } from 'pixi.js'

import type { Screen } from '~/screen/types'

/**
 * Shared lifecycle for screens. The layer and its children are built once and
 * kept alive between visits: unmounting only detaches the layer from the stage.
 */
export abstract class ScreenBase implements Screen {
  protected abstract readonly name: string
  protected readonly layer = new Container()
  private built = false
  private mounted = false

  public mount(root: Container) {
    if (this.mounted) return
    if (!this.built) {
      this.layer.label = `screen:${this.name}`
      this.build(this.layer)
      this.built = true
    }
    root.addChild(this.layer)
    this.mounted = true
    this.onMount()
  }

  public unmount() {
    if (!this.mounted) return
    this.layer.removeFromParent()
    this.mounted = false
    this.onUnmount()
  }

  public layout(width: number, height: number) {
    if (this.mounted) this.onLayout(width, height)
  }

  public update(deltaMS: number) {
    if (this.mounted) this.onUpdate(deltaMS)
  }

  protected abstract build(layer: Container): void
  protected abstract onLayout(width: number, height: number): void
  protected onMount() {}
  protected onUnmount() {}
  protected onUpdate(_deltaMS: number) {}
}
