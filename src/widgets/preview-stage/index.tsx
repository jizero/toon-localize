import type { Ref } from 'react'
import { SAMPLE_IDS, SAMPLE_SIZE } from '@/shared/config'
import { Title } from '@/shared/ui'
import s from './PreviewStage.module.css'

/** Shows the canvas scaled by CSS; the canvas itself keeps the original pixel size for export. */
export function PreviewStage({ selected, canvasRef, error }: { selected: string, canvasRef: Ref<HTMLCanvasElement>, error: string }) {
  const { width, height } = SAMPLE_SIZE
  return <section className={s.stage}>
    <Title className={s.title} meta={`0${selected} / 0${SAMPLE_IDS.length}`}>별이 떨어진 밤</Title>
    <canvas key={selected} ref={canvasRef} className={s.preview} width={width} height={height} aria-label={selected + '번 미리보기'} />
    {error && <span role="alert">{error}</span>}
    <footer className={s.footer}>{width} × {height} px</footer>
  </section>
}
