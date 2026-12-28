export type Bubble = {
  id: string
  source: string
  target: string
  x: number
  y: number
  width: number
  height: number
}

export type Analyze = (image: Blob, id: string) => Promise<Bubble[]>

export function validateBubbles(raw: unknown, width: number, height: number): Bubble[] {
  if (!Array.isArray(raw) || ![width, height].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new Error('이미지 크기 또는 응답 형식이 잘못됐어요.')
  }
  const ids = new Set<string>()
  return raw.map(item => {
    const { id, source, target, x, y, width: w, height: h } = item ?? {}
    if (![id, source, target].every(s => typeof s === 'string' && s.trim()) ||
        ids.has(id) || ![x,y,w,h].every(Number.isSafeInteger) ||
        x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > width || y + h > height) {
      throw new Error('말풍선의 ID, 텍스트 또는 영역이 잘못됐어요.')
    }
    ids.add(id)
    return { id, source, target, x, y, width: w, height: h }
  })
}
