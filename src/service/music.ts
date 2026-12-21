import { loader } from '~/loader/loader'

class MusicService {
  private music: Record<string, AudioBuffer>
  private audioContext: AudioContext
  private control = { volume: 0.5, muted: false }
  private masterGain: GainNode
  private pendingPlay: string | null = null
  private currentTrack: string | null = null
  private userGestureHandler: (() => void) | null = null
  private resumePromise: Promise<void> | null = null
  private activeSources = new Set<AudioBufferSourceNode>()

  constructor() {
    this.music = loader.music
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)()

    this.masterGain = this.audioContext.createGain()
    this.masterGain.connect(this.audioContext.destination)

    this.attachUserGestureListener()
  }

  public get mute() { return this.control.muted }
  public set mute(value: boolean) {
    this.control.muted = value
    this.updateMasterGain()
    this.syncPlayback()
  }

  public get volume() { return this.control.volume }
  public set volume(value: number) {
    this.control.volume = value
    this.control.muted = value === 0
    this.updateMasterGain()
    this.syncPlayback()
  }

  private get shouldBePlaying() {
    return !this.control.muted && this.control.volume > 0
  }

  private syncPlayback() {
    if (!this.currentTrack) return

    if (this.shouldBePlaying) {
      if (this.activeSources.size === 0) {
        this.startSource(this.currentTrack)
      }
    } else {
      this.stopAllSources()
    }
  }

  private attachUserGestureListener() {
    if (this.audioContext.state === 'running') return
    if (this.userGestureHandler) return

    const resume = () => {
      if (this.audioContext.state === 'running') {
        this.detachUserGestureListener()
        return
      }
      this.audioContext
        .resume()
        .then(() => {
          this.detachUserGestureListener()
          if (this.pendingPlay) {
            const name = this.pendingPlay
            this.pendingPlay = null
            this.play(name)
          }
        })
        .catch((error) => {
          console.error('Failed to resume AudioContext:', error)
        })
    }

    this.userGestureHandler = resume
    document.addEventListener('pointerdown', resume, { passive: true })
    document.addEventListener('keydown', resume)
    document.addEventListener('touchstart', resume, { passive: true })
  }

  private detachUserGestureListener() {
    if (!this.userGestureHandler) return
    const handler = this.userGestureHandler
    document.removeEventListener('pointerdown', handler)
    document.removeEventListener('keydown', handler)
    document.removeEventListener('touchstart', handler)
    this.userGestureHandler = null
  }

  private updateMasterGain() {
    const targetVolume = this.shouldBePlaying ? this.control.volume : 0
    const now = this.audioContext.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now)
    this.masterGain.gain.linearRampToValueAtTime(targetVolume, now + 0.01)
  }

  private stopAllSources() {
    for (const source of this.activeSources) {
      try { source.stop() } catch {/* do nothing */ }
    }
    this.activeSources.clear()
  }

  private startSource(name: string) {
    const buffer = this.music[name]
    if (!buffer) {
      console.warn(`No music: ${name}`)
      return
    }

    try {
      const source = this.audioContext.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(this.masterGain)
      source.start(0)

      this.activeSources.add(source)
      source.onended = () => {
        this.activeSources.delete(source)
        source.disconnect()
      }
    } catch (error) {
      console.error('Error playing music:', error)
    }
  }

  private async transitionTrack(name: string) {
    const fadeTime = 0.3
    const now = this.audioContext.currentTime

    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now)
    this.masterGain.gain.linearRampToValueAtTime(0, now + fadeTime)

    await new Promise(r => setTimeout(r, fadeTime * 1000))
    this.stopAllSources()

    this.startSource(name)

    const targetVol = this.control.volume
    const now2 = this.audioContext.currentTime
    this.masterGain.gain.cancelScheduledValues(now2)
    this.masterGain.gain.setValueAtTime(0, now2)
    this.masterGain.gain.linearRampToValueAtTime(targetVol, now2 + fadeTime)
  }

  public async play(name: string) {
    if (!this.music[name]) {
      console.warn(`No music: ${name}`)
      return
    }

    if (this.currentTrack === name && this.activeSources.size > 0) return
    this.currentTrack = name

    if (!this.shouldBePlaying) {
      this.stopAllSources()
      return
    }

    if (this.audioContext.state !== 'running') {
      this.pendingPlay = name
      this.attachUserGestureListener()
      return
    }

    if (this.activeSources.size > 0) {
      this.transitionTrack(name)
    } else {
      this.startSource(name)
    }
  }

  public async resume() {
    if (this.audioContext.state === 'running') return
    if (this.resumePromise) return this.resumePromise
    this.resumePromise = this.audioContext.resume().finally(() => {
      this.resumePromise = null
    })
    return this.resumePromise
  }

  public destroy() {
    this.detachUserGestureListener()
    this.pendingPlay = null
    this.currentTrack = null
    this.stopAllSources()
    // this.audioContext.close()
  }
}

export const musicService = new MusicService()
