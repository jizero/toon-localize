import { test, expect } from '@playwright/test'
import sharp from 'sharp'

test('재시도 후 수정값 유지, 넘침 차단, 원본 크기 저장', async ({ page }, info) => {
  await page.goto('/')
  const input = page.getByLabel('말풍선 1 번역')
  await input.fill('Look up!')
  await page.getByRole('button', { name: '2번 재시도' }).click()
  await expect(page.getByText('3 / 3 완료')).toBeVisible()
  await expect(input).toHaveValue('Look up!')
  const save = page.getByRole('button', { name: 'PNG 저장' })
  await input.fill('W'.repeat(500))
  await expect(save).toBeDisabled()
  await expect(page.locator('article').getByRole('alert')).toContainText('말풍선 1')
  await input.fill('Look up!')
  const download = page.waitForEvent('download')
  await save.click()
  const file = info.outputPath('translation.png')
  await (await download).saveAs(file)
  expect(await sharp(file).metadata()).toMatchObject({ width:800, height:1200, format:'png' })
})

test('모바일에서 가로 스크롤 없이 검수', async ({ page }) => {
  await page.setViewportSize({ width:375, height:812 })
  await page.goto('/')
  await expect(page.getByRole('button', { name:'PNG 저장' })).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})
