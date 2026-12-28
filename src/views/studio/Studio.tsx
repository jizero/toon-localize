'use client'

import { useEffect, useReducer, useRef, useState } from 'react'
import { render } from '@/entities/bubble'
import { analyzeLive, createDemoAnalyzer, createRequester, reduceJob, type Job } from '@/features/analyze-page'
import { downloadCanvas } from '@/features/export-png'
import { api } from '@/shared/api'
import { SAMPLE_IDS, sampleUrl } from '@/shared/config'
import { PageList } from '@/widgets/page-list'
import { PreviewStage } from '@/widgets/preview-stage'
import { ReviewPanel } from '@/widgets/review-panel'
import { StudioHeader } from '@/widgets/studio-header'
import s from './Studio.module.css'

/** Owns all editor state; widgets below only render props and report events. */
export function Studio({ allowLive = false }: { allowLive?: boolean }) {
  const [live, setLive] = useState(false)
  const key = (id: string) => live ? 'live-' + id : id
  const [jobs, dispatch] = useReducer(reduceJob, {})
  const [selected, select] = useState('1')
  const [request] = useState(() => createRequester(dispatch))
  const [demo] = useState(createDemoAnalyzer)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    SAMPLE_IDS.forEach(id => void request(id, new Blob(), demo))
  }, [demo, request])
  const job = jobs[key(selected)]

  function analyze(id: string) {
    if (!live) return request(id, new Blob(), demo)
    if (!window.confirm(id + '번 원본 이미지 (' + id + '.png)를 OpenAI에 전송할까요? API 비용이 발생할 수 있어요.')) return
    // The job key is 'live-<id>'; the analyzer needs the bare sample id.
    return request(key(id), new Blob(), image => analyzeLive(image, id))
  }

  const canvas = useRef<HTMLCanvasElement>(null)
  const [source, setSource] = useState<{ id: string, image: ImageBitmap }>()
  const [result, setResult] = useState<{ job: Job | undefined, overflow: string[] }>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    let bitmap: ImageBitmap | undefined
    setError('')
    setSource(undefined)
    api.blob(sampleUrl(selected))
      .then(blob => createImageBitmap(blob))
      .then(image => {
        if (!active) return image.close()
        bitmap = image
        setSource({ id: selected, image })
      })
      .catch(() => { if (active) setError('원본을 불러오지 못했어요.') })
    return () => { active = false; bitmap?.close() }
  }, [selected])
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (ctx && source?.id === selected) {
      const overflow = render(ctx, source.image, job?.bubbles ?? [])
      setResult(job ? { job, overflow } : undefined)
    }
  }, [job, selected, source])

  const overflow = result?.job === job ? result?.overflow ?? [] : []
  const ready = source?.id === selected && job?.status === 'success' && result?.job === job &&
    !overflow.length && job.bubbles.every(b => b.target.trim())
  function save() {
    if (ready && canvas.current) downloadCanvas(canvas.current, 'toon-' + selected + '-en.png', () => setError('PNG를 저장하지 못했어요.'))
  }

  return <main className={s.studio}>
    <StudioHeader allowLive={allowLive} live={live} onToggleLive={() => setLive(!live)} canSave={ready} onSave={save} />
    <PageList ids={SAMPLE_IDS} selected={selected} onSelect={select} onRetry={analyze}
      statusOf={id => jobs[key(id)]?.status ?? (live ? 'idle' : 'loading')} />
    <PreviewStage selected={selected} canvasRef={canvas} error={error} />
    <ReviewPanel selected={selected} job={job} overflow={overflow} live={live}
      onAnalyze={() => analyze(selected)}
      onRestore={() => dispatch({ type: 'restore', id: key(selected) })}
      onEdit={(bubbleId, target) => dispatch({ type: 'edit', id: key(selected), bubbleId, target })} />
  </main>
}
