import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { POST } from '../app/api/analyze/route'
import pages from '../src/features/analyze-page/api/pages.json'

const origin = 'http://127.0.0.1:3000'
function submit(bytes = readFileSync('public/demo/1.png'), site = origin) {
  const body = new FormData()
  body.set('image', new Blob([new Uint8Array(bytes)]), '1.png')
  return POST(new Request(origin+'/api/analyze', {
    method:'POST', headers:{ origin:site, host:'127.0.0.1:3000', 'x-confirm-image':'1' }, body
  }))
}
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  vi.stubEnv('NODE_ENV','development')
  vi.stubEnv('TOON_LIVE','1')
  vi.stubEnv('OPENAI_MODEL','mock')
  vi.stubEnv('OPENAI_API_KEY','mock')
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

it('does not transmit without a key', async () => {
  vi.stubEnv('OPENAI_API_KEY','')
  expect((await submit()).status).toBe(503)
  expect(fetch).not.toHaveBeenCalled()
})
it('blocks foreign origins, unknown bytes and production', async () => {
  expect((await submit(undefined,'https://example.org')).status).toBe(403)
  expect((await submit(Buffer.from('other'))).status).toBe(400)
  vi.stubEnv('NODE_ENV','production')
  expect((await submit()).status).toBe(503)
  expect(fetch).not.toHaveBeenCalled()
})
function respond(bubbles: unknown[]) {
  vi.mocked(fetch).mockResolvedValue(Response.json({
    status:'completed', output:[{ type:'message', content:[
      {type:'output_text', text:JSON.stringify({ bubbles })}
    ]}]
  }))
}
it('rejects out-of-bounds boxes', async () => {
  respond([{ ...pages[1][0], width:801 }, pages[1][1]])
  expect((await submit()).status).toBe(502)
})
it('assigns stable identities by location regardless of output order', async () => {
  respond([...pages[1]].reverse().map(({id,...rest}) => rest))
  const response = await submit()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(pages[1])
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('keeps live analysis disabled even with credentials', async () => {
  vi.stubEnv('TOON_LIVE','0')
  expect((await submit()).status).toBe(503)
  expect(fetch).not.toHaveBeenCalled()
})
