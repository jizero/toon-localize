import type { Metadata } from 'next'
import { Studio } from '@/views/studio'

export const metadata: Metadata = { title: 'ToonLocalize · 번역 검수' }
export default function Page() {
  return <Studio allowLive={process.env.NODE_ENV === 'development' && process.env.TOON_LIVE === '1'} />
}
