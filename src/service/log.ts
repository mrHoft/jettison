type TColor = 'black' | 'red' | 'green' | 'yellow' | 'blue' | 'magenta' | 'cyan'
interface MessageData { mode: string, text: string, color?: TColor }

class LogService {
  private getColor(color: TColor) {
    switch (color) {
      case ('black'): return '\x1b[40m'
      case ('red'): return '\x1b[41m\x1b[30m'
      case ('green'): return '\x1b[42m\x1b[30m'
      case ('yellow'): return '\x1b[43m\x1b[30m'
      case ('magenta'): return '\x1b[45m\x1b[30m'
      case ('cyan'): return '\x1b[46m\x1b[30m'
      default: return '\x1b[44m'
    }
  }

  public post(data: MessageData) {
    if (!data.mode.length || !data.text.length) return
    const mode = `${data.mode.at(0)?.toUpperCase()}${data.mode.slice(1)}`
    const text = data.text.replace(/((?:\s|^)[\d/:.:()]+(?:ms)?(?:\s|$))/g, '\x1b[33m$1\x1b[0m')
    console.log(`${this.getColor(data.color || 'blue')}${mode}\x1b[0m ${text}`)
  }
}

export const log = new LogService()
