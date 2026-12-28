import { Badge, Button, Icon } from '@/shared/ui'
import s from './StudioHeader.module.css'

/** `onToggleLive` is only passed when live analysis is allowed; without it the header shows a plain demo badge. */
export function StudioHeader({ live, onToggleLive, canSave, onSave }: {
  live: boolean, onToggleLive?: () => void, canSave: boolean, onSave: () => void
}) {
  return <header className={s.bar}>
    <strong className={s.brand}><i className={s.logo}><Icon name="brand" size={22} /></i>ToonLocalize</strong>
    {onToggleLive
      ? <Button variant="tag" onClick={onToggleLive}>{live ? '실제 AI · 데모로 전환' : '데모 · 실제 AI로 전환'}</Button>
      : <Badge>데모</Badge>}
    <span className={s.languages}>한국어 <Icon name="arrow" /> 영어</span>
    <Button className={s.save} disabled={!canSave} onClick={onSave}><Icon name="download" />PNG 저장</Button>
  </header>
}
