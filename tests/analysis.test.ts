import { expect, it, vi } from 'vitest'
import { validateBubbles } from '../src/entities/bubble'
import { createDemoAnalyzer } from '../src/features/analyze-page'

const valid = { id:'a', source:'안녕', target:'Hi', x:0, y:0, width:20, height:20 }
it.each([{x:790}, {x:-1}, {y:-1}, {y:1181}, {width:0}, {height:-1}, {x:1.5}, {id:''}, {target:null}])('rejects %j', patch => {
  expect(() => validateBubbles([{...valid,...patch}],800,1200)).toThrow()
})
it('accepts exact edges and rejects duplicate IDs', () => {
  const edge = {...valid,x:780,y:1180}
  expect(validateBubbles([edge],800,1200)).toEqual([edge])
  expect(() => validateBubbles([valid,edge],800,1200)).toThrow()
})
it('fails only page two once per demo without network calls', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  try {
    const analyze = createDemoAnalyzer()
    const image = new Blob()
    await expect(analyze(image,'2')).rejects.toThrow()
    for (const id of ['1','2','3','2']) {
      const bubbles = await analyze(image,id)
      expect(bubbles.length).toBeGreaterThan(0)
      expect(validateBubbles(bubbles,800,1200)).toEqual(bubbles)
    }
    expect(fetch).toHaveBeenCalledTimes(0)
  } finally {
    vi.unstubAllGlobals()
  }
})
