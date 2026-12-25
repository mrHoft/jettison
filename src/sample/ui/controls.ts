export class Controls {
  private btns: Record<string, HTMLElement> = {}
  private handleClick: (_key: string) => void

  constructor({ nav, handleClick, items, defaultItem }: { nav?: HTMLElement, handleClick: (_key: string) => void, items: string[], defaultItem?: string }) {
    this.handleClick = handleClick

    const container = document.createElement('div')

    const btns = items.map(key => {
      const button = document.createElement('button')
      button.innerText = key.replace('apparel.', '')
      button.addEventListener('click', () => {
        this.handleSelect(key)
        this.handleClick(key)
      })
      this.btns[key] = button
      return button
    })
    container.append(...btns)
    if (defaultItem) this.handleSelect(defaultItem)

    nav?.removeAttribute('style')
    nav?.replaceChildren(container)
  }

  private handleSelect = (key: string) => {
    Object.values(this.btns).forEach(btn => btn.removeAttribute('style'))
    Object.assign(this.btns[key].style, { backgroundColor: '#4a9eff', border: '2px solid #4a9eff', borderRadius: '2px' })
    this.btns[key].classList.add('styles.active')
    this.handleClick(key)
  }
}
