import type { Application } from 'pixi.js'

type TSampleFunction = (_props: { app: Application, nav?: HTMLElement }) => Promise<() => void>

export const samples: Record<string, (() => Promise<TSampleFunction>) | null> = {
  'Star system': null,
  'System star': async () => (await import('~/sample/star')).default,
  components: null,
  'Icon button': async () => (await import('~/sample/iconButton')).default,
  'Indicators': async () => (await import('~/sample/indicator')).default,
  ui: null,
  'Ship stats': async () => (await import('~/sample/shipStats')).default,
  'Ship hud': async () => (await import('~/sample/shipHud')).default,
  'Ship': null,
  'Ship grid': async () => (await import('~/sample/ship')).default,
}
