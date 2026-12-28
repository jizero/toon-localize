// Fixed sample set. Every layer reads sizes and paths from here instead of repeating 800/1200.
export const SAMPLE_IDS = Object.freeze(['1', '2', '3'] as const)
export type SampleId = typeof SAMPLE_IDS[number]
export const isSampleId = (id: string): id is SampleId => (SAMPLE_IDS as readonly string[]).includes(id)
export const SAMPLE_SIZE = Object.freeze({ width: 800, height: 1200 })
export const sampleUrl = (id: string) => `/demo/${id}.png`
