import { Assets, Spritesheet, Texture } from 'pixi.js'

import type { ResolvedAsset } from '~/loader/types'
import { assetsTexture } from '~/loader/texture'
import { assetsIcons } from '~/loader/icons'
import { spriteSheet } from '~/loader/spriteSheet'
// import { assetsSounds } from '~/loader/sounds'
// import { assetsMusic } from '~/loader/music'

const assets: ResolvedAsset[] = ([] as ResolvedAsset[]).concat(
  [
    /* Pointer
    { alias: 'pointer.default', src: '/pointer/default.svg' },
    { alias: 'pointer.hand', src: '/pointer/hand.svg' },
    */
  ],
  assetsTexture,
  assetsIcons
)

class Loader {
  public assets: Record<string, string> = {}
  public sounds: Record<string, AudioBuffer> = {}
  public music: Record<string, AudioBuffer> = {}
  public length = assets.length
  public total = 0
  private onProgress?: (_progress: number) => void
  private onError?: (_error: Error) => void

  public load = async ({ onProgress, onError }: { onProgress: (_progress: number) => void, onError: (_error: Error) => void }) => {
    this.onProgress = onProgress
    this.onError = onError

    await this.loadAssets(assets)
    await this.parseSheets()
    // await this.loadSounds()
    // await this.loadMusic()
  }

  private async parseSheets() {
    for (const key of Object.keys(spriteSheet)) {
      const sheetData = spriteSheet[key]
      if (!Assets.cache.has(key)) {
        console.warn('Lost sprite sheet:', key)
        continue
      }
      if (!Assets.cache.has(Object.keys(sheetData.frames)[0])) {
        const sheet = new Spritesheet(Texture.from(key), sheetData)
        await sheet.parse()
        for (const [key, texture] of Object.entries(sheet.textures)) {
          Assets.cache.set(key, texture)
        }
      }
      this.total += 1
      this.onProgress?.(this.total / this.length)
    }
  }

  private loadAssets(assets: ResolvedAsset[]) {
    return Assets.load(assets, () => {
      this.total += 1
      this.onProgress?.(this.total / this.length)
    })
      .then(assets => { this.assets = assets })
      .catch(error => {
        this.onError?.(error)
      })
  }
  /*
  private async loadSounds() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const promises = assetsSounds.map(({ alias, src }) => {
      return fetch(src)
        .then(response => {
          if (!response.ok) {
            throw Error(`HTTP error! status: ${response.status}`)
          }
          return response.arrayBuffer()
        })
        .then(arrayBuffer => {
          return audioContext.decodeAudioData(arrayBuffer)
        })
        .then(audioBuffer => {
          this.sounds[alias] = audioBuffer
          this.total += 1
          // console.log('loaded sound:', alias)
          this.onProgress?.(this.total / this.length)
        })
        .catch(error => this.onError?.(error))
    })

    await Promise.all(promises)
    audioContext.close()
  }

  private async loadMusic() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const promises = assetsMusic.map(({ alias, src }) => {
      return fetch(src)
        .then(response => {
          if (!response.ok) {
            throw Error(`HTTP error! status: ${response.status}`)
          }
          return response.arrayBuffer()
        })
        .then(arrayBuffer => {
          return audioContext.decodeAudioData(arrayBuffer)
        })
        .then(audioBuffer => {
          this.music[alias] = audioBuffer
          this.total += 1
          // console.log('loaded music:', alias)
          this.onProgress?.(this.total / this.length)
        })
        .catch(error => this.onError?.(error))
    })

    await Promise.all(promises)
    audioContext.close()
  }
  */
}

export const loader = new Loader()
