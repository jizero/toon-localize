import type { Bubble } from '../model/bubble'

function wrap(ctx: CanvasRenderingContext2D, b: Bubble, limit: number) {
  const lines: string[] = []
  const fits = (value: string) => ctx.measureText(value).width <= b.width
  for (const paragraph of b.target.split('\n')) {
    let line = ''
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? line + ' ' + word : word
      if (fits(next)) {
        line = next
        continue
      }
      if (line && lines.push(line) >= limit) return null
      line = ''
      for (const char of word) {
        if (!fits(char)) return null
        if (!fits(line + char)) {
          lines.push(line)
          if (lines.length >= limit) return null
          line = ''
        }
        line += char
      }
    }
    lines.push(line)
    if (lines.length > limit) return null
  }
  return lines
}

export function render(ctx: CanvasRenderingContext2D, image: ImageBitmap, bubbles: Bubble[]): string[] {
  ctx.canvas.width = image.width
  ctx.canvas.height = image.height
  ctx.drawImage(image, 0, 0)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const overflow: string[] = []
  for (const b of bubbles) {
    if (!b.target.trim()) continue
    let size = 32
    for (; size >= 14; size--) {
      ctx.font = 'bold ' + size + 'px Arial, sans-serif'
      const step = Math.ceil(size * 1.25)
      const lines = wrap(ctx, b, Math.floor(b.height / step))
      if (!lines) continue
      ctx.fillStyle = 'white'
      ctx.fillRect(b.x, b.y, b.width, b.height)
      ctx.fillStyle = '#191535'
      lines.forEach((line, i) => ctx.fillText(line, b.x + b.width / 2,
        b.y + b.height / 2 + (i - (lines.length - 1) / 2) * step))
      break
    }
    if (size < 14) overflow.push(b.id)
  }
  return overflow
}
