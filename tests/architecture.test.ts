import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { expect, it } from 'vitest'

// FSD import rules. See docs/superpowers/specs/fsd-architecture.md.
// Lowest first. Root app/ (Next routing) sits above every src layer.
const layers = ['shared', 'entities', 'features', 'widgets', 'views', 'app']
const root = resolve('.')
const files = ['src', 'app'].flatMap(dir => readdirSync(dir, { recursive: true, encoding: 'utf8' })
  .filter(f => /\.(tsx?|mts)$/.test(f)).map(f => resolve(dir, f)))

// 'src/features/analyze-page/model/jobs.ts' → { layer:'features', slice:'analyze-page', rest:['model','jobs.ts'] }
function locate(path: string) {
  const parts = relative(root, path).split(/[\\/]/)
  if (parts[0] === 'app') return { layer: 'app', slice: 'app', rest: [] }
  const [, layer, slice, ...rest] = parts
  return { layer, slice, rest }
}

// static import/export … from "x", import "x", import("x")
const specifiers = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g

function violations(file: string) {
  const from = locate(file)
  if (!layers.includes(from.layer)) return [`${from.layer} is not an FSD layer`]
  const found: string[] = []
  for (const [, spec] of readFileSync(file, 'utf8').matchAll(specifiers)) {
    const alias = spec.startsWith('@/')
    if (!alias && !spec.startsWith('.')) continue // packages
    const target = locate(alias ? join(root, 'src', spec.slice(2)) : resolve(file, '..', spec))
    const sameSlice = target.layer === from.layer && target.slice === from.slice
    const [rank, own] = [layers.indexOf(target.layer), layers.indexOf(from.layer)]
    // Each rule names the fix in its message.
    if (sameSlice) { if (alias) found.push(`${spec}: use a relative path inside your own slice`) }
    else if (rank < 0) found.push(`${spec}: outside the FSD layers`)
    else if (rank > own) found.push(`${spec}: ${from.layer} cannot import upward from ${target.layer}`)
    else if (rank === own && from.layer !== 'shared') found.push(`${spec}: cross-slice import within ${from.layer}`)
    else if (!alias) found.push(`${spec}: import other slices through @/`)
    else if (target.layer !== 'shared' && target.rest.length) found.push(`${spec}: import ${target.layer}/${target.slice} through its index`)
  }
  return found
}

it('src/와 app/의 모든 파일이 FSD 레이어 규칙을 지킨다', () => {
  expect(files.length).toBeGreaterThan(0)
  expect(Object.fromEntries(files.map(f => [relative(root, f), violations(f)]).filter(([, v]) => v.length))).toEqual({})
})

it('작은따옴표 외의 import 형태도 검사한다', () => {
  const found = [...`import a from "@/x"\nconst b = await import('@/y')\nexport * from './z'`.matchAll(specifiers)].map(m => m[1])
  expect(found).toEqual(['@/x', '@/y', './z'])
})
