import { expect, test, vi } from 'vitest'

import { createDemoAnalyzer, createRequester, reduceJob, type Jobs } from '../src/features/analyze-page'
import pages from '../src/features/analyze-page/api/pages.json'

test('retry only the failed page without losing edits', async () => {
  let state: Jobs = {}
  const analyze = vi.fn(createDemoAnalyzer())
  const request = createRequester(event => { state = reduceJob(state, event) })
  const run = (id: string) => request(id, new Blob(), analyze)
  const ids = ['1','2','3']
  await Promise.all(ids.map(run))
  expect(state['2'].status).toBe('failure')
  state = reduceJob(state, {type:'edit', id:'1', bubbleId:'a', target:'Look!'})
  await run('2')
  expect(state['2'].status).toBe('success')
  expect(ids.map(id => analyze.mock.calls.filter(call => call[1] === id).length)).toEqual([1,2,1])
  expect(state['1'].bubbles[0].target).toBe('Look!')
})

test('ignore stale success and failure, preserve edits during current request', () => {
  const id = '1'
  let state = reduceJob({}, {type:'start', id, requestId:1})
  state = reduceJob(state, {type:'success', id, requestId:1, bubbles:pages[1]})
  state = reduceJob(state, {type:'start', id, requestId:2})
  expect(reduceJob(state, {type:'success', id, requestId:1, bubbles:[]})).toBe(state)
  expect(reduceJob(state, {type:'failure', id, requestId:1})).toBe(state)
  state = reduceJob(state, {type:'edit', id, bubbleId:'a', target:''})
  state = reduceJob(state, {type:'success', id, requestId:2, bubbles:pages[2]})
  expect(state[id].bubbles.map(b => b.target)).toEqual(['', pages[2][1].target])
})

test('retain and restore the edited layer when its ID disappears', () => {
  const id = 'live-1'
  let state = reduceJob({}, {type:'start', id, requestId:1})
  state = reduceJob(state, {type:'success', id, requestId:1, bubbles:pages[1]})
  state = reduceJob(state, {type:'edit', id, bubbleId:'a', target:'Look!'})
  const edited = state[id]
  state = reduceJob(state, {type:'start', id, requestId:2})
  state = reduceJob(state, {type:'success', id, requestId:2, bubbles:pages[1].slice(1)})
  expect(state[id]).toEqual({...edited, requestId:2, status:'failure'})
  expect(reduceJob(state, {type:'restore', id})[id]).toEqual({...edited, requestId:2})
})
