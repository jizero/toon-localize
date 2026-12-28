import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { expect, it } from 'vitest'

// FSD import rules. See docs/superpowers/specs/fsd-architecture.md.
const layers = ['shared', 'entities', 'features', 'widgets', 'views']
const src = resolve('src')
const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter(f => /\.tsx?$/.test(f)).map(f => join(src, f))

// 'features/analyze-page/model/jobs.ts' → { layer:'features', slice:'analyze-page' }
function locate(path: string) {
  const [layer, slice, ...rest] = relative(src, path).split(/[\\/]/)
  return { layer, slice, rest }
}

function violations(file: string) {
  const from = locate(file)
  const found: string[] = []
  if (!layers.includes(from.layer)) return [`${from.layer} is not an FSD layer`]
  for (const [, spec] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s+'([^']+)'/g)) {
    if (!spec.startsWith('.') && !spec.startsWith('@/')) continue
    const target = locate(spec.startsWith('@/') ? join(src, spec.slice(2)) : resolve(file, '..', spec))
    if (target.layer === from.layer && target.slice === from.slice) {
      if (spec.startsWith('@/')) found.push(`${spec}: use a relative path inside your own slice`)
      continue
    }
    const rank = layers.indexOf(target.layer)
    if (rank < 0) found.push(`${spec}: outside src layers`)
    else if (rank > layers.indexOf(from.layer)) found.push(`${spec}: ${from.layer} cannot import upward from ${target.layer}`)
    else if (rank === layers.indexOf(from.layer) && from.layer !== 'shared') found.push(`${spec}: cross-slice import within ${from.layer}`)
    else if (!spec.startsWith('@/')) found.push(`${spec}: import other slices through @/`)
    else if (target.layer !== 'shared' && target.rest.length && target.rest.join('/') !== 'server') {
      found.push(`${spec}: import ${target.layer}/${target.slice} through its public index`)
    }
  }
  return found
}

it('src 아래 모든 파일이 FSD 레이어 규칙을 지킨다', () => {
  expect(files.length).toBeGreaterThan(0)
  expect(Object.fromEntries(files.map(f => [relative(src, f), violations(f)]).filter(([, v]) => v.length))).toEqual({})
})
