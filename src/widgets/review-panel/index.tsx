import type { Job } from '@/features/analyze-page'
import { Badge, Button, Icon, Text, TextField, Title } from '@/shared/ui'
import s from './ReviewPanel.module.css'

/** `onAnalyze` is only passed in live mode, where each send needs an explicit click. */
export function ReviewPanel({ selected, job, overflow, onAnalyze, onRestore, onEdit }: {
  selected: string, job?: Job, overflow: string[],
  onAnalyze?: () => void, onRestore: () => void, onEdit: (bubbleId: string, target: string) => void
}) {
  return <aside className={s.panel}>
    <Title meta={<Badge>말풍선 {job?.bubbles.length ?? 0}개</Badge>}><Icon name="edit" /> 번역 검수</Title>
    {onAnalyze && <Button variant="secondary" className={s.action} disabled={job?.status === 'loading'} onClick={onAnalyze}>
      {selected}번 원본을 OpenAI로 전송해 분석
    </Button>}
    {job?.status === 'failure' && <p role="alert" className={s.alert}>분석에 실패했어요. 이미지 목록에서 재시도해 주세요.</p>}
    {job?.status === 'failure' && job.bubbles.length > 0 &&
      <Button variant="secondary" onClick={onRestore}>이전 번역 복원</Button>}
    {job?.bubbles.map((b, index) => {
      const n = index + 1
      return <article key={b.id} className={s.card}>
        <Title as="h3" className={s.cardTitle} meta={job.editedIds.includes(b.id) ? <Badge>수정됨</Badge> : undefined}>
          <b className={s.number}>{n}</b> 말풍선 {n}
        </Title>
        <Text tone="muted" className={s.label}>원문 · KO</Text>
        <p className={s.source}>{b.source}</p>
        <TextField label="번역 · EN" aria-label={'말풍선 ' + n + ' 번역'} rows={2} value={b.target}
          onChange={e => onEdit(b.id, e.target.value)} />
        {!b.target.trim() &&
          <Text tone="danger" role="alert" className={s.note}>말풍선 {n}에 번역을 입력해 주세요.</Text>}
        {overflow.includes(b.id) &&
          <Text tone="danger" role="alert" className={s.note}>말풍선 {n}에 글이 다 들어가지 않아요. 번역을 줄여 주세요.</Text>}
      </article>
    })}
  </aside>
}
