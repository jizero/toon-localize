// The single gateway for HTTP calls. Features call api.* instead of fetch so
// error handling (non-2xx → ApiError) stays in one place.
export class ApiError extends Error {
  constructor(readonly status: number, readonly path: string) {
    super(`${path} → HTTP ${status}`)
  }
}

async function request(path: string, init?: RequestInit) {
  const response = await fetch(path, init)
  if (!response.ok) throw new ApiError(response.status, path)
  return response
}

export const api = {
  json: async (path: string, init?: RequestInit): Promise<unknown> => (await request(path, init)).json(),
  blob: async (path: string, init?: RequestInit) => (await request(path, init)).blob(),
}
