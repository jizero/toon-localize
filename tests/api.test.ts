import { afterEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../src/shared/api'

afterEach(() => vi.unstubAllGlobals())

it('2xx는 본문을, 그 외는 상태 코드를 담은 ApiError를 돌려준다', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json([1]))
    .mockResolvedValueOnce(new Response(null, { status: 502 })))
  await expect(api.json('/ok')).resolves.toEqual([1])
  const error = await api.json('/api/analyze').catch(e => e)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ status: 502, path: '/api/analyze' })
})
