import { type Analyze, validateBubbles } from '@/entities/bubble'
import { api } from '@/shared/api'
import { SAMPLE_SIZE, sampleUrl } from '@/shared/config'

/** Sends the original sample to the local /api/analyze route. Callers must confirm first. */
export const analyzeLive: Analyze = async (_image, id) => {
  const body = new FormData()
  body.set('image', await api.blob(sampleUrl(id)), id + '.png')
  const raw = await api.json('/api/analyze', { method: 'POST', headers: { 'x-confirm-image': id }, body })
  return validateBubbles(raw, SAMPLE_SIZE.width, SAMPLE_SIZE.height)
}
