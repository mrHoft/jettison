import { loader } from '~/loader/loader'

class SoundService {
  private sounds: Record<string, AudioBuffer>
  private audioContext: AudioContext
  private control = { volume: 0.5, muted: false }

  constructor() {
    this.sounds = loader.sounds
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
  }

  public get mute() { return this.control.muted }
  public set mute(value: boolean) { this.control.muted = value }

  public get volume() { return this.control.volume }
  public set volume(value: number) {
    this.control.muted = value === 0
    this.control.volume = value
  }

  public async play(name: string) {
    if (this.control.muted) return
    if (!this.sounds[name]) {
      console.warn(`No sound: ${name}`)
      return
    }

    const buffer = this.sounds[name]
    if (!buffer) return

    try {
      const source = this.audioContext.createBufferSource()
      const gainNode = this.audioContext.createGain()
      gainNode.gain.value = this.control.muted ? 0 : this.control.volume
      gainNode.connect(this.audioContext.destination)
      source.buffer = buffer
      source.connect(gainNode)
      source.start(0)

      source.onended = () => {
        source.disconnect()
        gainNode.disconnect()
      }
    } catch (error) {
      console.error('Error playing sound:', error)
    }
  }

  public destroy() {
    this.audioContext.close()
  }
}

export const soundService = new SoundService()
