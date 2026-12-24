import type { Application } from 'pixi.js'

type TSampleFunction = (_props: { app: Application, nav?: HTMLElement }) => Promise<() => void>

export const samples: Record<string, (() => Promise<TSampleFunction>) | null> = {
  misc: null,
  components: null,
  'Icon button': async () => (await import('./iconButton')).default,
  'Indicators': async () => (await import('./indicator')).default,
  ui: null,
  'Ship stats': async () => (await import('./shipStats')).default,
  'Ship hud': async () => (await import('./shipHud')).default,
}
