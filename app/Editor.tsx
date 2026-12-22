'use client'

import { useEffect, useReducer, useRef, useState } from 'react'
import { validateBubbles } from '../src/analysis'
import { createDemoAnalyzer } from '../src/demo'
import { createRequester, reduceJob } from '../src/jobs'
import { render } from '../src/render'
import s from './Editor.module.css'

const ids = ['1', '2', '3']
const labels = { idle:'전송 전', success: '번역 완료', loading: '분석 중', failure: '분석 실패' }
const paths = {
  download: 'M12 3V15M7 10L12 15L17 10M4 15V21H20V15',
  brand: 'M3 4H21V17H11L6 21V17H3ZM7 9H17M7 12H13',
  layers: 'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',
  retry: 'M3 4V10H9M3 10A9 9 0 1 1 4 16',
  edit: 'M4 15L16 3L21 8L9 20L3 21ZM13 6L18 11',
  arrow: 'M4 12H20M14 6L20 12L14 18',
}
function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={paths[name]} /></svg>
}

export default function Editor({ allowLive = false }: { allowLive?:boolean }) {
  const [live, setLive] = useState(false)
  const key = (id:string) => live ? 'live-'+id : id
  const [jobs, dispatch] = useReducer(reduceJob, {})
  const [selected, select] = useState('1')
  const [request] = useState(() => createRequester(dispatch))
  const [demo] = useState(createDemoAnalyzer)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    ids.forEach(id => void request(id, new Blob(), demo))
  }, [demo, request])
  const job = jobs[key(selected)]
  function analyze(id:string) {
    if (!live) return request(id,new Blob(),demo)
    if (!window.confirm(id+'번 원본 이미지 ('+id+'.png)를 OpenAI에 전송할까요? API 비용이 발생할 수 있어요.')) return
    return request(key(id),new Blob(),async () => {
      const body = new FormData()
      const image = await fetch('/demo/'+id+'.png')
      body.set('image',await image.blob(),id+'.png')
      const response = await fetch('/api/analyze',{
        method:'POST', headers:{'x-confirm-image':id}, body
      })
      if (!response.ok) throw new Error('Analysis failed')
      return validateBubbles(await response.json(),800,1200)
    })
  }
  const canvas = useRef<HTMLCanvasElement>(null)
  const [source, setSource] = useState<{ id:string, image:ImageBitmap }>()
  const [result, setResult] = useState<{ job:typeof job, overflow:string[] }>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    let bitmap: ImageBitmap | undefined
    setError('')
    setSource(undefined)
    fetch('/demo/' + selected + '.png')
      .then(response => response.blob())
      .then(blob => createImageBitmap(blob))
      .then(image => {
        if (!active) return image.close()
        bitmap = image
        setSource({ id:selected, image })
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
  const ready = source?.id === selected && job?.status === 'success' && result?.job === job && !result.overflow.length && job.bubbles.every(b => b.target.trim())
  function save() {
    if (!ready) return
    canvas.current?.toBlob(blob => {
      if (!blob) return setError('PNG를 저장하지 못했어요.')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'toon-' + selected + '-en.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }, 'image/png')
  }
  const completed = ids.filter(id => jobs[key(id)]?.status === 'success').length

  return <main className={s.studio}>
    <header className={s.bar}>
      <strong><i><Icon name="brand" /></i>ToonLocalize</strong>
      {allowLive ? <button className={s.demo} onClick={() => setLive(!live)}>
        {live ? '실제 AI · 데모로 전환' : '데모 · 실제 AI로 전환'}
      </button> : <span className={s.demo}>데모</span>}
      <span className={s.languages}>한국어 <Icon name="arrow" /> 영어</span>
      <button className={s.save} disabled={!ready} onClick={save}><Icon name="download" />PNG 저장</button>
    </header>
    <nav className={s.nav} aria-label="이미지 목록">
      <h2><Icon name="layers" /> 이미지 <small>{completed} / 3 완료</small></h2>
      <div className={s.list}>
        {ids.map(id => {
          const status = jobs[key(id)]?.status ?? (live ? 'idle' : 'loading')
          return <div key={id} className={s.row}>
            <button className={s.page} aria-pressed={selected === id} onClick={() => select(id)}>
              <img src={'/demo/'+id+'.png'} alt="" />
              <span>{id}번 이미지<span className={s[status]}>{labels[status]}</span></span>
            </button>
            {status === 'failure' && <button className={s.retry} aria-label={id+'번 재시도'} onClick={() => analyze(id)}>
              <Icon name="retry" />재시도
            </button>}
          </div>
        })}
      </div>
    </nav>
    <section className={s.stage}>
      <h2>별이 떨어진 밤 <small>0{selected} / 03</small></h2>
      <canvas key={selected} ref={canvas} className={s.preview} width={800} height={1200} aria-label={selected+'번 미리보기'} />
      {error && <span role="alert">{error}</span>}
      <footer>800 × 1200 px</footer>
    </section>
    <aside className={s.panel}>
      <h2><Icon name="edit" /> 번역 검수 <small>말풍선 {job?.bubbles.length ?? 0}개</small></h2>
      {live && <button disabled={job?.status === 'loading'} onClick={() => analyze(selected)}>
        {selected}번 원본을 OpenAI로 전송해 분석
      </button>}
      {job?.status === 'failure' && <p role="alert">분석에 실패했어요. 이미지 목록에서 재시도해 주세요.</p>}
      {job?.status === 'failure' && job.bubbles.length > 0 &&
        <button onClick={() => dispatch({ type:'restore', id:key(selected) })}>이전 번역 복원</button>}
      {job?.bubbles.map((b, index) => <article key={key(selected)+b.id}>
        <h3><b>{index+1}</b> 말풍선 {index+1} {job.editedIds.includes(b.id) && <small>수정됨</small>}</h3>
        <span>원문 · KO</span>
        <p>{b.source}</p>
        <label>번역 · EN
          <textarea aria-label={'말풍선 '+(index+1)+' 번역'} rows={2} value={b.target}
            onChange={e => dispatch({ type:'edit', id:key(selected), bubbleId:b.id, target:e.target.value })} />
        </label>
        {!b.target.trim() &&
          <p role="alert" className={s.failure}>말풍선 {index+1}에 번역을 입력해 주세요.</p>}
        {result?.job === job && result.overflow.includes(b.id) &&
          <p role="alert" className={s.failure}>말풍선 {index+1}에 글이 다 들어가지 않아요. 번역을 줄여 주세요.</p>}
      </article>)}
    </aside>
  </main>
}
