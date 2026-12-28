'use client'

import { useState } from 'react'
import { useAnalysis } from '@/features/analyze-page'
import { SAMPLE_IDS } from '@/shared/config'
import { PageList } from '@/widgets/page-list'
import { PreviewStage } from '@/widgets/preview-stage'
import { ReviewPanel } from '@/widgets/review-panel'
import { StudioHeader } from '@/widgets/studio-header'
import { usePageRender } from './usePageRender'
import s from './Studio.module.css'

/** Wires the analysis jobs and the canvas to the widgets. Widgets only render props and report events. */
export function Studio({ allowLive = false }: { allowLive?: boolean }) {
  const [live, setLive] = useState(false)
  const [selected, select] = useState<string>(SAMPLE_IDS[0])
  const analysis = useAnalysis(live)
  const job = analysis.job(selected)
  const page = usePageRender(selected, job)

  return <main className={s.studio}>
    <StudioHeader live={live} onToggleLive={allowLive ? () => setLive(!live) : undefined}
      canSave={page.ready} onSave={page.save} />
    <PageList ids={SAMPLE_IDS} statuses={analysis.statuses} selected={selected} onSelect={select} onRetry={analysis.analyze} />
    <PreviewStage selected={selected} canvasRef={page.canvasRef} error={page.error} />
    <ReviewPanel key={`${live}-${selected}`} selected={selected} job={job} overflow={page.overflow}
      onAnalyze={live ? () => analysis.analyze(selected) : undefined}
      onRestore={() => analysis.restore(selected)}
      onEdit={(bubbleId, target) => analysis.edit(selected, bubbleId, target)} />
  </main>
}
