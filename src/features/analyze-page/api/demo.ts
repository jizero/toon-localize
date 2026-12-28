import pages from './pages.json'
import { type Analyze, validateBubbles } from '@/entities/bubble'
import { SAMPLE_SIZE } from '@/shared/config'

export function createDemoAnalyzer(): Analyze {
  let failedOnce = false
  return async (_image, id) => {
    if (id === '2' && !failedOnce) {
      failedOnce = true
      throw new Error('데모용 오류예요. 다시 시도해 주세요.')
    }
    return validateBubbles(pages[id as keyof typeof pages], SAMPLE_SIZE.width, SAMPLE_SIZE.height)
  }
}
