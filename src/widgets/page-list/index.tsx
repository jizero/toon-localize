import type { PageStatus } from '@/features/analyze-page'
import { sampleUrl } from '@/shared/config'
import { Button, Icon, Text, Title, type Tone } from '@/shared/ui'
import s from './PageList.module.css'

const labels: Record<PageStatus, [string, Tone]> = {
  idle: ['전송 전', 'muted'], loading: ['분석 중', 'muted'], success: ['✓ 번역 완료', 'success'], failure: ['분석 실패', 'danger'],
}

export function PageList({ ids, statuses, selected, onSelect, onRetry }: {
  ids: readonly string[], statuses: Record<string, PageStatus>, selected: string,
  onSelect: (id: string) => void, onRetry: (id: string) => void
}) {
  const completed = ids.filter(id => statuses[id] === 'success').length
  return <nav className={s.nav} aria-label="이미지 목록">
    <Title className={s.heading} meta={`${completed} / ${ids.length} 완료`}><Icon name="layers" /> 이미지</Title>
    <div className={s.list}>
      {ids.map(id => {
        const [label, tone] = labels[statuses[id]]
        return <div key={id} className={s.row}>
          <button className={s.page} aria-pressed={selected === id} onClick={() => onSelect(id)}>
            <img src={sampleUrl(id)} alt="" />
            <span>{id}번 이미지<Text tone={tone} className={s.status}>{label}</Text></span>
          </button>
          {statuses[id] === 'failure' &&
            <Button variant="link" className={s.retry} aria-label={id + '번 재시도'} onClick={() => onRetry(id)}>
              <Icon name="retry" />재시도
            </Button>}
        </div>
      })}
    </div>
  </nav>
}
