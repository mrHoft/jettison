interface SoundConfig {
  frequency: number
  duration: number
  volume: number
  type: OscillatorType
  fadeOut?: boolean
  delay?: number
}

class ToneService {
  private audioContext: AudioContext
  private masterGain: GainNode
  private control = { volume: 0.5, muted: false }
  private isPlaying = ''
  private sounds: Record<string, SoundConfig[]> = {
    p2: [
      { frequency: 200, duration: 0.1, volume: 0.3, type: 'sine' },
      { frequency: 300, duration: 0.3, volume: 0.3, type: 'sine', fadeOut: true }
    ],
    tt: [
      { frequency: 180, duration: 0.05, volume: 0.2, type: 'sine' },
      { frequency: 220, duration: 0.05, volume: 0.2, type: 'sine', delay: 0.04 }
    ],
    tap: [
      { frequency: 200, duration: 0.04, volume: 0.2, type: 'sine' }
    ],
    pum: [
      { frequency: 600, duration: 0.3, volume: 0.3, type: 'sine', fadeOut: true }
    ],
    ta: [
      { frequency: 800, duration: 0.5, volume: 0.3, type: 'square', fadeOut: true }
    ],
    reject: [
      { frequency: 150, duration: 0.2, volume: 0.3, type: 'sawtooth' }
    ],
    tick: [
      { frequency: 400, duration: 0.02, volume: 0.2, type: 'sine' }
    ],
    trin: [
      { frequency: 1200, duration: 0.02, volume: 0.15, type: 'sine' },
      { frequency: 1000, duration: 0.02, volume: 0.13, type: 'sine', delay: 0.03 },
      { frequency: 800, duration: 0.025, volume: 0.12, type: 'sine', delay: 0.06 }
    ],
    gems: [
      { frequency: 2000, duration: 0.015, volume: 0.12, type: 'sine' },
      { frequency: 2500, duration: 0.02, volume: 0.10, type: 'sine', delay: 0.02 },
      { frequency: 3000, duration: 0.025, volume: 0.08, type: 'sine', delay: 0.04 },
      { frequency: 3500, duration: 0.03, volume: 0.07, type: 'sine', delay: 0.06 }
    ],
    roll: [
      { frequency: 300, duration: 0.04, volume: 0.20, type: 'sine' },
      { frequency: 250, duration: 0.05, volume: 0.18, type: 'sine', delay: 0.05 },
      { frequency: 200, duration: 0.06, volume: 0.15, type: 'sine', delay: 0.10 },
      { frequency: 150, duration: 0.08, volume: 0.12, type: 'sine', delay: 0.16 }
    ]
  }

  public get soundNames() { return Object.keys(this.sounds) }

  constructor() {
    this.audioContext = new AudioContext()
    this.masterGain = this.audioContext.createGain()
    this.masterGain.connect(this.audioContext.destination)
  }

  private playTone(config: SoundConfig, startTime: number): number {
    const oscillator = this.audioContext.createOscillator()
    const gainNode = this.audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.masterGain)

    oscillator.type = config.type
    oscillator.frequency.value = config.frequency
    gainNode.gain.value = config.volume

    const now = this.audioContext.currentTime + startTime

    if (config.fadeOut) {
      gainNode.gain.setValueAtTime(config.volume, now)
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + config.duration)
    } else {
      gainNode.gain.setValueAtTime(config.volume, now)
      gainNode.gain.setValueAtTime(config.volume, now + config.duration - 0.01)
      gainNode.gain.linearRampToValueAtTime(0.001, now + config.duration)
    }

    oscillator.start(now)
    oscillator.stop(now + config.duration)

    return config.duration
  }

  public async play(soundName: string): Promise<number> {
    if (this.control.muted || this.isPlaying === soundName) return -1
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume()
    }

    const configs = this.sounds[soundName]
    if (!configs || configs.length === 0) return -1

    this.isPlaying = soundName
    let totalDuration = 0
    let cumulativeDelay = 0

    for (const config of configs) {
      const delay = config.delay || 0
      const startTime = cumulativeDelay + delay

      this.playTone(config, startTime)

      cumulativeDelay += config.duration + delay
      totalDuration = Math.max(totalDuration, startTime + config.duration)
    }

    setTimeout(() => { this.isPlaying = '' }, totalDuration * 1000)
    return totalDuration
  }

  public set volume(volume: number) {
    this.control.volume = Math.min(1, volume)
    this.masterGain.gain.value = Math.max(0, this.control.volume)
  }

  public set mute(value: boolean) {
    this.control.muted = value
  }
}

export const toneService = new ToneService()
