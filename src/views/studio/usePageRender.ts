import { useEffect, useRef, useState } from 'react'
import { render } from '@/entities/bubble'
import type { Job } from '@/features/analyze-page'
import { downloadCanvas } from '@/features/export-png'
import { api } from '@/shared/api'
import { sampleUrl } from '@/shared/config'

/** Loads the selected original, typesets its job onto the canvas, and decides whether it can be saved. */
export function usePageRender(selected: string, job: Job | undefined) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [source, setSource] = useState<{ id: string, image: ImageBitmap }>()
  const [result, setResult] = useState<{ job: Job, overflow: string[] }>()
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
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx && source?.id === selected) {
      const overflow = render(ctx, source.image, job?.bubbles ?? [])
      setResult(job ? { job, overflow } : undefined)
    }
  }, [job, selected, source])

  // A result is only trusted for the exact job object it was rendered from.
  const overflow = result && result.job === job ? result.overflow : []
  const ready = source?.id === selected && job?.status === 'success' && result?.job === job &&
    !overflow.length && job.bubbles.every(b => b.target.trim())

  function save() {
    if (ready && canvasRef.current) {
      downloadCanvas(canvasRef.current, 'toon-' + selected + '-en.png', () => setError('PNG를 저장하지 못했어요.'))
    }
  }
  return { canvasRef, overflow, ready, error, save }
}
