/** Downloads the canvas at its intrinsic size (not the CSS-scaled preview). */
export function downloadCanvas(canvas: HTMLCanvasElement, filename: string, onError: () => void) {
  canvas.toBlob(blob => {
    if (!blob) return onError()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }, 'image/png')
}
