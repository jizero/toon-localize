import type { Bubble } from '@/entities/bubble'

export type Job = {
  status: 'loading' | 'success' | 'failure'
  requestId: number
  bubbles: Bubble[]
  editedIds: string[]
}
export type Jobs = Record<string, Job>
export type JobEvent = { id: string } & (
  | { type: 'restore' }
  | { type: 'edit', bubbleId: string, target: string }
  | { type: 'start', requestId: number }
  | { type: 'failure', requestId: number }
  | { type: 'success', requestId: number, bubbles: Bubble[] }
)

export function reduceJob(state: Jobs, event: JobEvent): Jobs {
  const { id } = event
  const job = state[id]
  if (event.type === 'start') {
    if (job && job.requestId >= event.requestId) return state
    return { ...state, [id]: {
      status: 'loading', requestId: event.requestId,
      bubbles: job?.bubbles ?? [], editedIds: job?.editedIds ?? []
    } }
  }
  if (!job) return state
  if (event.type === 'restore') {
    if (job.status !== 'failure' || !job.bubbles.length) return state
    return { ...state, [id]: { ...job, status: 'success' } }
  }
  if (event.type === 'edit') {
    const bubbles = job.bubbles.map(b => b.id === event.bubbleId ? { ...b, target: event.target } : b)
    const editedIds = Array.from(new Set([...job.editedIds, event.bubbleId]))
    return { ...state, [id]: { ...job, bubbles, editedIds } }
  }
  if (event.requestId !== job.requestId || job.status !== 'loading') return state
  if (event.type === 'failure') return { ...state, [id]: { ...job, status: 'failure' } }

  // Keep the previous layer if a new analysis dropped an edited region.
  if (job.editedIds.some(key => !event.bubbles.some(b => b.id === key))) {
    return { ...state, [id]: { ...job, status: 'failure' } }
  }
  const bubbles = event.bubbles.map(b => {
    const edited = job.editedIds.includes(b.id) && job.bubbles.find(old => old.id === b.id)
    return edited ? { ...b, target: edited.target } : b
  })
  return { ...state, [id]: { ...job, bubbles, status: 'success' } }
}

export function createRequester(dispatch: (event: JobEvent) => void) {
  let sequence = 0
  // `id` names the job slot ('2' or 'live-2'); `run` already knows which sample to analyze.
  return async (id: string, run: () => Promise<Bubble[]>) => {
    const requestId = ++sequence
    dispatch({ type: 'start', id, requestId })
    try {
      const bubbles = await run()
      dispatch({ type: 'success', id, requestId, bubbles })
    } catch {
      dispatch({ type: 'failure', id, requestId })
    }
  }
}
