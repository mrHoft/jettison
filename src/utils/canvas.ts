export function putImageDataToCanvas(imageData: ImageData | null): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  if (imageData === null) return canvas

  canvas.width = imageData.width
  canvas.height = imageData.height

  const ctx = canvas.getContext('2d')
  ctx?.putImageData(imageData, 0, 0)

  return canvas
}

export async function saveImageDataAsPNG(imageData: ImageData | null, filename = 'image.png') {
  const canvas = document.createElement('canvas')
  if (imageData) {
    canvas.width = imageData.width
    canvas.height = imageData.height
    canvas.getContext('2d')?.putImageData(imageData, 0, 0)
  }

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (blob) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }
}
