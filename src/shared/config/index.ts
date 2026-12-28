// Fixed sample set. Every layer reads sizes and paths from here instead of repeating 800/1200.
export const SAMPLE_IDS = ['1', '2', '3']
export const SAMPLE_SIZE = { width: 800, height: 1200 }
export const sampleUrl = (id: string) => `/demo/${id}.png`
