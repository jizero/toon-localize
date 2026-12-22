'use client'

import { useEffect, useReducer, useRef, useState } from 'react'
import { createDemoAnalyzer } from '../src/demo'
import { createRequester, reduceJob } from '../src/jobs'
import s from './Editor.module.css'

const ids = ['1', '2', '3']
const labels = { success: '번역 완료', loading: '분석 중', failure: '분석 실패' }
const paths = {
  brand: 'M3 4H21V17H11L6 21V17H3ZM7 9H17M7 12H13',
  layers: 'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',
  retry: 'M3 4V10H9M3 10A9 9 0 1 1 4 16',
  edit: 'M4 15L16 3L21 8L9 20L3 21ZM13 6L18 11',
  arrow: 'M4 12H20M14 6L20 12L14 18',
}
function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={paths[name]} /></svg>
}

export default function Editor() {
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
  const job = jobs[selected]
  const completed = ids.filter(id => jobs[id]?.status === 'success').length

  return <main className={s.studio}>
    <header className={s.bar}>
      <strong><i><Icon name="brand" /></i>ToonLocalize</strong>
      <span className={s.demo}>데모</span>
      <span className={s.languages}>한국어 <Icon name="arrow" /> 영어</span>
    </header>
    <nav className={s.nav} aria-label="이미지 목록">
      <h2><Icon name="layers" /> 이미지 <small>{completed} / 3 완료</small></h2>
      <div className={s.list}>
        {ids.map(id => {
          const status = jobs[id]?.status ?? 'loading'
          return <div key={id} className={s.row}>
            <button className={s.page} aria-pressed={selected === id} onClick={() => select(id)}>
              <img src={'/demo/'+id+'.png'} alt="" />
              <span>{id}번 이미지<span className={s[status]}>{labels[status]}</span></span>
            </button>
            {status === 'failure' && <button className={s.retry} aria-label={id+'번 재시도'} onClick={() => request(id, new Blob(), demo)}>
              <Icon name="retry" />재시도
            </button>}
          </div>
        })}
      </div>
    </nav>
    <section className={s.stage}>
      <h2>별이 떨어진 밤 <small>0{selected} / 03</small></h2>
      <img className={s.preview} src={'/demo/'+selected+'.png'} alt={selected+'번 원본'} />
      <footer>800 × 1200 px</footer>
    </section>
    <aside className={s.panel}>
      <h2><Icon name="edit" /> 번역 검수 <small>말풍선 {job?.bubbles.length ?? 0}개</small></h2>
      {job?.status === 'failure' && <p role="alert">분석에 실패했어요. 이미지 목록에서 재시도해 주세요.</p>}
      {job?.bubbles.map((b, index) => <article key={selected+b.id}>
        <h3><b>{index+1}</b> 말풍선 {index+1} {job.editedIds.includes(b.id) && <small>수정됨</small>}</h3>
        <span>원문 · KO</span>
        <p>{b.source}</p>
        <label>번역 · EN
          <textarea aria-label={'말풍선 '+(index+1)+' 번역'} rows={2} value={b.target}
            onChange={e => dispatch({ type:'edit', id:selected, bubbleId:b.id, target:e.target.value })} />
        </label>
      </article>)}
    </aside>
  </main>
}
