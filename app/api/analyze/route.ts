import { readFile } from 'node:fs/promises'
import { analyzeSample } from '@/entities/bubble/server'
import { SAMPLE_IDS } from '@/shared/config'

export async function POST(request: Request) {
  const { OPENAI_API_KEY:key, OPENAI_MODEL:model } = process.env
  if (process.env.NODE_ENV !== 'development' || process.env.TOON_LIVE !== '1' || !key || !model) {
    return new Response(null,{status:503})
  }
  const host = request.headers.get('host') ?? ''
  const id = request.headers.get('x-confirm-image') ?? ''
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
      request.headers.get('origin') !== 'http://'+host || !SAMPLE_IDS.includes(id)) {
    return new Response(null,{status:403})
  }
  const sample = await readFile(process.cwd()+'/public/demo/'+id+'.png')
  const form = await request.formData().catch(() => null)
  const image = form?.get('image')
  if (!(image instanceof Blob) || image.size !== sample.length ||
      !sample.equals(Buffer.from(await image.arrayBuffer()))) {
    return new Response(null,{status:400})
  }
  try {
    return Response.json(await analyzeSample(sample,key,model))
  } catch {
    return new Response(null,{status:502})
  }
}
