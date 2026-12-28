import { useEffect, useReducer, useRef, useState } from 'react'
import { SAMPLE_IDS } from '@/shared/config'
import { createDemoAnalyzer } from '../api/demo'
import { analyzeLive } from '../api/live'
import { createRequester, type Job, reduceJob } from './jobs'

export type PageStatus = Job['status'] | 'idle'

/**
 * Owns every analysis job. Demo and live jobs live in separate slots ('1' vs 'live-1')
 * so switching modes never mixes their edits; callers only ever pass the sample id.
 */
export function useAnalysis(live: boolean) {
  const [jobs, dispatch] = useReducer(reduceJob, {})
  const [request] = useState(() => createRequester(dispatch))
  const [demo] = useState(createDemoAnalyzer)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    SAMPLE_IDS.forEach(id => void request(id, () => demo(id)))
  }, [demo, request])

  const key = (id: string) => live ? 'live-' + id : id
  const statuses = Object.fromEntries(SAMPLE_IDS.map(id =>
    [id, jobs[key(id)]?.status ?? (live ? 'idle' : 'loading')])) as Record<string, PageStatus>

  return {
    statuses,
    job: (id: string): Job | undefined => jobs[key(id)],
    analyze(id: string) {
      if (!live) return void request(id, () => demo(id))
      if (!window.confirm(id + '번 원본 이미지 (' + id + '.png)를 OpenAI에 전송할까요? API 비용이 발생할 수 있어요.')) return
      void request(key(id), () => analyzeLive(id))
    },
    edit: (id: string, bubbleId: string, target: string) => dispatch({ type: 'edit', id: key(id), bubbleId, target }),
    restore: (id: string) => dispatch({ type: 'restore', id: key(id) }),
  }
}
