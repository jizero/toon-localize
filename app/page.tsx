import type { Metadata } from 'next'
import Editor from './Editor'

export const metadata: Metadata = { title: 'ToonLocalize · 번역 검수' }
export default function Page() { return <><style>{'body { margin: 0 }'}</style><Editor /></> }
