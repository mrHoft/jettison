export function logErrorStack(error: Error, { verbose = false }: { verbose?: boolean } = {}) {
  if (!error.stack) {
    console.error('Error: No stack trace available')
    return
  }

  const stackLines = error.stack.split('\n')

  const parseFrame = (line: string) => {
    const fullMatch = line.match(/^\s*at\s+(.+)\s+\((.+?):(\d+):(\d+)\)$/)
    if (fullMatch) {
      const [, fnName, filePath] = fullMatch
      const fileName = filePath.split('/').pop()?.split(/[?#]/)[0] || 'unknown'
      return { fnName, fileName }
    }

    const bareMatch = line.match(/^\s*at\s+(.+?):(\d+):(\d+)$/)
    if (bareMatch) {
      const [, filePath] = bareMatch
      const fileName = filePath.split('/').pop()?.split(/[?#]/)[0] || 'unknown'
      return { fnName: '(anonymous)', fileName }
    }

    return { fnName: 'unknown', fileName: 'unknown' }
  }

  const frames = stackLines.slice(1).map(parseFrame).filter(f => f.fileName !== 'unknown')
  console.warn(`${frames[0].fileName}: ${error.message}`)

  const parts = ['%cCall stack:']
  const styles = ['color: #bdc3c7']

  frames.slice(verbose ? 0 : 1).forEach(frame => {
    const fnDisplay = frame.fnName === '(anonymous)' ? '→' : frame.fnName

    parts.push(` %c${fnDisplay} `)
    styles.push('color: #3498db; font-weight: bold')

    parts.push(`%c(${frame.fileName})`)
    styles.push('color: #2ecc71; font-weight: normal')

    parts.push(' %c> ')
    styles.push('color: #bdc3c7')
  })

  if (parts.length > 1) {
    parts.pop()
    styles.pop()
  }

  console.log(parts.join(''), ...styles)
}
